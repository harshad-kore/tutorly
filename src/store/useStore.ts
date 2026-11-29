import { create } from 'zustand';
import {
  type Student,
  type AttendanceRecord,
  type AttendanceStatus,
  type TestMarksheet,
  type ParentFeedback,
  type StudyMaterial,
} from '../types';
import {
  loadCollection,
  saveCollection,
  generateId,
  now,
} from '../api/storage';

/* ── helpers ── */
const persist = <T>(col: string, data: T[]) => saveCollection(col, data);

/* ── store shape ── */
interface AppState {
  /* data */
  students: Student[];
  attendance: AttendanceRecord[];
  marksheets: TestMarksheet[];
  feedback: ParentFeedback[];
  materials: StudyMaterial[];

  /* student */
  loadAll: () => void;
  addStudent: (s: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateStudent: (id: string, s: Partial<Student>) => void;
  deleteStudent: (id: string) => void;

  /* attendance */
  setAttendance: (studentId: string, date: string, status: AttendanceStatus, note?: string) => void;

  /* marksheets */
  addMarksheet: (m: Omit<TestMarksheet, 'id' | 'createdAt'>) => void;
  deleteMarksheet: (id: string) => void;

  /* parent feedback */
  addFeedback: (f: Omit<ParentFeedback, 'id' | 'createdAt' | 'status' | 'response'>) => void;
  respondFeedback: (id: string, response: string) => void;
  resolveFeedback: (id: string) => void;

  /* materials */
  addMaterial: (m: Omit<StudyMaterial, 'id' | 'uploadedAt'>) => void;
  deleteMaterial: (id: string) => void;
}

export const useStore = create<AppState>((set, get) => ({
  students: [],
  attendance: [],
  marksheets: [],
  feedback: [],
  materials: [],

  /* ── bootstrap ── */
  loadAll: () => {
    set({
      students: loadCollection<Student>('students'),
      attendance: loadCollection<AttendanceRecord>('attendance'),
      marksheets: loadCollection<TestMarksheet>('marksheets'),
      feedback: loadCollection<ParentFeedback>('feedback'),
      materials: loadCollection<StudyMaterial>('materials'),
    });
  },

  /* ── students ── */
  addStudent: (s) => {
    const student: Student = { ...s, id: generateId(), createdAt: now(), updatedAt: now() };
    const next = [...get().students, student];
    persist('students', next);
    set({ students: next });
  },
  updateStudent: (id, data) => {
    const next = get().students.map((s) =>
      s.id === id ? { ...s, ...data, updatedAt: now() } : s,
    );
    persist('students', next);
    set({ students: next });
  },
  deleteStudent: (id) => {
    const students = get().students.filter((s) => s.id !== id);
    const attendance = get().attendance.filter((a) => a.studentId !== id);
    const marksheets = get().marksheets.filter((m) => m.studentId !== id);
    const feedback = get().feedback.filter((f) => f.studentId !== id);
    persist('students', students);
    persist('attendance', attendance);
    persist('marksheets', marksheets);
    persist('feedback', feedback);
    set({ students, attendance, marksheets, feedback });
  },

  /* ── attendance ── */
  setAttendance: (studentId, date, status, note = '') => {
    let list = [...get().attendance];
    const idx = list.findIndex((a) => a.studentId === studentId && a.date === date);
    if (idx >= 0) {
      list[idx] = { ...list[idx], status, note };
    } else {
      list.push({ id: generateId(), studentId, date, status, note });
    }
    persist('attendance', list);
    set({ attendance: list });
  },

  /* ── marksheets ── */
  addMarksheet: (m) => {
    const entry: TestMarksheet = { ...m, id: generateId(), createdAt: now() };
    const next = [...get().marksheets, entry];
    persist('marksheets', next);
    set({ marksheets: next });
  },
  deleteMarksheet: (id) => {
    const next = get().marksheets.filter((m) => m.id !== id);
    persist('marksheets', next);
    set({ marksheets: next });
  },

  /* ── feedback ── */
  addFeedback: (f) => {
    const entry: ParentFeedback = { ...f, id: generateId(), createdAt: now(), status: 'open', response: '' };
    const next = [...get().feedback, entry];
    persist('feedback', next);
    set({ feedback: next });
  },
  respondFeedback: (id, response) => {
    const next = get().feedback.map((f) => (f.id === id ? { ...f, response } : f));
    persist('feedback', next);
    set({ feedback: next });
  },
  resolveFeedback: (id) => {
    const next = get().feedback.map((f) => (f.id === id ? { ...f, status: 'resolved' as const } : f));
    persist('feedback', next);
    set({ feedback: next });
  },

  /* ── materials ── */
  addMaterial: (m) => {
    const entry: StudyMaterial = { ...m, id: generateId(), uploadedAt: now() };
    const next = [...get().materials, entry];
    persist('materials', next);
    set({ materials: next });
  },
  deleteMaterial: (id) => {
    const next = get().materials.filter((m) => m.id !== id);
    persist('materials', next);
    set({ materials: next });
  },
}));
