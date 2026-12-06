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

const memoryOtps: Record<string, LocalOtpEntry> = {};

function generateSixDigitOtp(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return String(100000 + (arr[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

/* Pure JS SHA-256 fallback for non-secure HTTP contexts (e.g., mobile testing via LAN IP) */
function sha256Fallback(bytes: Uint8Array): string {
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(7, w[i - 15]) ^ rotr(18, w[i - 15]) ^ (w[i - 15] >>> 3);
      const s1 = rotr(17, w[i - 2]) ^ rotr(19, w[i - 2]) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g; g = f; f = e;
      e = (d + temp1) >>> 0;
      d = c; c = b; b = a;
      a = (temp1 + temp2) >>> 0;
    }

    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
  }

  return Array.from(H, (x) => x.toString(16).padStart(8, '0')).join('');
}

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return sha256Fallback(bytes);
}

function readLocalOtps(): Record<string, LocalOtpEntry> {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LocalOtpEntry>) : { ...memoryOtps };
  } catch {
    return { ...memoryOtps };
  }
}

function writeLocalOtps(map: Record<string, LocalOtpEntry>): void {
  Object.keys(memoryOtps).forEach((k) => delete memoryOtps[k]);
  Object.assign(memoryOtps, map);
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors in restricted contexts
  }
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
