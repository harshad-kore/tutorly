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
    'min-h-[44px] w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100';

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

      {sorted.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={48} />}
          title="No test records"
          description={isAdmin ? 'Add test scores to track student performance' : 'No tests recorded yet'}
          action={isAdmin ? (
            <button
              type="button"
              onClick={() => nav('/tests/new')}
              className="mt-2 min-h-[44px] rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white active:bg-brand-700"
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
            return (
              <div key={m.id} className="relative rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
                {confirmId === m.id && (
                  <div className="absolute inset-0 z-10 flex items-center justify-center gap-3 rounded-2xl bg-white/95 backdrop-blur-sm">
                    <span className="text-sm font-semibold text-stone-700">Delete marksheet?</span>
                    <button
                      type="button"
                      onClick={() => { deleteMarksheet(m.id); setConfirmId(null); }}
                      className="min-h-[44px] rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white"
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmId(null)}
                      className="min-h-[44px] rounded-lg bg-stone-200 px-4 py-2 text-sm font-semibold text-stone-800"
                    >
                      No
                    </button>
                  </div>
                )}
                <div className="flex items-start gap-3">
                  <div className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl text-xs font-bold ${p >= 70 ? 'bg-emerald-100 text-emerald-800' : p >= 40 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>
                    <span className="text-lg leading-none">{g}</span>
                    <span className="text-[11px] font-semibold opacity-90">{p}%</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-stone-900">{m.testName}</p>
                    <p className="text-xs font-medium text-stone-600">{student?.name ?? 'Unknown'} · {m.subject}</p>
                    <p className="mt-1 text-xs text-stone-600">{m.obtainedMarks}/{m.totalMarks} marks · {m.date}</p>
                    {m.remarks && <p className="mt-1 text-xs italic text-stone-600">{m.remarks}</p>}
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setConfirmId(m.id)}
                      aria-label={`Delete ${m.testName}`}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-stone-600 active:bg-rose-50 active:text-rose-600"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-stone-100">
                  <div className={`h-full rounded-full transition-all ${p >= 70 ? 'bg-emerald-500' : p >= 40 ? 'bg-amber-500' : 'bg-rose-500'}`} style={{ width: `${p}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FAB – admin only */}
      {isAdmin && (
        <button
          type="button"
          onClick={() => nav('/tests/new')}
          aria-label="Add test score"
          className="fixed bottom-20 right-4 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg shadow-brand-600/30 active:bg-brand-700"
          style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        >
          <Plus size={26} />
        </button>
      )}
    </div>
  );
}
