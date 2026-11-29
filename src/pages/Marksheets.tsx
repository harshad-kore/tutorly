import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import EmptyState from '../components/EmptyState';
import { pct, gradeFromPct } from '../utils/helpers';
import { ClipboardList, Plus, Trash2 } from 'lucide-react';

export default function Marksheets() {
  const { students, marksheets, deleteMarksheet } = useStore();
  const nav = useNavigate();
  const [filterStudent, setFilterStudent] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const list = filterStudent
    ? marksheets.filter((m) => m.studentId === filterStudent)
    : marksheets;

  const sorted = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const inputCls =
    'w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100';

  return (
    <div className="space-y-4">
      {/* filter */}
      <select
        className={inputCls}
        value={filterStudent}
        onChange={(e) => setFilterStudent(e.target.value)}
      >
        <option value="">All Students</option>
        {students.map((s) => (
          <option key={s.id} value={s.id}>{s.name}</option>
        ))}
      </select>

      {sorted.length === 0 ? (
        <EmptyState
          icon={<ClipboardList size={48} />}
          title="No test records"
          description="Add test scores to track student performance"
          action={
            <button
              onClick={() => nav('/tests/new')}
              className="mt-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white active:bg-brand-700"
            >
              Add Test Score
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {sorted.map((m) => {
            const student = students.find((s) => s.id === m.studentId);
            const p = pct(m.obtainedMarks, m.totalMarks);
            const g = m.grade || gradeFromPct(p);
            return (
              <div key={m.id} className="relative rounded-2xl bg-white p-4 shadow-sm border border-stone-100">
                {confirmId === m.id && (
                  <div className="absolute inset-0 z-10 flex items-center justify-center gap-3 rounded-2xl bg-white/95 backdrop-blur-sm">
                    <span className="text-sm font-medium text-stone-600">Delete?</span>
                    <button
                      onClick={() => { deleteMarksheet(m.id); setConfirmId(null); }}
                      className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white"
                    >
                      Yes
                    </button>
                    <button onClick={() => setConfirmId(null)} className="rounded-lg bg-stone-200 px-4 py-2 text-sm font-semibold text-stone-700">
                      No
                    </button>
                  </div>
                )}

                <div className="flex items-start gap-3">
                  {/* score badge */}
                  <div
                    className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl text-xs font-bold ${
                      p >= 70
                        ? 'bg-emerald-100 text-emerald-700'
                        : p >= 40
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-rose-100 text-rose-700'
                    }`}
                  >
                    <span className="text-lg leading-none">{g}</span>
                    <span className="text-[10px] font-medium opacity-70">{p}%</span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-semibold text-stone-900">{m.testName}</p>
                    <p className="text-xs text-stone-500">
                      {student?.name ?? 'Unknown'} · {m.subject}
                    </p>
                    <p className="mt-1 text-xs text-stone-400">
                      {m.obtainedMarks}/{m.totalMarks} marks · {m.date}
                    </p>
                    {m.remarks && (
                      <p className="mt-1 text-xs italic text-stone-400">{m.remarks}</p>
                    )}
                  </div>

                  <button
                    onClick={() => setConfirmId(m.id)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-stone-400 active:bg-rose-50 active:text-rose-500"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                {/* progress bar */}
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-stone-100">
                  <div
                    className={`h-full rounded-full transition-all ${
                      p >= 70 ? 'bg-emerald-500' : p >= 40 ? 'bg-amber-500' : 'bg-rose-500'
                    }`}
                    style={{ width: `${p}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FAB */}
      <button
        onClick={() => nav('/tests/new')}
        className="fixed bottom-20 right-4 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg shadow-brand-600/30 active:bg-brand-700"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        <Plus size={26} />
      </button>
    </div>
  );
}
