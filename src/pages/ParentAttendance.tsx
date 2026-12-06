import { useState, useMemo } from 'react';
import { format, parseISO, startOfMonth, subDays } from 'date-fns';
import { CalendarCheck, GraduationCap } from 'lucide-react';
import { useStore } from '../store/useStore';
import EmptyState from '../components/EmptyState';
import { computeAttendanceSummary, localDateString, statusColor } from '../utils/helpers';
import type { AttendanceStatus } from '../types';

type RangePreset = 'all' | 'month' | '30d' | '7d' | 'custom';
type StatusFilter = 'all' | AttendanceStatus;

const PRESETS: { id: Exclude<RangePreset, 'custom'>; label: string }[] = [
  { id: 'all',   label: 'All Time' },
  { id: 'month', label: 'This Month' },
  { id: '30d',   label: 'Last 30 Days' },
  { id: '7d',    label: 'Last 7 Days' },
];

const STATUS_FILTERS: { id: StatusFilter; label: string }[] = [
  { id: 'all',     label: 'All' },
  { id: 'present', label: 'Present' },
  { id: 'late',    label: 'Late' },
  { id: 'absent',  label: 'Absent' },
];

export default function ParentAttendance() {
  const { students, attendance } = useStore();

  const [selectedChild, setSelectedChild] = useState('');
  const [preset, setPreset] = useState<RangePreset>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const applyPreset = (next: Exclude<RangePreset, 'custom'>) => {
    setPreset(next);
    const nowDate = new Date();
    const todayStr = localDateString(nowDate);
    if (next === 'all') {
      setFromDate('');
      setToDate('');
    } else if (next === 'month') {
      setFromDate(localDateString(startOfMonth(nowDate)));
      setToDate(todayStr);
    } else if (next === '30d') {
      setFromDate(localDateString(subDays(nowDate, 29)));
      setToDate(todayStr);
    } else {
      setFromDate(localDateString(subDays(nowDate, 6)));
      setToDate(todayStr);
    }
  };

  const handleFromChange = (val: string) => {
    setPreset('custom');
    setFromDate(val);
  };

  const handleToChange = (val: string) => {
    setPreset('custom');
    setToDate(val);
  };

  const invalidRange = Boolean(fromDate && toDate && fromDate > toDate);

  const rangeFiltered = useMemo(() => {
    if (invalidRange) return [];
    return attendance.filter((a) => {
      if (selectedChild && a.studentId !== selectedChild) return false;
      if (fromDate && a.date < fromDate) return false;
      if (toDate && a.date > toDate) return false;
      return true;
    });
  }, [attendance, selectedChild, fromDate, toDate, invalidRange]);

  const summary = useMemo(() => computeAttendanceSummary(rangeFiltered), [rangeFiltered]);

  const visibleRecords = useMemo(() => {
    return rangeFiltered
      .filter((a) => statusFilter === 'all' || a.status === statusFilter)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [rangeFiltered, statusFilter]);

  const rangeLabel = useMemo(() => {
    if (!fromDate && !toDate) return 'All recorded dates';
    if (fromDate && toDate) return `${fromDate} to ${toDate}`;
    if (fromDate) return `From ${fromDate}`;
    return `Up to ${toDate}`;
  }, [fromDate, toDate]);

  const inputCls =
    'min-h-[44px] w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100';

  if (students.length === 0) {
    return (
      <EmptyState
        icon={<CalendarCheck size={48} />}
        title="No linked child"
        description="Your linked child's attendance will appear here once configured by the tutor."
      />
    );
  }

  const presentPct = summary.total > 0 ? (summary.present / summary.total) * 100 : 0;
  const latePct = summary.total > 0 ? (summary.late / summary.total) * 100 : 0;
  const absentPct = summary.total > 0 ? (summary.absent / summary.total) * 100 : 0;

  return (
    <div className="space-y-4">
      {/* Child selector or single-child header */}
      {students.length > 1 ? (
        <select
          aria-label="Filter by child"
          className={inputCls}
          value={selectedChild}
          onChange={(e) => setSelectedChild(e.target.value)}
        >
          <option value="">All Children ({students.length})</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} — Grade {s.grade} ({s.board})
            </option>
          ))}
        </select>
      ) : (
        <div className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
            <GraduationCap size={19} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-stone-900">{students[0].name}</p>
            <p className="text-xs text-stone-600">
              Grade {students[0].grade} · {students[0].board}
            </p>
          </div>
        </div>
      )}

      {/* Date range filter card */}
      <section className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-stone-600">
            Date Range
          </h2>
          {preset === 'custom' && (
            <button
              type="button"
              onClick={() => applyPreset('all')}
              className="min-h-[44px] px-2 text-xs font-semibold text-brand-700 active:text-brand-800"
            >
              Reset
            </button>
          )}
        </div>

        {/* Presets */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className={`min-h-[44px] rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                preset === p.id
                  ? 'bg-brand-600 text-white'
                  : 'bg-stone-100 text-stone-700 active:bg-stone-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Custom From / To date pickers */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="att-from" className="mb-1 block text-xs font-medium text-stone-600">
              From
            </label>
            <input
              id="att-from"
              type="date"
              className={inputCls}
              value={fromDate}
              onChange={(e) => handleFromChange(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="att-to" className="mb-1 block text-xs font-medium text-stone-600">
              To
            </label>
            <input
              id="att-to"
              type="date"
              className={inputCls}
              value={toDate}
              onChange={(e) => handleToChange(e.target.value)}
            />
          </div>
        </div>

        {invalidRange && (
          <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
            Start date must be on or before end date.
          </p>
        )}
      </section>

      {/* Overall attendance summary */}
      <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">
              Overall Attendance
            </p>
            <p className="mt-0.5 text-xs text-stone-600">{rangeLabel}</p>
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold leading-none text-stone-900">
              {summary.total > 0 ? `${summary.rate}%` : '—'}
            </p>
            <p className="mt-1 text-xs font-medium text-stone-600">
              {summary.present} of {summary.total} {summary.total === 1 ? 'day' : 'days'} present
            </p>
          </div>
        </div>

        {/* Segmented distribution bar */}
        <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-stone-100">
          {summary.total > 0 && (
            <>
              {presentPct > 0 && (
                <div className="bg-emerald-500 transition-all" style={{ width: `${presentPct}%` }} />
              )}
              {latePct > 0 && (
                <div className="bg-amber-500 transition-all" style={{ width: `${latePct}%` }} />
              )}
              {absentPct > 0 && (
                <div className="bg-rose-500 transition-all" style={{ width: `${absentPct}%` }} />
              )}
            </>
          )}
        </div>

        {/* Counts grid */}
        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="rounded-xl bg-stone-50 px-2 py-2.5">
            <p className="text-lg font-bold text-stone-900">{summary.total}</p>
            <p className="text-[11px] font-semibold text-stone-600">Total</p>
          </div>
          <div className="rounded-xl bg-emerald-50 px-2 py-2.5">
            <p className="text-lg font-bold text-emerald-800">{summary.present}</p>
            <p className="text-[11px] font-semibold text-emerald-800">Present</p>
          </div>
          <div className="rounded-xl bg-amber-50 px-2 py-2.5">
            <p className="text-lg font-bold text-amber-800">{summary.late}</p>
            <p className="text-[11px] font-semibold text-amber-800">Late</p>
          </div>
          <div className="rounded-xl bg-rose-50 px-2 py-2.5">
            <p className="text-lg font-bold text-rose-800">{summary.absent}</p>
            <p className="text-[11px] font-semibold text-rose-800">Absent</p>
          </div>
        </div>
      </section>

      {/* Status filter pills */}
      {rangeFiltered.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                statusFilter === f.id
                  ? 'bg-brand-600 text-white'
                  : 'bg-stone-200/70 text-stone-700 active:bg-stone-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {/* Attendance history list */}
      {visibleRecords.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck size={44} />}
          title="No attendance records"
          description={
            rangeFiltered.length === 0
              ? 'No attendance marked in the selected date range.'
              : `No ${statusFilter} records in the selected date range.`
          }
          action={
            (fromDate || toDate || statusFilter !== 'all') ? (
              <button
                type="button"
                onClick={() => {
                  applyPreset('all');
                  setStatusFilter('all');
                }}
                className="mt-1 min-h-[44px] rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white active:bg-brand-700"
              >
                Show All Dates
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-2">
          {visibleRecords.map((a) => {
            const child = students.find((s) => s.id === a.studentId);
            let dateLabel = a.date;
            try {
              dateLabel = format(parseISO(a.date), 'EEE, dd MMM yyyy');
            } catch {
              // fallback to raw date string
            }
            return (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-stone-900">{dateLabel}</p>
                  {students.length > 1 && child && (
                    <p className="text-xs font-medium text-stone-600">{child.name}</p>
                  )}
                  {a.note && <p className="mt-0.5 text-xs text-stone-600">{a.note}</p>}
                </div>
                <span
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold capitalize ${statusColor(a.status)}`}
                >
                  {a.status}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
