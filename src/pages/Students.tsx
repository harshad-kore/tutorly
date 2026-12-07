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
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A6475]" />
        <input
          type="text"
          placeholder="Search students by name, board, or subject…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="min-h-[48px] w-full rounded-2xl border border-slate-200/80 bg-white py-3 pl-11 pr-4 text-sm text-[#1F242D] shadow-sm placeholder:text-[#5A6475] focus:border-[#2E3D58] focus:outline-none focus:ring-2 focus:ring-brand-100"
        />
      </div>

      {/* Behance Warm Sand Quick-Add Bar */}
      <button
        type="button"
        onClick={() => nav('/students/new')}
        aria-label="Add student"
        className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl border border-sand-200 bg-sand-100 px-4 py-2.5 text-sm font-semibold text-sand-800 transition-colors active:bg-sand-200/70"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sand-400 text-[#1F242D]">
          <Plus size={18} />
        </span>
        <span>Add New Student</span>
      </button>

      {/* list */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users size={32} />}
          title={students.length === 0 ? 'No students yet' : 'No results'}
          description={
            students.length === 0
              ? 'Add your first student to get started'
              : 'Try a different search term'
          }
          action={
            students.length === 0 ? (
              <button
                type="button"
                onClick={() => nav('/students/new')}
                className="mt-2 min-h-[44px] rounded-full bg-[#2E3D58] px-6 py-3 text-sm font-semibold text-white active:bg-[#243046]"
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
              className="relative rounded-[22px] border border-slate-200/70 bg-white p-4 shadow-sm"
            >
              {/* delete confirm overlay */}
              {confirmId === s.id && (
                <div className="absolute inset-0 z-10 flex items-center justify-center gap-3 rounded-[22px] bg-white/95 backdrop-blur-sm">
                  <span className="text-sm font-semibold text-[#1F242D]">Delete student?</span>
                  <button
                    type="button"
                    onClick={() => { deleteStudent(s.id); setConfirmId(null); }}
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
                {/* avatar */}
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F1F2F5] text-base font-bold text-[#2E3D58]">
                  {s.name.charAt(0).toUpperCase()}
                </div>

                {/* info */}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-semibold text-[#1F242D]">{s.name}</p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#5A6475]">
                    <span className="flex items-center gap-1">
                      <GraduationCap size={13} /> Grade {s.grade} · {s.board}
                    </span>
                    <span className="flex items-center gap-1">
                      <Phone size={13} /> {s.parentPhone}
                    </span>
                  </div>
                  {s.subjects.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {s.subjects.map((sub) => (
                        <span
                          key={sub}
                          className="rounded-full bg-[#F1F2F5] px-2.5 py-0.5 text-[11px] font-medium text-[#2E3D58]"
                        >
                          {sub}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* actions (44x44 tap targets) */}
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => nav(`/students/${s.id}`)}
                    aria-label={`Edit ${s.name}`}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F7F8FA] text-[#2E3D58] active:bg-slate-200"
                  >
                    <Pencil size={17} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmId(s.id)}
                    aria-label={`Delete ${s.name}`}
                    className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F7F8FA] text-[#5A6475] active:bg-[#FCECEB] active:text-[#962D28]"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
