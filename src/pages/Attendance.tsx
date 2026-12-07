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
        icon={<Users size={32} />}
        title="No students yet"
        description="Add students first to start tracking attendance"
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* date nav */}
      <div className="flex items-center justify-between rounded-[24px] border border-slate-200/70 bg-white p-2.5 shadow-sm">
        <button
          type="button"
          onClick={prev}
          aria-label="Previous day"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F7F8FA] text-[#2E3D58] active:bg-slate-200"
        >
          <ChevronLeft size={20} />
        </button>
        <div className="text-center">
          <p className="text-sm font-semibold text-[#1F242D]">{dateLabel}</p>
          {date === today() && <p className="text-xs font-semibold text-[#2E3D58]">Today</p>}
        </div>
        <button
          type="button"
          onClick={next}
          aria-label="Next day"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F7F8FA] text-[#2E3D58] active:bg-slate-200"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {/* summary chips */}
      <div className="flex flex-wrap gap-2">
        {(['present', 'absent', 'late'] as const).map((s) => (
          <span key={s} className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize ${statusColor(s)}`}>
            {s} {counts[s]}
          </span>
        ))}
        <span className="rounded-full bg-[#F1F2F5] px-3.5 py-1.5 text-xs font-semibold text-[#475060]">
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
              className="flex flex-col gap-3 rounded-[22px] border border-slate-200/70 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                {/* avatar */}
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F1F2F5] text-sm font-bold text-[#2E3D58]">
                  {s.name.charAt(0).toUpperCase()}
                </div>

                {/* name */}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#1F242D]">{s.name}</p>
                  <p className="text-xs text-[#5A6475]">Grade {s.grade} · {s.board}</p>
                </div>
              </div>

              {/* status toggles (44px+ tall tap targets) */}
              <div className="grid grid-cols-3 gap-2 sm:w-64 sm:shrink-0">
                {STATUSES.map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setAttendance(s.id, date, st)}
                    className={`min-h-[44px] rounded-full px-2 py-2 text-xs font-semibold capitalize transition-colors ${
                      current === st
                        ? statusColor(st) + ' ring-1 ring-inset ring-current/25'
                        : 'bg-[#F7F8FA] text-[#5A6475] active:bg-slate-200'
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
      <div className="flex gap-2.5">
        <button
          type="button"
          onClick={() => students.forEach((s) => setAttendance(s.id, date, 'present'))}
          className="min-h-[48px] flex-1 rounded-full bg-[#2E3D58] py-3 text-center text-sm font-semibold text-white active:bg-[#243046]"
        >
          All Present
        </button>
        <button
          type="button"
          onClick={() => students.forEach((s) => setAttendance(s.id, date, 'absent'))}
          className="min-h-[48px] flex-1 rounded-full border border-rose-200 bg-[#FCECEB] py-3 text-center text-sm font-semibold text-[#962D28] active:bg-rose-100"
        >
          All Absent
        </button>
      </div>
    </div>
  );
}
