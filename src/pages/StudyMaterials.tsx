import { useState, useRef } from 'react';
import { useStore } from '../store/useStore';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { BOARDS, GRADES, COMMON_SUBJECTS, formatFileSize } from '../utils/helpers';
import { BookOpen, Upload, Trash2, Download, FileText, Plus } from 'lucide-react';
import type { Board } from '../types';

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2 MB

export default function StudyMaterials() {
  const { materials, addMaterial, deleteMaterial } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  /* filters */
  const [fBoard, setFBoard] = useState<Board | ''>('');
  const [fGrade, setFGrade] = useState<number | ''>('');

  /* form */
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [board, setBoard] = useState<Board>('CBSE');
  const [grade, setGrade] = useState(5);
  const [subject, setSubject] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');

  const filtered = materials
    .filter((m) => (!fBoard || m.board === fBoard) && (!fGrade || m.grade === fGrade))
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > MAX_FILE_SIZE) {
      setFileError('File must be under 2 MB');
      setFile(null);
      return;
    }
    setFileError('');
    setFile(f);
  };

  const handleUpload = async () => {
    if (!file || !title.trim() || !subject) return;
    const reader = new FileReader();
    reader.onload = () => {
      addMaterial({
        title: title.trim(),
        description: description.trim(),
        board,
        grade,
        subject,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        fileData: reader.result as string,
      });
      resetForm();
    };
    reader.readAsDataURL(file);
  };

  const resetForm = () => {
    setShowAdd(false);
    setTitle('');
    setDescription('');
    setBoard('CBSE');
    setGrade(5);
    setSubject('');
    setFile(null);
    setFileError('');
  };

  const downloadFile = (m: (typeof materials)[0]) => {
    const a = document.createElement('a');
    a.href = m.fileData;
    a.download = m.fileName;
    a.click();
  };

  const inputCls =
    'w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm placeholder:text-stone-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100';

  return (
    <div className="space-y-4">
      {/* filters */}
      <div className="flex gap-2">
        <select
          className={inputCls + ' flex-1'}
          value={fBoard}
          onChange={(e) => setFBoard(e.target.value as Board | '')}
        >
          <option value="">All Boards</option>
          {BOARDS.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
        <select
          className={inputCls + ' flex-1'}
          value={fGrade}
          onChange={(e) => setFGrade(e.target.value ? Number(e.target.value) : '')}
        >
          <option value="">All Grades</option>
          {GRADES.map((g) => <option key={g} value={g}>Grade {g}</option>)}
        </select>
      </div>

      {/* list */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={48} />}
          title="No materials"
          description="Upload notes and study materials for students"
          action={
            <button
              onClick={() => setShowAdd(true)}
              className="mt-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white active:bg-brand-700"
            >
              Upload Material
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => (
            <div key={m.id} className="relative rounded-2xl bg-white p-4 shadow-sm border border-stone-100">
              {confirmId === m.id && (
                <div className="absolute inset-0 z-10 flex items-center justify-center gap-3 rounded-2xl bg-white/95 backdrop-blur-sm">
                  <span className="text-sm font-medium text-stone-600">Delete?</span>
                  <button
                    onClick={() => { deleteMaterial(m.id); setConfirmId(null); }}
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
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <FileText size={22} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="truncate text-sm font-semibold text-stone-900">{m.title}</p>
                  <p className="text-xs text-stone-500">
                    {m.board} · Grade {m.grade} · {m.subject}
                  </p>
                  <p className="text-xs text-stone-400">{m.fileName} · {formatFileSize(m.fileSize)}</p>
                  {m.description && (
                    <p className="mt-1 text-xs text-stone-400">{m.description}</p>
                  )}
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    onClick={() => downloadFile(m)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-stone-400 active:bg-brand-50 active:text-brand-600"
                  >
                    <Download size={16} />
                  </button>
                  <button
                    onClick={() => setConfirmId(m.id)}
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
        onClick={() => setShowAdd(true)}
        className="fixed bottom-20 right-4 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg shadow-brand-600/30 active:bg-brand-700"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        <Plus size={26} />
      </button>

      {/* upload modal */}
      <Modal open={showAdd} onClose={resetForm} title="Upload Material">
        <div className="space-y-4">
          <input className={inputCls} placeholder="Title *" value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea className={inputCls + ' resize-none'} rows={2} placeholder="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <select className={inputCls} value={board} onChange={(e) => setBoard(e.target.value as Board)}>
              {BOARDS.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
            <select className={inputCls} value={grade} onChange={(e) => setGrade(Number(e.target.value))}>
              {GRADES.map((g) => <option key={g} value={g}>Grade {g}</option>)}
            </select>
          </div>
          <select className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="">Select subject…</option>
            {COMMON_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>

          {/* file picker */}
          <input ref={fileRef} type="file" className="hidden" onChange={handleFile} />
          <button
            onClick={() => fileRef.current?.click()}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-300 py-4 text-sm font-medium text-stone-500 active:border-brand-400 active:text-brand-600"
          >
            <Upload size={18} />
            {file ? file.name : 'Choose file (max 2 MB)'}
          </button>
          {fileError && <p className="text-xs font-medium text-rose-500">{fileError}</p>}

          <button
            onClick={handleUpload}
            disabled={!file || !title.trim() || !subject}
            className="w-full rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white disabled:opacity-40 active:bg-brand-700"
          >
            Upload
          </button>
        </div>
      </Modal>
    </div>
  );
}
