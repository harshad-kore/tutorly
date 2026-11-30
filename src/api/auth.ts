import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as fbSignOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../config/firebase';
import { setDocument, getDocument } from './firestore';
import { localAuth, type RegisterPayload } from './local-backend';
import type { AppUser } from '../types';

export interface AuthSessionUser {
  uid: string;
}

export type { RegisterPayload };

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

/* ── student & parent self-registration (OTP verified, pending admin approval) ── */
export async function registerPendingUser(payload: RegisterPayload): Promise<AppUser> {
  if (!isFirebaseConfigured || !auth) {
    return localAuth.registerPendingUser(payload);
  }
  const normalized = payload.email.trim().toLowerCase();
  const cred = await createUserWithEmailAndPassword(auth, normalized, payload.password);
  await updateProfile(cred.user, { displayName: payload.displayName.trim() });

  const appUser: AppUser = {
    uid: cred.user.uid,
    email: normalized,
    displayName: payload.displayName.trim(),
    role: payload.role,
    linkedStudentIds: [],
    emailVerified: true,
    approvalStatus: 'pending',
    ...(payload.requestedGrade !== undefined ? { requestedGrade: payload.requestedGrade } : {}),
    ...(payload.requestedBoard !== undefined ? { requestedBoard: payload.requestedBoard } : {}),
    ...(payload.requestedChildName ? { requestedChildName: payload.requestedChildName.trim() } : {}),
    createdAt: new Date().toISOString(),
  };
  await setDocument('users', cred.user.uid, appUser);
  return appUser;
}

/* ── admin creates already-approved user via REST (keeps admin session) ── */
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
  const normalized = email.trim().toLowerCase();
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: normalized, password, displayName, returnSecureToken: false }),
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
    email: normalized,
    displayName,
    role,
    linkedStudentIds,
    emailVerified: true,
    approvalStatus: 'approved',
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
