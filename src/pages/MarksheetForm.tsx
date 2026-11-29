import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { today } from '../api/storage';
import { COMMON_SUBJECTS, gradeFromPct, pct } from '../utils/helpers';
import { ChevronLeft, Save } from 'lucide-react';

export default function MarksheetForm() {
  const nav = useNavigate();
  const { students, addMarksheet } = useStore();

  const [studentId, setStudentId] = useState('');
  const [testName, setTestName] = useState('');
  const [subject, setSubject] = useState('');
  const [date, setDate] = useState(today());
  const [total, setTotal] = useState('100');
  const [obtained, setObtained] = useState('');
  const [remarks, setRemarks] = useState('');

  const canSave = studentId && testName.trim() && subject && obtained && Number(obtained) <= Number(total);

  const handleSave = () => {
    if (!canSave) return;
    const t = Number(total);
    const o = Number(obtained);
    addMarksheet({
      studentId,
      testName: testName.trim(),
      subject,
      date,
      totalMarks: t,
      obtainedMarks: o,
      grade: gradeFromPct(pct(o, t)),
      remarks: remarks.trim(),
    });
    nav('/tests');
  };

  const inputCls =
    'w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm placeholder:text-stone-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100';

  return (
    <div className="space-y-5">
      <button
        onClick={() => nav('/tests')}
        className="flex items-center gap-1 text-sm font-medium text-brand-600 active:text-brand-700"
      >
        <ChevronLeft size={18} /> Back
      </button>

      {/* student */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-500">Student *</label>
        <select className={inputCls} value={studentId} onChange={(e) => setStudentId(e.target.value)}>
          <option value="">Select student…</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>{s.name} — Grade {s.grade}</option>
          ))}
        </select>
      </div>

      {/* test name */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-500">Test Name *</label>
        <input className={inputCls} placeholder="e.g. Mid-Term Exam" value={testName} onChange={(e) => setTestName(e.target.value)} />
      </div>

      {/* subject */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-500">Subject *</label>
        <select className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)}>
          <option value="">Select subject…</option>
          {COMMON_SUBJECTS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* date */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-500">Date</label>
        <input className={inputCls} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      {/* marks */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-500">Total Marks</label>
          <input className={inputCls} type="number" min="1" value={total} onChange={(e) => setTotal(e.target.value)} />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-500">Obtained *</label>
          <input className={inputCls} type="number" min="0" max={total} placeholder="0" value={obtained} onChange={(e) => setObtained(e.target.value)} />
        </div>
      </div>

      {/* preview */}
      {obtained && (
        <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 text-center">
          <span className="text-3xl font-bold text-brand-600">
            {pct(Number(obtained), Number(total))}%
          </span>
          <span className="ml-2 text-lg font-semibold text-stone-500">
            {gradeFromPct(pct(Number(obtained), Number(total)))}
          </span>
        </div>
      )}

      {/* remarks */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-500">Remarks</label>
        <textarea className={inputCls + ' resize-none'} rows={2} placeholder="Optional remarks…" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
      </div>

      {/* save */}
      <button
        onClick={handleSave}
        disabled={!canSave}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3.5 text-sm font-semibold text-white shadow-sm disabled:opacity-40 active:bg-brand-700"
      >
        <Save size={18} /> Save Score
      </button>
    </div>
  );
}
