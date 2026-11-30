import { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import { useAuth } from '../hooks/useAuth';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { statusColor } from '../utils/helpers';
import { MessageSquare, Plus, CheckCircle, Reply } from 'lucide-react';
import type { FeedbackType } from '../types';

const TYPES: FeedbackType[] = ['concern', 'feedback', 'appreciation'];

export default function ParentPortal() {
  const { students, feedback, addFeedback, respondFeedback, resolveFeedback } = useStore();
  const { user, isAdmin } = useAuth();
  const [showAdd, setShowAdd] = useState(false);
  const [replyId, setReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'open' | 'resolved'>('all');

  /* new feedback form */
  const [studentId, setStudentId] = useState('');
  const [parentName, setParentName] = useState(user?.displayName ?? '');
  const [type, setType] = useState<FeedbackType>('feedback');
  const [message, setMessage] = useState('');

  /* auto-fill parent name & single linked child */
  useEffect(() => {
    if (!isAdmin && user?.displayName) setParentName(user.displayName);
  }, [isAdmin, user]);

  useEffect(() => {
    if (students.length === 1 && !studentId) {
      setStudentId(students[0].id);
    }
  }, [students, studentId]);

  const list = feedback
    .filter((f) => filterStatus === 'all' || f.status === filterStatus)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const resolvedParentName = (isAdmin ? parentName : user?.displayName || parentName || 'Parent').trim();

  const handleAdd = () => {
    const targetStudentId = studentId || (students.length === 1 ? students[0].id : '');
    if (!targetStudentId || !resolvedParentName || !message.trim()) return;
    addFeedback({
      studentId: targetStudentId,
      parentName: resolvedParentName,
      type,
      message: message.trim(),
    });
    setShowAdd(false);
    if (students.length !== 1) setStudentId('');
    setType('feedback');
    setMessage('');
  };

  const handleReply = (id: string) => {
    if (!replyText.trim()) return;
    respondFeedback(id, replyText.trim());
    setReplyId(null);
    setReplyText('');
  };

  const inputCls =
    'min-h-[44px] w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-900 placeholder:text-stone-500 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100';

  return (
    <div className="space-y-4">
      {/* filter tabs */}
      <div className="flex gap-2">
        {(['all', 'open', 'resolved'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilterStatus(s)}
            className={`min-h-[44px] rounded-xl px-4 py-2 text-xs font-semibold capitalize transition-colors ${
              filterStatus === s
                ? 'bg-brand-600 text-white'
                : 'bg-stone-200/70 text-stone-700 active:bg-stone-200'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* list */}
      {list.length === 0 ? (
        <EmptyState
          icon={<MessageSquare size={48} />}
          title="No feedback yet"
          description={isAdmin ? 'Parents can share concerns and feedback here' : 'Share concerns or feedback with your tutor'}
          action={
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="mt-2 min-h-[44px] rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white active:bg-brand-700"
            >
              Add Feedback
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {list.map((f) => {
            const student = students.find((s) => s.id === f.studentId);
            return (
              <div key={f.id} className="space-y-2.5 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${statusColor(f.type)}`}>{f.type}</span>
                      <span className={`rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${statusColor(f.status)}`}>{f.status}</span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-stone-900">{f.parentName}</p>
                    <p className="text-xs text-stone-600">
                      {student ? `${student.name} (Grade ${student.grade})` : 'Unknown'} · {new Date(f.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-stone-800">{f.message}</p>
                {f.response && (
                  <div className="rounded-xl bg-brand-50 p-3">
                    <p className="text-xs font-semibold text-brand-800">Tutor Response</p>
                    <p className="mt-0.5 text-sm text-brand-900">{f.response}</p>
                  </div>
                )}
                {/* reply inline – admin only */}
                {isAdmin && replyId === f.id && (
                  <div className="flex gap-2">
                    <input
                      className={inputCls + ' flex-1'}
                      placeholder="Type your reply…"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleReply(f.id)}
                    />
                    <button
                      type="button"
                      onClick={() => handleReply(f.id)}
                      className="min-h-[44px] shrink-0 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white active:bg-brand-700"
                    >
                      Send
                    </button>
                  </div>
                )}
                {isAdmin && (
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => { setReplyId(f.id); setReplyText(f.response); }}
                      className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-stone-100 px-4 py-2 text-xs font-semibold text-stone-700 active:bg-stone-200"
                    >
                      <Reply size={14} /> Reply
                    </button>
                    {f.status === 'open' && (
                      <button
                        type="button"
                        onClick={() => resolveFeedback(f.id)}
                        className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-100 px-4 py-2 text-xs font-semibold text-emerald-800 active:bg-emerald-200"
                      >
                        <CheckCircle size={14} /> Resolve
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* FAB */}
      <button
        type="button"
        onClick={() => setShowAdd(true)}
        aria-label="Add feedback"
        className="fixed bottom-20 right-4 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg shadow-brand-600/30 active:bg-brand-700"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        <Plus size={26} />
      </button>

      {/* add modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="New Feedback">
        <div className="space-y-4">
          <select className={inputCls} value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            <option value="">Select student…</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name} (Grade {s.grade})</option>)}
          </select>
          {isAdmin && (
            <input className={inputCls} placeholder="Parent name" value={parentName} onChange={(e) => setParentName(e.target.value)} />
          )}
          <div className="grid grid-cols-3 gap-2">
            {TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`min-h-[44px] rounded-xl py-2 text-xs font-semibold capitalize transition-colors ${
                  type === t ? statusColor(t) + ' ring-1 ring-inset ring-current/25' : 'bg-stone-100 text-stone-700'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <textarea className={inputCls + ' resize-none'} rows={4} placeholder="Write your concern or feedback…" value={message} onChange={(e) => setMessage(e.target.value)} />
          <button
            type="button"
            onClick={handleAdd}
            disabled={!(studentId || students.length === 1) || !resolvedParentName || !message.trim()}
            className="min-h-[48px] w-full rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white disabled:opacity-40 active:bg-brand-700"
          >
            Submit
          </button>
        </div>
      </Modal>
    </div>
  );
}
