import { useState } from 'react';
import { useStore } from '../store/useStore';
import EmptyState from '../components/EmptyState';
import { today, statusColor } from '../utils/helpers';
import { ChevronLeft, ChevronRight, Users } from 'lucide-react';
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
      <div className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white p-2.5 shadow-sm">
        <button
          type="button"
          onClick={prev}
          aria-label="Previous day"
          className="flex h-11 w-11 items-center justify-center rounded-xl text-stone-700 active:bg-stone-100"
        >
          <ChevronLeft size={20} />
        </button>
        <div className="text-center">
          <p className="text-sm font-semibold text-stone-900">{dateLabel}</p>
          {date === today() && <p className="text-xs font-medium text-brand-700">Today</p>}
        </div>
        <button
          type="button"
          onClick={next}
          aria-label="Next day"
          className="flex h-11 w-11 items-center justify-center rounded-xl text-stone-700 active:bg-stone-100"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {/* summary chips */}
      <div className="flex flex-wrap gap-2">
        {(['present', 'absent', 'late'] as const).map((s) => (
          <span key={s} className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${statusColor(s)}`}>
            {s} {counts[s]}
          </span>
        ))}
        <span className="rounded-lg bg-stone-200/70 px-3 py-1.5 text-xs font-semibold text-stone-700">
          Unmarked {counts.unmarked}
        </span>
      </div>

      {/* student list */}
      <div className="space-y-3">
        {students.map((s) => {
          const current = getStatus(s.id);
          return (
            <div
              key={s.id}
              className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-3 min-w-0">
                {/* avatar */}
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
                  {s.name.charAt(0).toUpperCase()}
                </div>

                {/* name */}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-stone-900">{s.name}</p>
                  <p className="text-xs text-stone-600">Grade {s.grade} · {s.board}</p>
                </div>
              </div>

              {/* status toggles (44px+ tall tap targets) */}
              <div className="grid grid-cols-3 gap-2 sm:w-64 sm:shrink-0">
                {STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setAttendance(s.id, date, st)}
                    className={`min-h-[44px] rounded-xl px-2 py-2 text-xs font-semibold capitalize transition-colors ${
                      current === st
                        ? statusColor(st) + ' ring-1 ring-inset ring-current/25'
                        : 'bg-stone-100 text-stone-600 active:bg-stone-200'
                    }`}
                  >
                    {st}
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
          type="button"
          onClick={() => students.forEach((s) => setAttendance(s.id, date, 'present'))}
          className="min-h-[48px] flex-1 rounded-xl bg-emerald-600 py-3 text-center text-sm font-semibold text-white active:bg-emerald-700"
        >
          All Present
        </button>
        <button
          type="button"
          onClick={() => students.forEach((s) => setAttendance(s.id, date, 'absent'))}
          className="min-h-[48px] flex-1 rounded-xl bg-rose-600 py-3 text-center text-sm font-semibold text-white active:bg-rose-700"
        >
          All Absent
        </button>
      </div>
    </div>
  );
}
