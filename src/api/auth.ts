import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../config/firebase';
import { setDocument, getDocument } from './firestore';
import { localAuth } from './local-backend';
import type { AppUser } from '../types';

export interface AuthSessionUser {
  uid: string;
}

/* ── listen ── */
export function onAuth(cb: (user: AuthSessionUser | null) => void) {
  if (!isFirebaseConfigured || !auth) {
    return localAuth.onAuth((uid) => cb(uid ? { uid } : null));
  }
  return onAuthStateChanged(auth, (fbUser) => cb(fbUser ? { uid: fbUser.uid } : null));
}

/* ── login ── */
export async function signIn(email: string, password: string) {
  if (!isFirebaseConfigured || !auth) {
    localAuth.signIn(email, password);
    return;
  }
  await signInWithEmailAndPassword(auth, email, password);
}

/* ── demo quick login (only available when Firebase .env is unconfigured) ── */
export function signInDemo(role: 'admin' | 'student' | 'parent') {
  if (isFirebaseConfigured) throw new Error('Demo login disabled in production');
  localAuth.signInAsDemoRole(role);
}

/* ── register first admin ── */
export async function registerAdmin(email: string, password: string, displayName: string) {
  if (!isFirebaseConfigured || !auth) {
    return localAuth.registerAdmin(email, password, displayName);
  }
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName });
  const appUser: AppUser = {
    uid: cred.user.uid,
    email,
    displayName,
    role: 'admin',
    linkedStudentIds: [],
    createdAt: new Date().toISOString(),
  };
  await setDocument('users', cred.user.uid, appUser);
  await setDocument('config', 'app', { adminExists: true });
  return appUser;
}

/* ── admin creates user via REST (keeps admin session) ── */
export async function createUserAccount(
  email: string,
  password: string,
  displayName: string,
  role: 'student' | 'parent',
  linkedStudentIds: string[],
): Promise<AppUser> {
  if (!isFirebaseConfigured) {
    return localAuth.createUserAccount(email, password, displayName, role, linkedStudentIds);
  }
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY;
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, displayName, returnSecureToken: false }),
    },
  );
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message ?? 'Failed to create account');
  }
  const data = await res.json();
  const uid: string = data.localId;

  const appUser: AppUser = {
    uid,
    email,
    displayName,
    role,
    linkedStudentIds,
    createdAt: new Date().toISOString(),
  };
  await setDocument('users', uid, appUser);
  return appUser;
}

/* ── fetch user profile ── */
export async function fetchUserProfile(uid: string): Promise<AppUser | null> {
  return getDocument<AppUser>('users', uid);
}

/* ── logout ── */
export async function signOutUser() {
  if (!isFirebaseConfigured || !auth) {
    localAuth.signOut();
    return;
  }
  return fbSignOut(auth);
}
