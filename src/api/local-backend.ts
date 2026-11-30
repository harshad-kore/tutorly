/**
 * Local storage persistence & auth adapter used ONLY when Firebase
 * environment variables (.env) are not configured yet.
 */
import type { AppUser, AttendanceRecord, ParentFeedback, Student, StudyMaterial, TestMarksheet } from '../types';
import { today } from '../utils/helpers';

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

export const localDb = {
  getDocument<T>(col: string, id: string): T | null {
    return readCol<T>(col)[id] ?? null;
  },
  setDocument<T>(col: string, id: string, data: T): void {
    const map = readCol<T>(col);
    map[id] = data;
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

export const localAuth = {
  onAuth(cb: (uid: string | null) => void): () => void {
    listeners.add(cb);
    queueMicrotask(() => cb(localStorage.getItem(SESSION_KEY)));
    return () => {
      listeners.delete(cb);
    };
  },
  signIn(email: string, password: string): string {
    const accounts = localDb.getAllDocuments<LocalAuthRecord>('auth_accounts');
    const found = accounts.find(
      (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password,
    );
    if (!found) throw new Error('auth/invalid-credential');
    localStorage.setItem(SESSION_KEY, found.uid);
    notifyAuth();
    return found.uid;
  },
  registerAdmin(email: string, password: string, displayName: string): AppUser {
    const accounts = localDb.getAllDocuments<LocalAuthRecord>('auth_accounts');
    if (accounts.some((a) => a.email.toLowerCase() === email.trim().toLowerCase())) {
      throw new Error('auth/email-already-in-use');
    }
    if (password.length < 6) throw new Error('auth/weak-password');
    const uid = crypto.randomUUID();
    localDb.setDocument<LocalAuthRecord>('auth_accounts', uid, {
      uid,
      email: email.trim(),
      password,
      displayName,
    });
    const appUser: AppUser = {
      uid,
      email: email.trim(),
      displayName,
      role: 'admin',
      linkedStudentIds: [],
      createdAt: new Date().toISOString(),
    };
    localDb.setDocument('users', uid, appUser);
    localDb.setDocument('config', 'app', { adminExists: true });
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
    if (accounts.some((a) => a.email.toLowerCase() === email.trim().toLowerCase())) {
      throw new Error('Email already exists');
    }
    if (password.length < 6) throw new Error('Password must be at least 6 characters');
    const uid = crypto.randomUUID();
    localDb.setDocument<LocalAuthRecord>('auth_accounts', uid, {
      uid,
      email: email.trim(),
      password,
      displayName,
    });
    const appUser: AppUser = {
      uid,
      email: email.trim(),
      displayName,
      role,
      linkedStudentIds,
      createdAt: new Date().toISOString(),
    };
    localDb.setDocument('users', uid, appUser);
    return appUser;
  },
  signOut(): void {
    localStorage.removeItem(SESSION_KEY);
    notifyAuth();
  },
  signInAsDemoRole(role: 'admin' | 'student' | 'parent'): void {
    seedDemoData();
    const uidMap = {
      admin: 'demo-admin',
      student: 'demo-student-aarav',
      parent: 'demo-parent-sharma',
    };
    localStorage.setItem(SESSION_KEY, uidMap[role]);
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

function seedDemoData() {
  if (localDb.docExists('config', 'demo_seeded')) return;
  const now = new Date().toISOString();
  const t = today();

  const s1: Student = {
    id: 'stu-aarav',
    name: 'Aarav Sharma',
    grade: 5,
    board: 'CBSE',
    subjects: ['Mathematics', 'Science', 'English'],
    parentName: 'Priya Sharma',
    parentPhone: '9876543210',
    parentEmail: 'priya@tutorly.app',
    address: 'Indiranagar, Bengaluru',
    notes: 'Strong in mental math; needs geometry practice.',
    createdAt: now,
    updatedAt: now,
  };
  const s2: Student = {
    id: 'stu-diya',
    name: 'Diya Patel',
    grade: 7,
    board: 'ICSE',
    subjects: ['Mathematics', 'Physics', 'Chemistry'],
    parentName: 'Rohan Patel',
    parentPhone: '9822011223',
    parentEmail: 'rohan@tutorly.app',
    address: 'Kothrud, Pune',
    notes: 'Preparing for Olympiad.',
    createdAt: now,
    updatedAt: now,
  };
  localDb.setDocument('students', s1.id, s1);
  localDb.setDocument('students', s2.id, s2);

  const a1: AttendanceRecord = { id: 'att-1', studentId: s1.id, date: t, status: 'present', note: '' };
  const a2: AttendanceRecord = { id: 'att-2', studentId: s2.id, date: t, status: 'late', note: '' };
  localDb.setDocument('attendance', a1.id, a1);
  localDb.setDocument('attendance', a2.id, a2);

  const m1: TestMarksheet = {
    id: 'ms-1',
    studentId: s1.id,
    testName: 'Fractions Unit Quiz',
    subject: 'Mathematics',
    date: t,
    totalMarks: 50,
    obtainedMarks: 44,
    grade: 'A',
    remarks: 'Great improvement on word problems.',
    createdAt: now,
  };
  const m2: TestMarksheet = {
    id: 'ms-2',
    studentId: s1.id,
    testName: 'Mid-Term Science Test',
    subject: 'Science',
    date: t,
    totalMarks: 100,
    obtainedMarks: 82,
    grade: 'A',
    remarks: 'Well-labeled diagrams.',
    createdAt: now,
  };
  const m3: TestMarksheet = {
    id: 'ms-3',
    studentId: s2.id,
    testName: 'Motion & Force Quiz',
    subject: 'Physics',
    date: t,
    totalMarks: 50,
    obtainedMarks: 46,
    grade: 'A+',
    remarks: 'Excellent numerical accuracy.',
    createdAt: now,
  };
  localDb.setDocument('marksheets', m1.id, m1);
  localDb.setDocument('marksheets', m2.id, m2);
  localDb.setDocument('marksheets', m3.id, m3);

  const f1: ParentFeedback = {
    id: 'fb-1',
    studentId: s1.id,
    parentName: 'Priya Sharma',
    type: 'concern',
    message: 'Aarav finds division of mixed fractions tricky. Could you share extra practice sheets?',
    response: 'Uploaded a Grade 5 CBSE Fractions worksheet to his study materials!',
    status: 'open',
    createdAt: now,
  };
  localDb.setDocument('feedback', f1.id, f1);

  const mat1: StudyMaterial = {
    id: 'mat-1',
    title: 'Fractions & Decimals Practice Sheet',
    description: '20 solved examples + 15 practice sums for CBSE Class 5',
    board: 'CBSE',
    grade: 5,
    subject: 'Mathematics',
    fileName: 'cbse-grade5-fractions.txt',
    fileType: 'text/plain',
    fileSize: 124,
    fileUrl: 'data:text/plain;charset=utf-8,' + encodeURIComponent('Tutorly Study Material\nCBSE Grade 5 - Mathematics\nTopic: Fractions & Decimals Practice Problems\n1. Simplify 12/18\n2. Add 2 1/3 + 1 3/4'),
    storagePath: '',
    uploadedAt: now,
  };
  const mat2: StudyMaterial = {
    id: 'mat-2',
    title: 'Laws of Motion Summary Notes',
    description: 'Formula sheet for ICSE Grade 7 Physics',
    board: 'ICSE',
    grade: 7,
    subject: 'Physics',
    fileName: 'icse-grade7-motion.txt',
    fileType: 'text/plain',
    fileSize: 108,
    fileUrl: 'data:text/plain;charset=utf-8,' + encodeURIComponent('Tutorly Study Material\nICSE Grade 7 - Physics\nTopic: Motion & Force Formula Sheet\nv = u + at\ns = ut + 1/2 at^2'),
    storagePath: '',
    uploadedAt: now,
  };
  localDb.setDocument('materials', mat1.id, mat1);
  localDb.setDocument('materials', mat2.id, mat2);

  const demoAccounts: Array<{ auth: LocalAuthRecord; user: AppUser }> = [
    {
      auth: { uid: 'demo-admin', email: 'tutor@tutorly.app', password: 'password123', displayName: 'Harshad (Tutor)' },
      user: { uid: 'demo-admin', email: 'tutor@tutorly.app', displayName: 'Harshad (Tutor)', role: 'admin', linkedStudentIds: [], createdAt: now },
    },
    {
      auth: { uid: 'demo-student-aarav', email: 'aarav@tutorly.app', password: 'password123', displayName: 'Aarav Sharma' },
      user: { uid: 'demo-student-aarav', email: 'aarav@tutorly.app', displayName: 'Aarav Sharma', role: 'student', linkedStudentIds: ['stu-aarav'], createdAt: now },
    },
    {
      auth: { uid: 'demo-parent-sharma', email: 'priya@tutorly.app', password: 'password123', displayName: 'Priya Sharma' },
      user: { uid: 'demo-parent-sharma', email: 'priya@tutorly.app', displayName: 'Priya Sharma', role: 'parent', linkedStudentIds: ['stu-aarav'], createdAt: now },
    },
  ];
  demoAccounts.forEach(({ auth, user }) => {
    localDb.setDocument('auth_accounts', auth.uid, auth);
    localDb.setDocument('users', user.uid, user);
  });

  localDb.setDocument('config', 'app', { adminExists: true });
  localDb.setDocument('config', 'demo_seeded', { seeded: true });
}
