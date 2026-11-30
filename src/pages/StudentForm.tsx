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
  const [error, setError] = useState('');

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
    if (!form.name.trim() || !form.parentName.trim() || !form.parentPhone.trim()) {
      setError('Please enter student name, parent name, and parent phone number.');
      return;
    }
    setError('');
    if (isEdit) {
      updateStudent(id, { ...form, name: form.name.trim(), parentName: form.parentName.trim(), parentPhone: form.parentPhone.trim() });
    } else {
      addStudent({ ...form, name: form.name.trim(), parentName: form.parentName.trim(), parentPhone: form.parentPhone.trim() });
    }
    nav('/students');
  };

  const inputCls =
    'min-h-[44px] w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-900 placeholder:text-stone-500 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100';

  return (
    <div className="space-y-5">
      {/* back */}
      <button
        type="button"
        onClick={() => nav('/students')}
        className="inline-flex min-h-[44px] items-center gap-1 pr-3 text-sm font-semibold text-brand-700 active:text-brand-800"
      >
        <ChevronLeft size={18} /> Back
      </button>

      {/* name */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">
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
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">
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
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">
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
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">
          Subjects
        </label>
        <div className="flex flex-wrap gap-2">
          {COMMON_SUBJECTS.map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => toggleSubject(sub)}
              className={`min-h-[44px] rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                form.subjects.includes(sub)
                  ? 'bg-brand-600 text-white'
                  : 'bg-stone-100 text-stone-700 active:bg-stone-200'
              }`}
            >
              {sub}
            </button>
          ))}
        </div>
        <div className="mt-2.5 flex gap-2">
          <input
            className={inputCls + ' flex-1'}
            placeholder="Add custom subject…"
            value={subjectInput}
            onChange={(e) => setSubjectInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomSubject())}
          />
          <button
            type="button"
            onClick={addCustomSubject}
            className="min-h-[44px] shrink-0 rounded-xl bg-stone-200 px-4 py-3 text-sm font-semibold text-stone-800 active:bg-stone-300"
          >
            Add
          </button>
        </div>
      </div>

      {/* parent info */}
      <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">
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
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">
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
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">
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

      {error && (
        <p className="rounded-xl bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {error}
        </p>
      )}

      {/* save */}
      <button
        type="button"
        onClick={handleSave}
        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3.5 text-sm font-semibold text-white shadow-sm active:bg-brand-700"
      >
        <Save size={18} />
        {isEdit ? 'Update Student' : 'Save Student'}
      </button>
    </div>
  );
}
