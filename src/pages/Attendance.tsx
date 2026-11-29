import { useState } from 'react';
import { useStore } from '../store/useStore';
import EmptyState from '../components/EmptyState';
import { today } from '../api/storage';
import { statusColor } from '../utils/helpers';
import { CalendarCheck, ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { format, addDays, subDays, parseISO } from 'date-fns';
import type { AttendanceStatus } from '../types';

const STATUSES: AttendanceStatus[] = ['present', 'absent', 'late'];

export default function Attendance() {
  const { students, attendance, setAttendance } = useStore();
  const [date, setDate] = useState(today());

  const dateLabel = format(parseISO(date), 'EEE, dd MMM yyyy');
  const prev = () => setDate(format(subDays(parseISO(date), 1), 'yyyy-MM-dd'));
  const next = () => setDate(format(addDays(parseISO(date), 1), 'yyyy-MM-dd'));

  const getStatus = (sid: string): AttendanceStatus | null => {
    const r = attendance.find((a) => a.studentId === sid && a.date === date);
    return r?.status ?? null;
  };

  const counts = {
    present: students.filter((s) => getStatus(s.id) === 'present').length,
    absent: students.filter((s) => getStatus(s.id) === 'absent').length,
    late: students.filter((s) => getStatus(s.id) === 'late').length,
    unmarked: students.filter((s) => getStatus(s.id) === null).length,
  };

  if (students.length === 0) {
    return (
      <EmptyState
        icon={<Users size={48} />}
        title="No students yet"
        description="Add students first to start tracking attendance"
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* date nav */}
      <div className="flex items-center justify-between rounded-2xl bg-white p-3 shadow-sm border border-stone-100">
        <button onClick={prev} className="flex h-10 w-10 items-center justify-center rounded-xl active:bg-stone-100">
          <ChevronLeft size={20} className="text-stone-600" />
        </button>
        <div className="text-center">
          <p className="text-sm font-semibold text-stone-900">{dateLabel}</p>
          <p className="text-xs text-stone-400">{date === today() ? 'Today' : ''}</p>
        </div>
        <button onClick={next} className="flex h-10 w-10 items-center justify-center rounded-xl active:bg-stone-100">
          <ChevronRight size={20} className="text-stone-600" />
        </button>
      </div>

      {/* summary chips */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(['present', 'absent', 'late'] as const).map((s) => (
          <span key={s} className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${statusColor(s)}`}>
            {s} {counts[s]}
          </span>
        ))}
        <span className="shrink-0 rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-500">
          Unmarked {counts.unmarked}
        </span>
      </div>

      {/* student list */}
      <div className="space-y-2">
        {students.map((s) => {
          const current = getStatus(s.id);
          return (
            <div
              key={s.id}
              className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm border border-stone-100"
            >
              {/* avatar */}
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-600 font-bold text-sm">
                {s.name.charAt(0).toUpperCase()}
              </div>

              {/* name */}
              <div className="flex-1 min-w-0">
                <p className="truncate text-sm font-semibold text-stone-800">{s.name}</p>
                <p className="text-xs text-stone-400">Grade {s.grade} · {s.board}</p>
              </div>

              {/* status toggles */}
              <div className="flex shrink-0 gap-1">
                {STATUSES.map((st) => (
                  <button
                    key={st}
                    onClick={() => setAttendance(s.id, date, st)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold capitalize transition-colors ${
                      current === st
                        ? statusColor(st)
                        : 'bg-stone-100 text-stone-400 active:bg-stone-200'
                    }`}
                  >
                    {st === 'present' ? 'P' : st === 'absent' ? 'A' : 'L'}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* mark-all shortcuts */}
      <div className="flex gap-2">
        <button
          onClick={() => students.forEach((s) => setAttendance(s.id, date, 'present'))}
          className="flex-1 rounded-xl bg-emerald-600 py-3 text-center text-sm font-semibold text-white active:bg-emerald-700"
        >
          All Present
        </button>
        <button
          onClick={() => students.forEach((s) => setAttendance(s.id, date, 'absent'))}
          className="flex-1 rounded-xl bg-rose-600 py-3 text-center text-sm font-semibold text-white active:bg-rose-700"
        >
          All Absent
        </button>
      </div>
    </div>
  );
}
