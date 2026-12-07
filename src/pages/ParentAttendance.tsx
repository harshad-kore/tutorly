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

  /* Up to 10 most recent records in range (ascending) for Behance capsule bar strip */
  const chartBars = useMemo(() => {
    return [...rangeFiltered]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-10);
  }, [rangeFiltered]);

  const rangeLabel = useMemo(() => {
    if (!fromDate && !toDate) return 'All recorded dates';
    if (fromDate && toDate) return `${fromDate} to ${toDate}`;
    if (fromDate) return `From ${fromDate}`;
    return `Up to ${toDate}`;
  }, [fromDate, toDate]);

  const inputCls =
    'min-h-[44px] w-full rounded-2xl border border-slate-200 bg-[#F7F8FA] px-3.5 py-2.5 text-sm text-[#1F242D] focus:border-[#2E3D58] focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100';

  if (students.length === 0) {
    return (
      <EmptyState
        icon={<CalendarCheck size={32} />}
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
      {/* Child selector or single-child pill */}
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
        <div className="flex items-center gap-3 rounded-[22px] border border-slate-200/70 bg-white p-3.5 shadow-sm">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F1F2F5] text-[#2E3D58]">
            <GraduationCap size={19} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[#1F242D]">{students[0].name}</p>
            <p className="text-xs text-[#5A6475]">
              Grade {students[0].grade} · {students[0].board}
            </p>
          </div>
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#3F6B4E]" />
        </div>
      )}

      {/* Dual Top Summary Pills (Behance Energy Saving style) */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[24px] bg-[#2E3D58] p-4 text-white shadow-sm">
          <p className="text-[11px] font-medium text-white/75">Attendance Rate</p>
          <p className="tabular-nums mt-1.5 text-3xl font-light tracking-tight">
            {summary.total > 0 ? `${summary.rate}%` : '—'}
          </p>
          <p className="mt-1 truncate text-[11px] text-white/75">{rangeLabel}</p>
        </div>
        <div className="rounded-[24px] border border-sand-200 bg-sand-100 p-4 text-sand-800 shadow-sm">
          <p className="text-[11px] font-medium text-sand-800/80">Days Present</p>
          <p className="tabular-nums mt-1.5 text-3xl font-light tracking-tight text-[#1F242D]">
            {summary.present}<span className="text-lg font-normal text-sand-800">/{summary.total}</span>
          </p>
          <p className="mt-1 text-[11px] font-medium text-sand-800">
            {summary.late} late · {summary.absent} absent
          </p>
        </div>
      </div>

      {/* Date range filter card */}
      <section className="space-y-3 rounded-[24px] border border-slate-200/70 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
            Filter Date Range
          </h2>
          {preset === 'custom' && (
            <button
              type="button"
              onClick={() => applyPreset('all')}
              className="min-h-[44px] px-2 text-xs font-semibold text-[#2E3D58]"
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
              className={`min-h-[44px] rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                preset === p.id
                  ? 'bg-[#2E3D58] text-white'
                  : 'bg-[#F1F2F5] text-[#475060] active:bg-slate-200'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Custom From / To date pickers */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="att-from" className="mb-1 block text-xs font-medium text-[#5A6475]">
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
            <label htmlFor="att-to" className="mb-1 block text-xs font-medium text-[#5A6475]">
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
          <p className="rounded-2xl bg-[#FCECEB] px-3 py-2 text-xs font-semibold text-[#962D28]">
            Start date must be on or before end date.
          </p>
        )}
      </section>

      {/* Overall Attendance Breakdown + Capsule Bar Chart */}
      <section className="space-y-4 rounded-[24px] border border-slate-200/70 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
            Distribution
          </h3>
          <span className="text-xs font-medium text-[#5A6475]">
            {summary.total} {summary.total === 1 ? 'record' : 'records'}
          </span>
        </div>

        {/* Capsule bar strip (up to last 10 sessions in range) */}
        {chartBars.length > 0 && (
          <div className="flex items-end justify-between gap-2 rounded-2xl bg-[#F7F8FA] px-3 py-3">
            {chartBars.map((bar) => {
              const heightCls =
                bar.status === 'present'
                  ? 'h-12 bg-[#2E3D58]'
                  : bar.status === 'late'
                    ? 'h-8 bg-[#D6B489]'
                    : 'h-4 bg-[#C85A53]';
              const dayNum = bar.date.slice(8, 10);
              return (
                <div key={bar.id} className="flex flex-1 flex-col items-center gap-1.5">
                  <div className="flex h-12 w-full max-w-[18px] items-end justify-center rounded-full bg-slate-200/60 p-0.5">
                    <div className={`w-full rounded-full transition-all ${heightCls}`} />
                  </div>
                  <span className="tabular-nums text-[10px] font-semibold text-[#5A6475]">
                    {dayNum}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Segmented horizontal bar */}
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#F1F2F5]">
          {summary.total > 0 && (
            <>
              {presentPct > 0 && (
                <div className="bg-[#3F6B4E] transition-all" style={{ width: `${presentPct}%` }} />
              )}
              {latePct > 0 && (
                <div className="bg-[#D6B489] transition-all" style={{ width: `${latePct}%` }} />
              )}
              {absentPct > 0 && (
                <div className="bg-[#C85A53] transition-all" style={{ width: `${absentPct}%` }} />
              )}
            </>
          )}
        </div>

        {/* 4-stat breakdown */}
        <div className="grid grid-cols-4 gap-2 text-center">
          <div className="rounded-2xl bg-[#F7F8FA] px-2 py-2.5">
            <p className="tabular-nums text-lg font-semibold text-[#1F242D]">{summary.total}</p>
            <p className="text-[11px] font-medium text-[#5A6475]">Total</p>
          </div>
          <div className="rounded-2xl bg-[#E7F3EC] px-2 py-2.5">
            <p className="tabular-nums text-lg font-semibold text-[#235337]">{summary.present}</p>
            <p className="text-[11px] font-medium text-[#235337]">Present</p>
          </div>
          <div className="rounded-2xl bg-[#F9EFE0] px-2 py-2.5">
            <p className="tabular-nums text-lg font-semibold text-[#784E14]">{summary.late}</p>
            <p className="text-[11px] font-medium text-[#784E14]">Late</p>
          </div>
          <div className="rounded-2xl bg-[#FCECEB] px-2 py-2.5">
            <p className="tabular-nums text-lg font-semibold text-[#962D28]">{summary.absent}</p>
            <p className="text-[11px] font-medium text-[#962D28]">Absent</p>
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
              className={`min-h-[44px] rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                statusFilter === f.id
                  ? 'bg-[#2E3D58] text-white'
                  : 'border border-slate-200/80 bg-white text-[#475060] active:bg-slate-50'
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
          icon={<CalendarCheck size={30} />}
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
                className="mt-1 min-h-[44px] rounded-full bg-[#2E3D58] px-5 py-2.5 text-sm font-semibold text-white active:bg-[#243046]"
              >
                Show All Dates
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-2.5">
          {visibleRecords.map((a) => {
            const child = students.find((s) => s.id === a.studentId);
            let dateLabel = a.date;
            try {
              dateLabel = format(parseISO(a.date), 'EEE, dd MMM yyyy');
            } catch {
              // fallback
            }
            return (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 rounded-[20px] border border-slate-200/70 bg-white p-4 shadow-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#1F242D]">{dateLabel}</p>
                  {students.length > 1 && child && (
                    <p className="text-xs font-medium text-[#5A6475]">{child.name}</p>
                  )}
                  {a.note && <p className="mt-0.5 text-xs text-[#5A6475]">{a.note}</p>}
                </div>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold capitalize ${statusColor(a.status)}`}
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
