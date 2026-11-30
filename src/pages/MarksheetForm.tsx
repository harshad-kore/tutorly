import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { COMMON_SUBJECTS, gradeFromPct, pct, today } from '../utils/helpers';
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
  const [error, setError] = useState('');

  const tNum = Number(total);
  const oNum = Number(obtained);
  const validMarks = obtained !== '' && tNum > 0 && oNum >= 0 && oNum <= tNum;

  const handleSave = () => {
    if (!studentId || !testName.trim() || !subject || obtained === '') {
      setError('Please select a student, test name, subject, and obtained marks.');
      return;
    }
    if (tNum <= 0 || oNum < 0 || oNum > tNum) {
      setError('Obtained marks must be between 0 and total marks.');
      return;
    }
    setError('');
    addMarksheet({
      studentId,
      testName: testName.trim(),
      subject,
      date,
      totalMarks: tNum,
      obtainedMarks: oNum,
      grade: gradeFromPct(pct(oNum, tNum)),
      remarks: remarks.trim(),
    });
    nav('/tests');
  };

  const inputCls =
    'min-h-[44px] w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-900 placeholder:text-stone-500 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100';

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => nav('/tests')}
        className="inline-flex min-h-[44px] items-center gap-1 pr-3 text-sm font-semibold text-brand-700 active:text-brand-800"
      >
        <ChevronLeft size={18} /> Back
      </button>

      {/* student */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">Student *</label>
        <select className={inputCls} value={studentId} onChange={(e) => setStudentId(e.target.value)}>
          <option value="">Select student…</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>{s.name} — Grade {s.grade} ({s.board})</option>
          ))}
        </select>
      </div>

      {/* test name */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">Test Name *</label>
        <input className={inputCls} placeholder="e.g. Mid-Term Exam" value={testName} onChange={(e) => setTestName(e.target.value)} />
      </div>

      {/* subject */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">Subject *</label>
        <select className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)}>
          <option value="">Select subject…</option>
          {COMMON_SUBJECTS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* date */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">Date</label>
        <input className={inputCls} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      {/* marks */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">Total Marks</label>
          <input className={inputCls} type="number" min="1" value={total} onChange={(e) => setTotal(e.target.value)} />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">Obtained *</label>
          <input className={inputCls} type="number" min="0" max={total} placeholder="0" value={obtained} onChange={(e) => setObtained(e.target.value)} />
        </div>
      </div>

      {/* preview */}
      {validMarks && (
        <div className="rounded-2xl border border-stone-200 bg-white p-4 text-center shadow-sm">
          <span className="text-3xl font-bold text-brand-700">
            {pct(oNum, tNum)}%
          </span>
          <span className="ml-2 text-lg font-semibold text-stone-600">
            ({gradeFromPct(pct(oNum, tNum))})
          </span>
        </div>
      )}

      {/* remarks */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">Remarks</label>
        <textarea className={inputCls + ' resize-none'} rows={2} placeholder="Optional remarks…" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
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
        <Save size={18} /> Save Score
      </button>
    </div>
  );
}
