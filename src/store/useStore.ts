import { create } from 'zustand';
import {
  type AppUser,
  type Student,
  type AttendanceRecord,
  type AttendanceStatus,
  type TestMarksheet,
  type ParentFeedback,
  type StudyMaterial,
} from '../types';
import {
  getAllDocuments,
  setDocument,
  updateDocument,
  deleteDocument,
  queryDocuments,
  queryDocuments2,
  getDocumentsByIds,
} from '../api/firestore';
import { fetchUserProfile } from '../api/auth';
import { uploadFile, deleteFile } from '../api/file-storage';
import { generateId, now } from '../utils/helpers';

/* ── store shape ── */
interface AppState {
  /* auth */
  user: AppUser | null;
  authLoading: boolean;
  setUser: (u: AppUser | null) => void;
  setAuthLoading: (v: boolean) => void;
  clearData: () => void;
  refreshProfile: () => Promise<void>;

  /* data */
  students: Student[];
  attendance: AttendanceRecord[];
  marksheets: TestMarksheet[];
  feedback: ParentFeedback[];
  materials: StudyMaterial[];
  appUsers: AppUser[];
  loading: boolean;

  /* data loading (role-aware) */
  loadData: () => Promise<void>;

  /* student CRUD */
  addStudent: (s: Omit<Student, 'id' | 'createdAt' | 'updatedAt'>) => Student;
  updateStudent: (id: string, s: Partial<Student>) => void;
  deleteStudent: (id: string) => void;

  /* user approval & linking (admin) */
  approveUser: (uid: string, linkedStudentIds: string[]) => Promise<void>;
  rejectUser: (uid: string) => Promise<void>;
  updateUserLinks: (uid: string, linkedStudentIds: string[]) => Promise<void>;

  /* attendance */
  setAttendance: (studentId: string, date: string, status: AttendanceStatus, note?: string) => void;

  /* marksheets */
  addMarksheet: (m: Omit<TestMarksheet, 'id' | 'createdAt'>) => void;
  deleteMarksheet: (id: string) => void;

  /* feedback */
  addFeedback: (f: Omit<ParentFeedback, 'id' | 'createdAt' | 'status' | 'response'>) => void;
  respondFeedback: (id: string, response: string) => void;
  resolveFeedback: (id: string) => void;

  /* materials */
  uploadMaterial: (
    meta: Omit<StudyMaterial, 'id' | 'uploadedAt' | 'fileUrl' | 'storagePath'>,
    file: File,
  ) => Promise<void>;
  deleteMaterial: (id: string) => void;
}

