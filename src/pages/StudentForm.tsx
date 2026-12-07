import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { BOARDS, GRADES, COMMON_SUBJECTS } from '../utils/helpers';
import { Save } from 'lucide-react';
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
    'min-h-[46px] w-full rounded-2xl border border-slate-200/90 bg-white px-4 py-3 text-sm text-[#1F242D] placeholder:text-[#5A6475] focus:border-[#2E3D58] focus:outline-none focus:ring-2 focus:ring-brand-100';

  return (
    <div className="space-y-5">
      {/* name */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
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
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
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
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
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
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
          Subjects
        </label>
        <div className="flex flex-wrap gap-2">
          {COMMON_SUBJECTS.map((sub) => (
            <button
              key={sub}
              type="button"
              onClick={() => toggleSubject(sub)}
              className={`min-h-[44px] rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                form.subjects.includes(sub)
                  ? 'bg-[#2E3D58] text-white'
                  : 'border border-slate-200/80 bg-white text-[#475060] active:bg-slate-50'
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
            className="min-h-[46px] shrink-0 rounded-2xl border border-sand-200 bg-sand-100 px-5 py-3 text-sm font-semibold text-sand-800 active:bg-sand-200"
          >
            Add
          </button>
        </div>
      </div>

      {/* parent info */}
      <div className="space-y-3 rounded-[24px] border border-slate-200/70 bg-white p-4 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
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
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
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
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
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
        <p className="rounded-2xl bg-[#FCECEB] px-4 py-3 text-xs font-semibold text-[#962D28]">
          {error}
        </p>
      )}

      {/* save */}
      <button
        type="button"
        onClick={handleSave}
        className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#2E3D58] py-3.5 text-sm font-semibold text-white shadow-sm active:bg-[#243046]"
      >
        <Save size={18} />
        {isEdit ? 'Update Student' : 'Save Student'}
      </button>
    </div>
  );
}
