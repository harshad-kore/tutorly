import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { BOARDS, GRADES, COMMON_SUBJECTS } from '../utils/helpers';
import { ChevronLeft, Save } from 'lucide-react';
import type { Board } from '../types';

const empty = {
  name: '',
  grade: 5,
  board: 'CBSE' as Board,
  subjects: [] as string[],
  parentName: '',
  parentPhone: '',
  parentEmail: '',
  address: '',
  notes: '',
};

export default function StudentForm() {
  const { id } = useParams<{ id: string }>();
  const isEdit = !!id && id !== 'new';
  const nav = useNavigate();
  const { students, addStudent, updateStudent } = useStore();

  const [form, setForm] = useState(empty);
  const [subjectInput, setSubjectInput] = useState('');

  useEffect(() => {
    if (isEdit) {
      const s = students.find((st) => st.id === id);
      if (s) {
        setForm({
          name: s.name,
          grade: s.grade,
          board: s.board,
          subjects: [...s.subjects],
          parentName: s.parentName,
          parentPhone: s.parentPhone,
          parentEmail: s.parentEmail,
          address: s.address,
          notes: s.notes,
        });
      }
    }
  }, [id, isEdit, students]);

  const set = (key: string, val: unknown) => setForm((f) => ({ ...f, [key]: val }));

  const toggleSubject = (sub: string) => {
    setForm((f) => ({
      ...f,
      subjects: f.subjects.includes(sub)
        ? f.subjects.filter((s) => s !== sub)
        : [...f.subjects, sub],
    }));
  };

  const addCustomSubject = () => {
    const s = subjectInput.trim();
    if (s && !form.subjects.includes(s)) {
      setForm((f) => ({ ...f, subjects: [...f.subjects, s] }));
      setSubjectInput('');
    }
  };

  const handleSave = () => {
    if (!form.name.trim() || !form.parentName.trim() || !form.parentPhone.trim()) return;
    if (isEdit) {
      updateStudent(id, form);
    } else {
      addStudent(form);
    }
    nav('/students');
  };

  const inputCls =
    'w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm placeholder:text-stone-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100';

  return (
    <div className="space-y-5">
      {/* back */}
      <button
        onClick={() => nav('/students')}
        className="flex items-center gap-1 text-sm font-medium text-brand-600 active:text-brand-700"
      >
        <ChevronLeft size={18} /> Back
      </button>

      {/* name */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-500">
          Student Name *
        </label>
        <input
          className={inputCls}
          placeholder="e.g. Aarav Sharma"
          value={form.name}
          onChange={(e) => set('name', e.target.value)}
        />
      </div>

      {/* grade & board */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-500">
            Grade *
          </label>
          <select
            className={inputCls}
            value={form.grade}
            onChange={(e) => set('grade', Number(e.target.value))}
          >
            {GRADES.map((g) => (
              <option key={g} value={g}>Grade {g}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-500">
            Board *
          </label>
          <select
            className={inputCls}
            value={form.board}
            onChange={(e) => set('board', e.target.value)}
          >
            {BOARDS.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>
      </div>

      {/* subjects */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-500">
          Subjects
        </label>
        <div className="flex flex-wrap gap-2">
          {COMMON_SUBJECTS.map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => toggleSubject(sub)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                form.subjects.includes(sub)
                  ? 'bg-brand-600 text-white'
                  : 'bg-stone-100 text-stone-600 active:bg-stone-200'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <input
            className={inputCls + ' flex-1'}
            placeholder="Add custom subject…"
            value={subjectInput}
            onChange={(e) => setSubjectInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addCustomSubject()}
          />
          <button
            type="button"
            onClick={addCustomSubject}
            className="shrink-0 rounded-xl bg-stone-200 px-4 py-3 text-sm font-semibold text-stone-700 active:bg-stone-300"
          >
            Add
          </button>
        </div>
      </div>

      {/* parent info */}
      <div className="space-y-3 rounded-2xl border border-stone-200 bg-stone-50 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
          Parent / Guardian
        </p>
        <input
          className={inputCls}
          placeholder="Parent name *"
          value={form.parentName}
          onChange={(e) => set('parentName', e.target.value)}
        />
        <input
          className={inputCls}
          placeholder="Phone number *"
          type="tel"
          value={form.parentPhone}
          onChange={(e) => set('parentPhone', e.target.value)}
        />
        <input
          className={inputCls}
          placeholder="Email (optional)"
          type="email"
          value={form.parentEmail}
          onChange={(e) => set('parentEmail', e.target.value)}
        />
      </div>

      {/* address */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-500">
          Address
        </label>
        <textarea
          className={inputCls + ' resize-none'}
          rows={2}
          placeholder="Student address"
          value={form.address}
          onChange={(e) => set('address', e.target.value)}
        />
      </div>

      {/* notes */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-500">
          Notes
        </label>
        <textarea
          className={inputCls + ' resize-none'}
          rows={2}
          placeholder="Any additional notes…"
          value={form.notes}
          onChange={(e) => set('notes', e.target.value)}
        />
      </div>

      {/* save */}
      <button
        onClick={handleSave}
        disabled={!form.name.trim() || !form.parentName.trim() || !form.parentPhone.trim()}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3.5 text-sm font-semibold text-white shadow-sm disabled:opacity-40 active:bg-brand-700"
      >
        <Save size={18} />
        {isEdit ? 'Update Student' : 'Save Student'}
      </button>
    </div>
  );
}
