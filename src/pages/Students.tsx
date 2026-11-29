import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import EmptyState from '../components/EmptyState';
import { Plus, Search, Users, Trash2, Pencil, Phone, GraduationCap } from 'lucide-react';

export default function Students() {
  const { students, deleteStudent } = useStore();
  const nav = useNavigate();
  const [query, setQuery] = useState('');
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const filtered = students.filter(
    (s) =>
      s.name.toLowerCase().includes(query.toLowerCase()) ||
      s.board.toLowerCase().includes(query.toLowerCase()) ||
      s.subjects.some((sub) => sub.toLowerCase().includes(query.toLowerCase())),
  );

  return (
    <div className="space-y-4">
      {/* search */}
      <div className="relative">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
        <input
          type="text"
          placeholder="Search students…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-xl border border-stone-200 bg-white py-3 pl-10 pr-4 text-sm placeholder:text-stone-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
        />
      </div>

      {/* list */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users size={48} />}
          title={students.length === 0 ? 'No students yet' : 'No results'}
          description={
            students.length === 0
              ? 'Add your first student to get started'
              : 'Try a different search term'
          }
          action={
            students.length === 0 ? (
              <button
                onClick={() => nav('/students/new')}
                className="mt-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white active:bg-brand-700"
              >
                Add Student
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => (
            <div
              key={s.id}
              className="relative rounded-2xl bg-white p-4 shadow-sm border border-stone-100"
            >
              {/* delete confirm overlay */}
              {confirmId === s.id && (
                <div className="absolute inset-0 z-10 flex items-center justify-center gap-3 rounded-2xl bg-white/95 backdrop-blur-sm">
                  <span className="text-sm font-medium text-stone-600">Delete?</span>
                  <button
                    onClick={() => { deleteStudent(s.id); setConfirmId(null); }}
                    className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white active:bg-rose-700"
                  >
                    Yes
                  </button>
                  <button
                    onClick={() => setConfirmId(null)}
                    className="rounded-lg bg-stone-200 px-4 py-2 text-sm font-semibold text-stone-700 active:bg-stone-300"
                  >
                    No
                  </button>
                </div>
              )}

              <div className="flex items-start gap-3">
                {/* avatar */}
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-600 font-bold text-base">
                  {s.name.charAt(0).toUpperCase()}
                </div>

                {/* info */}
                <div className="flex-1 min-w-0">
                  <p className="truncate text-base font-semibold text-stone-900">{s.name}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
                    <span className="flex items-center gap-1">
                      <GraduationCap size={13} /> Grade {s.grade} · {s.board}
                    </span>
                    <span className="flex items-center gap-1">
                      <Phone size={13} /> {s.parentPhone}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {s.subjects.map((sub) => (
                      <span
                        key={sub}
                        className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600"
                      >
                        {sub}
                      </span>
                    ))}
                  </div>
                </div>

                {/* actions */}
                <div className="flex shrink-0 gap-1">
                  <button
                    onClick={() => nav(`/students/${s.id}`)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 active:bg-stone-100"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => setConfirmId(s.id)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 active:bg-rose-50 active:text-rose-500"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* FAB */}
      <button
        onClick={() => nav('/students/new')}
        className="fixed bottom-20 right-4 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg shadow-brand-600/30 active:bg-brand-700"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        <Plus size={26} />
      </button>
    </div>
  );
}
