import type { AttendanceRecord, Board } from '../types';

export const BOARDS: Board[] = ['CBSE', 'ICSE', 'State', 'IB', 'Other'];
export const GRADES = Array.from({ length: 12 }, (_, i) => i + 1);
export const COMMON_SUBJECTS = [
  'Mathematics', 'Science', 'English', 'Hindi', 'Social Studies',
  'Physics', 'Chemistry', 'Biology', 'Computer Science', 'Accounts',
  'Economics', 'History', 'Geography',
];

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function now(): string {
  return new Date().toISOString();
}

export function localDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function today(): string {
  return localDateString(new Date());
}

export function computeAttendanceSummary(records: Pick<AttendanceRecord, 'status'>[]) {
  const total = records.length;
  const present = records.filter((r) => r.status === 'present').length;
  const late = records.filter((r) => r.status === 'late').length;
  const absent = records.filter((r) => r.status === 'absent').length;
  const rate = total > 0 ? Math.round((present / total) * 100) : 0;
  return { total, present, late, absent, rate };
}

export function pct(obtained: number, total: number): number {
  return total === 0 ? 0 : Math.round((obtained / total) * 100);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function gradeFromPct(p: number): string {
  if (p >= 90) return 'A+';
  if (p >= 80) return 'A';
  if (p >= 70) return 'B+';
  if (p >= 60) return 'B';
  if (p >= 50) return 'C';
  if (p >= 40) return 'D';
  return 'F';
}

export function statusColor(status: string): string {
  switch (status) {
    case 'present':     return 'bg-emerald-100 text-emerald-800';
    case 'absent':      return 'bg-rose-100 text-rose-800';
    case 'late':        return 'bg-amber-100 text-amber-800';
    case 'concern':     return 'bg-rose-100 text-rose-800';
    case 'feedback':    return 'bg-sky-100 text-sky-800';
    case 'appreciation':return 'bg-emerald-100 text-emerald-800';
    case 'open':        return 'bg-amber-100 text-amber-800';
    case 'resolved':    return 'bg-emerald-100 text-emerald-800';
    default:            return 'bg-stone-100 text-stone-700';
  }
}
