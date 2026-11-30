/* ── Data models ── */

export type Board = 'CBSE' | 'ICSE' | 'State' | 'IB' | 'Other';
export type AttendanceStatus = 'present' | 'absent' | 'late';
export type FeedbackType = 'concern' | 'feedback' | 'appreciation';
export type FeedbackStatus = 'open' | 'resolved';
export type Role = 'admin' | 'student' | 'parent';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

/* ── Auth ── */
export interface AppUser {
  uid: string;
  email: string;
  displayName: string;
  role: Role;
  linkedStudentIds: string[];   // student → [own id]; parent → [child ids]; admin → []
  emailVerified: boolean;
  approvalStatus: ApprovalStatus;
  requestedGrade?: number;
  requestedBoard?: Board;
  requestedChildName?: string;
  createdAt: string;
}

/* ── Domain ── */
export interface Student {
  id: string;
  name: string;
  grade: number;
  board: Board;
  subjects: string[];
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  address: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  date: string;          // YYYY-MM-DD
  status: AttendanceStatus;
  note: string;
}

export interface TestMarksheet {
  id: string;
  studentId: string;
  testName: string;
  subject: string;
  date: string;          // YYYY-MM-DD
  totalMarks: number;
  obtainedMarks: number;
  grade: string;
  remarks: string;
  createdAt: string;
}

export interface ParentFeedback {
  id: string;
  studentId: string;
  parentName: string;
  type: FeedbackType;
  message: string;
  response: string;
  status: FeedbackStatus;
  createdAt: string;
}

export interface StudyMaterial {
  id: string;
  title: string;
  description: string;
  board: Board;
  grade: number;
  subject: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  fileUrl: string;       // Firebase Storage download URL
  storagePath: string;   // path in Storage for deletion
  uploadedAt: string;
}
