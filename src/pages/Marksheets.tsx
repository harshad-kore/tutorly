import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { useAuth } from '../hooks/useAuth';
import EmptyState from '../components/EmptyState';
import { pct, gradeFromPct } from '../utils/helpers';
import { ClipboardList, Plus, Trash2 } from 'lucide-react';

export default function Marksheets() {
  const { students, marksheets, deleteMarksheet } = useStore();
  const { isAdmin } = useAuth();
  const nav = useNavigate();
  const [filterStudent, setFilterStudent] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const subjects = Array.from(new Set(marksheets.map((m) => m.subject))).sort();

  const list = marksheets.filter(
    (m) =>
      (!filterStudent || m.studentId === filterStudent) &&
      (!filterSubject || m.subject === filterSubject),
  );
  const sorted = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const inputCls =
    'min-h-[46px] w-full rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-sm text-[#1F242D] shadow-sm focus:border-[#2E3D58] focus:outline-none focus:ring-2 focus:ring-brand-100';

  return (
    <div className="space-y-4">
      {/* filters */}
      {(students.length > 1 || subjects.length > 1) && (
        <div className="flex flex-col gap-2 sm:flex-row">
          {students.length > 1 && (
            <select className={inputCls + ' flex-1'} value={filterStudent} onChange={(e) => setFilterStudent(e.target.value)}>
              <option value="">All Students</option>
              {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
          {subjects.length > 1 && (
            <select className={inputCls + ' flex-1'} value={filterSubject} onChange={(e) => setFilterSubject(e.target.value)}>
              <option value="">All Subjects</option>
              {subjects.map((sub) => <option key={sub} value={sub}>{sub}</option>)}
            </select>
          )}
        </div>
      )}

      {/* Behance Warm Sand Quick-Add Bar – admin only */}
      {isAdmin && (
        <button
          type="button"
          onClick={() => nav('/tests/new')}
          aria-label="Add test score"
          className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl border border-sand-200 bg-sand-100 px-4 py-2.5 text-sm font-semibold text-sand-800 transition-colors active:bg-sand-200/70"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sand-400 text-[#1F242D]">
            <Plus size={18} />
          </span>
          <span>Add Test Score</span>
        </button>
      )}

      {sorted.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={32} />}
          title="No test records"
          description={isAdmin ? 'Add test scores to track student performance' : 'No tests recorded yet'}
          action={isAdmin ? (
            <button
              type="button"
              onClick={() => nav('/tests/new')}
              className="mt-2 min-h-[44px] rounded-full bg-[#2E3D58] px-6 py-3 text-sm font-semibold text-white active:bg-[#243046]"
            >
              Add Test Score
            </button>
          ) : undefined}
        />
      ) : (
        <div className="space-y-3">
          {sorted.map((m) => {
            const student = students.find((s) => s.id === m.studentId);
            const p = pct(m.obtainedMarks, m.totalMarks);
            const g = m.grade || gradeFromPct(p);
            const badgeCls =
              p >= 70
                ? 'bg-[#E7F3EC] text-[#235337]'
                : p >= 40
                  ? 'bg-[#F9EFE0] text-[#784E14]'
                  : 'bg-[#FCECEB] text-[#962D28]';
            const barCls = p >= 70 ? 'bg-[#3F6B4E]' : p >= 40 ? 'bg-[#D6B489]' : 'bg-[#C85A53]';

            return (
              <div key={m.id} className="relative rounded-[22px] border border-slate-200/70 bg-white p-4 shadow-sm">
                {confirmId === m.id && (
                  <div className="absolute inset-0 z-10 flex items-center justify-center gap-3 rounded-[22px] bg-white/95 backdrop-blur-sm">
                    <span className="text-sm font-semibold text-[#1F242D]">Delete marksheet?</span>
                    <button
                      type="button"
                      onClick={() => { deleteMarksheet(m.id); setConfirmId(null); }}
                      className="min-h-[44px] rounded-full bg-[#C85A53] px-5 py-2 text-sm font-semibold text-white"
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmId(null)}
                      className="min-h-[44px] rounded-full bg-[#F1F2F5] px-5 py-2 text-sm font-semibold text-[#1F242D]"
                    >
                      No
                    </button>
                  </div>
                )}
                <div className="flex items-start gap-3">
                  <div className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl text-xs font-bold ${badgeCls}`}>
                    <span className="text-base leading-none">{g}</span>
                    <span className="tabular-nums mt-0.5 text-[10px] font-semibold opacity-90">{p}%</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#1F242D]">{m.testName}</p>
                    <p className="text-xs font-medium text-[#5A6475]">{student?.name ?? 'Unknown'} · {m.subject}</p>
                    <p className="tabular-nums mt-1 text-xs text-[#5A6475]">{m.obtainedMarks}/{m.totalMarks} marks · {m.date}</p>
                    {m.remarks && <p className="mt-1 text-xs italic text-[#5A6475]">{m.remarks}</p>}
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setConfirmId(m.id)}
                      aria-label={`Delete ${m.testName}`}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F7F8FA] text-[#5A6475] active:bg-[#FCECEB] active:text-[#962D28]"
                    >
                      <Trash2 size={17} />
                    </button>
                  )}
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#F1F2F5]">
                  <div className={`h-full rounded-full transition-all ${barCls}`} style={{ width: `${p}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