export const useStore = create<AppState>((set, get) => ({
  /* ── auth ── */
  user: null,
  authLoading: true,
  setUser: (u) => set({ user: u }),
  setAuthLoading: (v) => set({ authLoading: v }),
  clearData: () =>
    set({
      students: [],
      attendance: [],
      marksheets: [],
      feedback: [],
      materials: [],
      appUsers: [],
      loading: false,
    }),
  refreshProfile: async () => {
    const current = get().user;
    if (!current) return;
    const latest = await fetchUserProfile(current.uid);
    if (latest) {
      set({ user: latest });
      if (latest.approvalStatus === 'approved') {
        await get().loadData();
      }
    }
  },

  /* ── data defaults ── */
  students: [],
  attendance: [],
  marksheets: [],
  feedback: [],
  materials: [],
  appUsers: [],
  loading: false,

  /* ── load data strictly scoped to approved user role ── */
  loadData: async () => {
    const user = get().user;
    if (!user || user.approvalStatus !== 'approved') return;
    set({ loading: true });

    try {
      if (user.role === 'admin') {
        const [students, attendance, marksheets, feedback, materials, appUsers] =
          await Promise.all([
            getAllDocuments<Student>('students'),
            getAllDocuments<AttendanceRecord>('attendance'),
            getAllDocuments<TestMarksheet>('marksheets'),
            getAllDocuments<ParentFeedback>('feedback'),
            getAllDocuments<StudyMaterial>('materials'),
            getAllDocuments<AppUser>('users'),
          ]);
        set({ students, attendance, marksheets, feedback, materials, appUsers, loading: false });
        return;
      }

      const ids = user.linkedStudentIds ?? [];
      if (ids.length === 0) {
        set({
          students: [],
          attendance: [],
          marksheets: [],
          feedback: [],
          materials: [],
          appUsers: [],
          loading: false,
        });
        return;
      }

      const students = await getDocumentsByIds<Student>('students', ids);

      if (user.role === 'student') {
        const primaryStudent = students[0];
        const [marksheets, materials] = await Promise.all([
          queryDocuments<TestMarksheet>('marksheets', 'studentId', 'in', ids),
          primaryStudent
            ? queryDocuments2<StudyMaterial>(
                'materials',
                'grade',
                primaryStudent.grade,
                'board',
                primaryStudent.board,
              )
            : Promise.resolve([]),
        ]);
        set({
          students,
          attendance: [],
          marksheets,
          feedback: [],
          materials,
          appUsers: [],
          loading: false,
        });
        return;
      }

      /* parent role */
      const [attendance, marksheets, feedback] = await Promise.all([
        queryDocuments<AttendanceRecord>('attendance', 'studentId', 'in', ids),
        queryDocuments<TestMarksheet>('marksheets', 'studentId', 'in', ids),
        queryDocuments<ParentFeedback>('feedback', 'studentId', 'in', ids),
      ]);
      set({
        students,
        attendance,
        marksheets,
        feedback,
        materials: [],
        appUsers: [],
        loading: false,
      });
    } catch (err) {
      console.error('loadData failed', err);
      set({ loading: false });
    }
  },

  /* ── students ── */
  addStudent: (s) => {
    const student: Student = { ...s, id: generateId(), createdAt: now(), updatedAt: now() };
    set({ students: [...get().students, student] });
    setDocument('students', student.id, student);
    return student;
  },
  updateStudent: (id, data) => {
    const next = get().students.map((s) =>
      s.id === id ? { ...s, ...data, updatedAt: now() } : s,
    );
    set({ students: next });
    const updated = next.find((s) => s.id === id);
    if (updated) setDocument('students', id, updated);
  },
  deleteStudent: (id) => {
    const relAtt = get().attendance.filter((a) => a.studentId === id);
    const relMs  = get().marksheets.filter((m) => m.studentId === id);
    const relFb  = get().feedback.filter((f) => f.studentId === id);
    set({
      students:   get().students.filter((s) => s.id !== id),
      attendance: get().attendance.filter((a) => a.studentId !== id),
      marksheets: get().marksheets.filter((m) => m.studentId !== id),
      feedback:   get().feedback.filter((f) => f.studentId !== id),
    });
    deleteDocument('students', id);
    relAtt.forEach((a) => deleteDocument('attendance', a.id));
    relMs.forEach((m) => deleteDocument('marksheets', m.id));
    relFb.forEach((f) => deleteDocument('feedback', f.id));
  },

  /* ── user approvals & linking ── */
  approveUser: async (uid, linkedStudentIds) => {
    await updateDocument<AppUser>('users', uid, {
      approvalStatus: 'approved',
      linkedStudentIds,
    });
    set({
      appUsers: get().appUsers.map((u) =>
        u.uid === uid ? { ...u, approvalStatus: 'approved', linkedStudentIds } : u,
      ),
    });
  },
  rejectUser: async (uid) => {
    await updateDocument<AppUser>('users', uid, {
      approvalStatus: 'rejected',
      linkedStudentIds: [],
    });
    set({
      appUsers: get().appUsers.map((u) =>
        u.uid === uid ? { ...u, approvalStatus: 'rejected', linkedStudentIds: [] } : u,
      ),
    });
  },
  updateUserLinks: async (uid, linkedStudentIds) => {
    await updateDocument<AppUser>('users', uid, { linkedStudentIds });
    set({
      appUsers: get().appUsers.map((u) =>
        u.uid === uid ? { ...u, linkedStudentIds } : u,
      ),
    });
  },

  /* ── attendance ── */
  setAttendance: (studentId, date, status, note = '') => {
    const list = [...get().attendance];
    const idx = list.findIndex((a) => a.studentId === studentId && a.date === date);
    if (idx >= 0) {
      list[idx] = { ...list[idx], status, note };
    } else {
      list.push({ id: generateId(), studentId, date, status, note });
    }
    set({ attendance: list });
    const rec = idx >= 0 ? list[idx] : list[list.length - 1];
    setDocument('attendance', rec.id, rec);
  },

  /* ── marksheets ── */
  addMarksheet: (m) => {
    const entry: TestMarksheet = { ...m, id: generateId(), createdAt: now() };
    set({ marksheets: [...get().marksheets, entry] });
    setDocument('marksheets', entry.id, entry);
  },
  deleteMarksheet: (id) => {
    set({ marksheets: get().marksheets.filter((m) => m.id !== id) });
    deleteDocument('marksheets', id);
  },

  /* ── feedback ── */
  addFeedback: (f) => {
    const entry: ParentFeedback = { ...f, id: generateId(), createdAt: now(), status: 'open', response: '' };
    set({ feedback: [...get().feedback, entry] });
    setDocument('feedback', entry.id, entry);
  },
  respondFeedback: (id, response) => {
    const next = get().feedback.map((f) => (f.id === id ? { ...f, response } : f));
    set({ feedback: next });
    const updated = next.find((f) => f.id === id);
    if (updated) setDocument('feedback', id, updated);
  },
  resolveFeedback: (id) => {
    const next = get().feedback.map((f) => (f.id === id ? { ...f, status: 'resolved' as const } : f));
    set({ feedback: next });
    const updated = next.find((f) => f.id === id);
    if (updated) setDocument('feedback', id, updated);
  },

  /* ── materials ── */
  uploadMaterial: async (meta, file) => {
    const id = generateId();
    const storagePath = `materials/${id}/${file.name}`;
    const fileUrl = await uploadFile(storagePath, file);
    const entry: StudyMaterial = {
      ...meta,
      id,
      fileUrl,
      storagePath,
      uploadedAt: now(),
    };
    set({ materials: [...get().materials, entry] });
    await setDocument('materials', id, entry);
  },
  deleteMaterial: (id) => {
    const mat = get().materials.find((m) => m.id === id);
    set({ materials: get().materials.filter((m) => m.id !== id) });
    deleteDocument('materials', id);
    if (mat?.storagePath) deleteFile(mat.storagePath);
  },
}));
