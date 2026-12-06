/**
 * Local storage persistence & auth adapter used ONLY when Firebase
 * environment variables (.env) are not configured yet.
 *
 * Provisions only the single backend Admin account (no demo accounts or demo data).
 */
import type { AppUser, Board } from '../types';
import { generateId } from '../utils/helpers';

const PREFIX = 'tutorly_local_';
const SESSION_KEY = `${PREFIX}session_uid`;

interface LocalAuthRecord {
  uid: string;
  email: string;
  password: string;
  displayName: string;
}

const listeners = new Set<(uid: string | null) => void>();

function readCol<T>(col: string): Record<string, T> {
  try {
    const raw = localStorage.getItem(`${PREFIX}${col}`);
    return raw ? (JSON.parse(raw) as Record<string, T>) : {};
  } catch {
    return {};
  }
}

function writeCol<T>(col: string, map: Record<string, T>): void {
  localStorage.setItem(`${PREFIX}${col}`, JSON.stringify(map));
}

function notifyAuth() {
  const uid = localStorage.getItem(SESSION_KEY);
  listeners.forEach((cb) => cb(uid));
}

/**
 * Simulates one-time backend provisioning of the single Admin account.
 * Runs silently on boot in local preview mode; does NOT create any demo students/parents.
 */
function ensureBackendAdminProvisioned() {
  const users = readCol<AppUser>('users');
  const hasAdmin = Object.values(users).some((u) => u.role === 'admin');
  if (hasAdmin) return;

  const uid = 'backend-admin-1';
  const email = 'admin@tutorly.app';
  const password = import.meta.env.VITE_LOCAL_ADMIN_PASSWORD || 'Admin@123';
  const displayName = 'Tutor Admin';
  const createdAt = new Date().toISOString();

  const authMap = readCol<LocalAuthRecord>('auth_accounts');
  authMap[uid] = { uid, email, password, displayName };
  writeCol('auth_accounts', authMap);

  users[uid] = {
    uid,
    email,
    displayName,
    role: 'admin',
    linkedStudentIds: [],
    emailVerified: true,
    approvalStatus: 'approved',
    createdAt,
  };
  writeCol('users', users);
}

export const localDb = {
  getDocument<T>(col: string, id: string): T | null {
    return readCol<T>(col)[id] ?? null;
  },
  setDocument<T>(col: string, id: string, data: T): void {
    const map = readCol<T>(col);
    map[id] = data;
    writeCol(col, map);
  },
  updateDocument<T extends object>(col: string, id: string, partial: Partial<T>): void {
    const map = readCol<T>(col);
    if (!map[id]) return;
    map[id] = { ...map[id], ...partial };
    writeCol(col, map);
  },
  deleteDocument(col: string, id: string): void {
    const map = readCol<unknown>(col);
    delete map[id];
    writeCol(col, map);
  },
  getAllDocuments<T>(col: string): T[] {
    return Object.values(readCol<T>(col));
  },
  queryDocuments<T extends Record<string, any>>(
    col: string,
    field: string,
    op: string,
    value: unknown,
  ): T[] {
    const all = Object.values(readCol<T>(col));
    if (op === '==') return all.filter((d) => d[field] === value);
    if (op === 'in' && Array.isArray(value)) return all.filter((d) => value.includes(d[field]));
    return all;
  },
  queryDocuments2<T extends Record<string, any>>(
    col: string,
    f1: string,
    v1: unknown,
    f2: string,
    v2: unknown,
  ): T[] {
    return Object.values(readCol<T>(col)).filter((d) => d[f1] === v1 && d[f2] === v2);
  },
  getDocumentsByIds<T>(col: string, ids: string[]): T[] {
    const map = readCol<T>(col);
    return ids.map((id) => map[id]).filter((d): d is T => Boolean(d));
  },
  docExists(col: string, id: string): boolean {
    return Boolean(readCol<unknown>(col)[id]);
  },
};

export interface RegisterPayload {
  email: string;
  password: string;
  displayName: string;
  role: 'student' | 'parent';
  requestedGrade?: number;
  requestedBoard?: Board;
  requestedChildName?: string;
}

export const localAuth = {
  onAuth(cb: (uid: string | null) => void): () => void {
    ensureBackendAdminProvisioned();
    listeners.add(cb);
    queueMicrotask(() => cb(localStorage.getItem(SESSION_KEY)));
    return () => {
      listeners.delete(cb);
    };
  },
  signIn(email: string, password: string): string {
    ensureBackendAdminProvisioned();
    const accounts = localDb.getAllDocuments<LocalAuthRecord>('auth_accounts');
    const found = accounts.find(
      (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password,
    );
    if (!found) throw new Error('auth/invalid-credential');
    localStorage.setItem(SESSION_KEY, found.uid);
    notifyAuth();
    return found.uid;
  },
  registerPendingUser(payload: RegisterPayload): AppUser {
    ensureBackendAdminProvisioned();
    const accounts = localDb.getAllDocuments<LocalAuthRecord>('auth_accounts');
    const normalized = payload.email.trim().toLowerCase();
    if (accounts.some((a) => a.email.toLowerCase() === normalized)) {
      throw new Error('auth/email-already-in-use');
    }
    if (payload.password.length < 6) throw new Error('auth/weak-password');

    const uid = generateId();
    localDb.setDocument<LocalAuthRecord>('auth_accounts', uid, {
      uid,
      email: normalized,
      password: payload.password,
      displayName: payload.displayName.trim(),
    });

    const appUser: AppUser = {
      uid,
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
    localDb.setDocument('users', uid, appUser);
    localStorage.setItem(SESSION_KEY, uid);
    notifyAuth();
    return appUser;
  },
  createUserAccount(
    email: string,
    password: string,
    displayName: string,
    role: 'student' | 'parent',
    linkedStudentIds: string[],
  ): AppUser {
    const accounts = localDb.getAllDocuments<LocalAuthRecord>('auth_accounts');
    const normalized = email.trim().toLowerCase();
    if (accounts.some((a) => a.email.toLowerCase() === normalized)) {
      throw new Error('Email already exists');
    }
    if (password.length < 6) throw new Error('Password must be at least 6 characters');
    const uid = generateId();
    localDb.setDocument<LocalAuthRecord>('auth_accounts', uid, {
      uid,
      email: normalized,
      password,
      displayName,
    });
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
    localDb.setDocument('users', uid, appUser);
    return appUser;
  },
  signOut(): void {
    localStorage.removeItem(SESSION_KEY);
    notifyAuth();
  },
};

export const localFiles = {
  uploadFile(_path: string, file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      if (file.size > 2 * 1024 * 1024) {
        reject(new Error('In Local Preview mode, files must be under 2 MB'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  },
};
