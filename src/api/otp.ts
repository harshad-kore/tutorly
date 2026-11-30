/**
 * Email OTP verification service.
 *
 * Delivery priority:
 * 1. Backend HTTP endpoint (VITE_OTP_API_URL/sendOtp & /verifyOtp — see functions/index.js)
 * 2. EmailJS REST API (VITE_EMAILJS_SERVICE_ID / TEMPLATE_ID / PUBLIC_KEY)
 * 3. Local Preview fallback (only when Firebase is unconfigured)
 */
import { isFirebaseConfigured } from '../config/firebase';

const OTP_API_URL = (import.meta.env.VITE_OTP_API_URL ?? '').replace(/\/+$/, '');
const EMAILJS_SERVICE = import.meta.env.VITE_EMAILJS_SERVICE_ID ?? '';
const EMAILJS_TEMPLATE = import.meta.env.VITE_EMAILJS_TEMPLATE_ID ?? '';
const EMAILJS_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY ?? '';

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const STORAGE_KEY = 'tutorly_pending_otps';

interface LocalOtpEntry {
  hash: string;
  expiresAt: number;
  attempts: number;
}

function generateSixDigitOtp(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function readLocalOtps(): Record<string, LocalOtpEntry> {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LocalOtpEntry>) : {};
  } catch {
    return {};
  }
}

function writeLocalOtps(map: Record<string, LocalOtpEntry>): void {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(map));
}

export interface SendOtpResult {
  sent: boolean;
  previewCode?: string;
}

export async function sendEmailOtp(email: string, displayName: string): Promise<SendOtpResult> {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new Error('Enter a valid email address');
  }

  /* 1. Backend OTP API */
  if (OTP_API_URL) {
    const res = await fetch(`${OTP_API_URL}/sendOtp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: normalized, displayName: displayName.trim() }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error ?? 'Failed to send verification OTP');
    return { sent: true };
  }

  /* 2. EmailJS client-side delivery */
  const code = generateSixDigitOtp();
  const hash = await sha256(`${normalized}:${code}`);
  const store = readLocalOtps();
  store[normalized] = { hash, expiresAt: Date.now() + OTP_TTL_MS, attempts: 0 };
  writeLocalOtps(store);

  if (EMAILJS_SERVICE && EMAILJS_TEMPLATE && EMAILJS_KEY) {
    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: EMAILJS_SERVICE,
        template_id: EMAILJS_TEMPLATE,
        user_id: EMAILJS_KEY,
        template_params: {
          to_email: normalized,
          to_name: displayName.trim() || 'User',
          otp_code: code,
        },
      }),
    });
    if (!res.ok) throw new Error('Failed to send OTP email via EmailJS');
    return { sent: true };
  }

  /* 3. Local Preview fallback (only when Firebase is unconfigured) */
  if (!isFirebaseConfigured) {
    return { sent: true, previewCode: code };
  }

  throw new Error(
    'Email OTP endpoint is not configured. Set VITE_OTP_API_URL or VITE_EMAILJS_* in .env.',
  );
}

export async function verifyEmailOtp(email: string, otp: string): Promise<void> {
  const normalized = email.trim().toLowerCase();
  const code = otp.trim();
  if (!/^\d{6}$/.test(code)) {
    throw new Error('Enter the 6-digit OTP sent to your email');
  }

  /* 1. Backend OTP API */
  if (OTP_API_URL) {
    const res = await fetch(`${OTP_API_URL}/verifyOtp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: normalized, otp: code }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body.error ?? 'Invalid verification code');
    return;
  }

  /* 2 / 3. Hashed local/EmailJS OTP verification */
  const store = readLocalOtps();
  const entry = store[normalized];
  if (!entry) {
    throw new Error('No OTP found for this email. Please request a new code.');
  }
  if (Date.now() > entry.expiresAt) {
    delete store[normalized];
    writeLocalOtps(store);
    throw new Error('OTP expired. Please request a new code.');
  }
  if (entry.attempts >= MAX_ATTEMPTS) {
    throw new Error('Too many failed attempts. Please request a new code.');
  }

  const candidateHash = await sha256(`${normalized}:${code}`);
  if (candidateHash !== entry.hash) {
    entry.attempts += 1;
    store[normalized] = entry;
    writeLocalOtps(store);
    throw new Error('Invalid OTP code. Please check and try again.');
  }

  delete store[normalized];
  writeLocalOtps(store);
}
