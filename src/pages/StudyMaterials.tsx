import { useState, useRef } from 'react';
import { useStore } from '../store/useStore';
import { useAuth } from '../hooks/useAuth';
import { isFirebaseConfigured } from '../config/firebase';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { BOARDS, GRADES, COMMON_SUBJECTS, formatFileSize } from '../utils/helpers';
import { BookOpen, Upload, Trash2, Download, FileText, Plus } from 'lucide-react';
import type { Board } from '../types';

const MAX_FILE_SIZE = isFirebaseConfigured ? 10 * 1024 * 1024 : 2 * 1024 * 1024;
const MAX_LABEL = isFirebaseConfigured ? '10 MB' : '2 MB';

export default function StudyMaterials() {
  const { students, materials, uploadMaterial, deleteMaterial } = useStore();
  const { isAdmin, isStudent } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  /* filters */
  const [fBoard, setFBoard] = useState<Board | ''>('');
  const [fGrade, setFGrade] = useState<number | ''>('');
  const [fSubject, setFSubject] = useState('');

  /* form */
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [board, setBoard] = useState<Board>('CBSE');
  const [grade, setGrade] = useState(5);
  const [subject, setSubject] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');

  const studentProfile = isStudent ? students[0] : undefined;

  /* Enforce grade/board isolation for students on client as well */
  const scoped = studentProfile
    ? materials.filter((m) => m.grade === studentProfile.grade && m.board === studentProfile.board)
    : materials;

  const availableSubjects = Array.from(new Set(scoped.map((m) => m.subject))).sort();

  const filtered = scoped
    .filter(
      (m) =>
        (!fBoard || m.board === fBoard) &&
        (!fGrade || m.grade === fGrade) &&
        (!fSubject || m.subject === fSubject),
    )
    .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > MAX_FILE_SIZE) {
      setFileError(`File must be under ${MAX_LABEL}`);
      setFile(null);
      return;
    }
    setFileError('');
    setFile(f);
  };

  const handleUpload = async () => {
    if (!file || !title.trim() || !subject) return;
    setUploading(true);
    try {
      await uploadMaterial(
        {
          title: title.trim(),
          description: description.trim(),
          board,
          grade,
          subject,
          fileName: file.name,
          fileType: file.type,
          fileSize: file.size,
        },
        file,
      );
      resetForm();
    } catch (err: any) {
      setFileError(err?.message ?? 'Upload failed. Try again.');
    } finally {
      setUploading(false);
    }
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

  const inputCls =
    'min-h-[44px] w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-900 placeholder:text-stone-500 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100';

  return (
    <div className="space-y-4">
      {/* student scope badge */}
      {studentProfile && (
        <div className="rounded-2xl border border-brand-200 bg-brand-50 px-4 py-3 text-xs font-semibold text-brand-800">
          Showing materials for Grade {studentProfile.grade} · {studentProfile.board}
        </div>
      )}

      {/* filters */}
      <div className="flex flex-col gap-2 sm:flex-row">
        {isAdmin && (
          <div className="flex flex-1 gap-2">
            <select className={inputCls + ' flex-1'} value={fBoard} onChange={(e) => setFBoard(e.target.value as Board | '')}>
              <option value="">All Boards</option>
              {BOARDS.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
            <select className={inputCls + ' flex-1'} value={fGrade} onChange={(e) => setFGrade(e.target.value ? Number(e.target.value) : '')}>
              <option value="">All Grades</option>
              {GRADES.map((g) => <option key={g} value={g}>Grade {g}</option>)}
            </select>
          </div>
        )}
        {availableSubjects.length > 1 && (
          <select className={inputCls + ' sm:w-48'} value={fSubject} onChange={(e) => setFSubject(e.target.value)}>
            <option value="">All Subjects</option>
            {availableSubjects.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        )}
      </div>

      {/* list */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<BookOpen size={48} />}
          title="No materials"
          description={isAdmin ? 'Upload notes and study materials for students' : 'No study materials uploaded for your grade yet'}
          action={isAdmin ? (
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="mt-2 min-h-[44px] rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white active:bg-brand-700"
            >
              Upload Material
            </button>
          ) : undefined}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((m) => (
            <div key={m.id} className="relative rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
              {confirmId === m.id && (
                <div className="absolute inset-0 z-10 flex items-center justify-center gap-3 rounded-2xl bg-white/95 backdrop-blur-sm">
                  <span className="text-sm font-semibold text-stone-700">Delete material?</span>
                  <button
                    type="button"
                    onClick={() => { deleteMaterial(m.id); setConfirmId(null); }}
                    className="min-h-[44px] rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white"
                  >
                    Yes
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmId(null)}
                    className="min-h-[44px] rounded-lg bg-stone-200 px-4 py-2 text-sm font-semibold text-stone-800"
                  >
                    No
                  </button>
                </div>
              )}
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700"><FileText size={22} /></div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-stone-900">{m.title}</p>
                  <p className="text-xs font-medium text-stone-600">{m.board} · Grade {m.grade} · {m.subject}</p>
                  <p className="truncate text-xs text-stone-600">{m.fileName} · {formatFileSize(m.fileSize)}</p>
                  {m.description && <p className="mt-1 text-xs text-stone-600">{m.description}</p>}
                </div>
                <div className="flex shrink-0 gap-1">
                  <a
                    href={m.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={m.fileName}
                    aria-label={`Download ${m.title}`}
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-stone-600 active:bg-brand-50 active:text-brand-700"
                  >
                    <Download size={18} />
                  </a>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => setConfirmId(m.id)}
                      aria-label={`Delete ${m.title}`}
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-stone-600 active:bg-rose-50 active:text-rose-600"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* FAB – admin only */}
      {isAdmin && (
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          aria-label="Upload material"
          className="fixed bottom-20 right-4 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg shadow-brand-600/30 active:bg-brand-700"
          style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        >
          <Plus size={26} />
        </button>
      )}

      {/* upload modal */}
      <Modal open={showAdd} onClose={resetForm} title="Upload Material">
        <div className="space-y-4">
          <input className={inputCls} placeholder="Title *" value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea className={inputCls + ' resize-none'} rows={2} placeholder="Description (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <select className={inputCls} value={board} onChange={(e) => setBoard(e.target.value as Board)}>{BOARDS.map((b) => <option key={b} value={b}>{b}</option>)}</select>
            <select className={inputCls} value={grade} onChange={(e) => setGrade(Number(e.target.value))}>{GRADES.map((g) => <option key={g} value={g}>Grade {g}</option>)}</select>
          </div>
          <select className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="">Select subject…</option>
            {COMMON_SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <input ref={fileRef} type="file" className="hidden" onChange={handleFile} />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-300 px-3 py-4 text-sm font-medium text-stone-600 active:border-brand-500 active:text-brand-700"
          >
            <Upload size={18} /> <span className="truncate">{file ? file.name : `Choose file (max ${MAX_LABEL})`}</span>
          </button>
          {fileError && <p className="text-xs font-semibold text-rose-700">{fileError}</p>}
          <button
            type="button"
            onClick={handleUpload}
            disabled={!file || !title.trim() || !subject || uploading}
            className="min-h-[48px] w-full rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white disabled:opacity-40 active:bg-brand-700"
          >
            {uploading ? 'Uploading…' : 'Upload'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
