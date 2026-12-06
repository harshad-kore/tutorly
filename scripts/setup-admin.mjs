/**
 * One-time backend Admin setup script for Firebase.
 *
 * Usage:
 *   npm install firebase-admin   # (or run from a folder with firebase-admin installed)
 *   set GOOGLE_APPLICATION_CREDENTIALS=path\to\serviceAccountKey.json
 *   node scripts/setup-admin.mjs <email> <password> "<displayName>"
 */

import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const [, , email, password, displayName = 'Tutor Admin'] = process.argv;

if (!email || !password || password.length < 6) {
  console.error('Usage: node scripts/setup-admin.mjs <email> <password(min 6 chars)> "<displayName>"');
  process.exit(1);
}

initializeApp({ credential: applicationDefault() });
const auth = getAuth();
const databaseId = process.env.FIREBASE_DATABASE_ID || 'tutorly';
const db = getFirestore(databaseId);

async function main() {
  const existingAdmins = await db.collection('users').where('role', '==', 'admin').get();
  if (!existingAdmins.empty) {
    console.error('An admin user already exists in Firestore. Aborting one-time setup.');
    process.exit(1);
  }

  let userRecord;
  try {
    userRecord = await auth.getUserByEmail(email);
    await auth.updateUser(userRecord.uid, { password, displayName, emailVerified: true });
  } catch {
    userRecord = await auth.createUser({ email, password, displayName, emailVerified: true });
  }

  await auth.setCustomUserClaims(userRecord.uid, { role: 'admin' });

  await db.collection('users').doc(userRecord.uid).set({
    uid: userRecord.uid,
    email,
    displayName,
    role: 'admin',
    linkedStudentIds: [],
    emailVerified: true,
    approvalStatus: 'approved',
    createdAt: new Date().toISOString(),
  });

  console.log(`Admin account created successfully for ${email} (uid: ${userRecord.uid})`);
}

main().catch((err) => {
  console.error('Failed to setup admin:', err);
  process.exit(1);
});
