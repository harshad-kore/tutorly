import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { COMMON_SUBJECTS, gradeFromPct, pct, today } from '../utils/helpers';
import { Save } from 'lucide-react';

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
    'min-h-[46px] w-full rounded-2xl border border-slate-200/90 bg-white px-4 py-3 text-sm text-[#1F242D] placeholder:text-[#5A6475] focus:border-[#2E3D58] focus:outline-none focus:ring-2 focus:ring-brand-100';

  return (
    <div className="space-y-5">
      {/* student */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A6475]">Student *</label>
        <select className={inputCls} value={studentId} onChange={(e) => setStudentId(e.target.value)}>
          <option value="">Select student…</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>{s.name} — Grade {s.grade} ({s.board})</option>
          ))}
        </select>
      </div>

      {/* test name */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A6475]">Test Name *</label>
        <input className={inputCls} placeholder="e.g. Mid-Term Exam" value={testName} onChange={(e) => setTestName(e.target.value)} />
      </div>

      {/* subject */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A6475]">Subject *</label>
        <select className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)}>
          <option value="">Select subject…</option>
          {COMMON_SUBJECTS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {/* date */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A6475]">Date</label>
        <input className={inputCls} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      {/* marks */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A6475]">Total Marks</label>
          <input className={inputCls} type="number" min="1" value={total} onChange={(e) => setTotal(e.target.value)} />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A6475]">Obtained *</label>
          <input className={inputCls} type="number" min="0" max={total} placeholder="0" value={obtained} onChange={(e) => setObtained(e.target.value)} />
        </div>
      </div>

      {/* preview */}
      {validMarks && (
        <div className="rounded-[24px] bg-[#2E3D58] p-5 text-center text-white shadow-sm">
          <span className="tabular-nums text-4xl font-light tracking-tight">
            {pct(oNum, tNum)}%
          </span>
          <span className="ml-2.5 rounded-full bg-sand-400 px-3 py-1 text-sm font-bold text-[#1F242D]">
            {gradeFromPct(pct(oNum, tNum))}
          </span>
        </div>
      )}

      {/* remarks */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A6475]">Remarks</label>
        <textarea className={inputCls + ' resize-none'} rows={2} placeholder="Optional remarks…" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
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
        <Save size={18} /> Save Score
      </button>
    </div>
  );
}
