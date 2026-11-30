/**
 * Firebase Cloud Functions for server-side Email OTP verification.
 * Configure SMTP credentials via Firebase Functions secrets/env:
 *   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM
 */
const { onRequest } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

initializeApp();
const db = getFirestore();

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function hashValue(val) {
  return crypto.createHash('sha256').update(val).digest('hex');
}

function setCors(res) {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type');
}

exports.sendOtp = onRequest(async (req, res) => {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).send('');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const displayName = String(req.body?.displayName ?? '').trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Valid email is required' });
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const emailKey = hashValue(email);
  const now = Date.now();

  await db.collection('email_otps').doc(emailKey).set({
    email,
    codeHash: hashValue(`${email}:${code}`),
    expiresAt: now + OTP_TTL_MS,
    attempts: 0,
    verified: false,
    updatedAt: now,
  });

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT || 587) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: email,
    subject: 'Your Tutorly verification code',
    text: `Hi ${displayName || 'there'},\n\nYour Tutorly verification code is: ${code}\nIt expires in 10 minutes.\n`,
  });

  return res.json({ sent: true });
});

exports.verifyOtp = onRequest(async (req, res) => {
  setCors(res);
  if (req.method === 'OPTIONS') return res.status(204).send('');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const email = String(req.body?.email ?? '').trim().toLowerCase();
  const otp = String(req.body?.otp ?? '').trim();
  if (!email || !/^\d{6}$/.test(otp)) {
    return res.status(400).json({ error: 'Valid email and 6-digit OTP are required' });
  }

  const emailKey = hashValue(email);
  const ref = db.collection('email_otps').doc(emailKey);
  const snap = await ref.get();

  if (!snap.exists) {
    return res.status(400).json({ error: 'No verification code found. Request a new OTP.' });
  }

  const data = snap.data();
  if (Date.now() > data.expiresAt) {
    return res.status(400).json({ error: 'OTP expired. Please request a new code.' });
  }
  if (data.attempts >= MAX_ATTEMPTS) {
    return res.status(429).json({ error: 'Too many invalid attempts. Request a new OTP.' });
  }

  const expectedHash = hashValue(`${email}:${otp}`);
  if (expectedHash !== data.codeHash) {
    await ref.update({ attempts: (data.attempts || 0) + 1 });
    return res.status(400).json({ error: 'Invalid verification code.' });
  }

  await ref.delete();
  return res.json({ verified: true });
});
