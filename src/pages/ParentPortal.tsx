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

  const counts = {
    all: feedback.length,
    open: feedback.filter((f) => f.status === 'open').length,
    resolved: feedback.filter((f) => f.status === 'resolved').length,
  };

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
    'min-h-[46px] w-full rounded-2xl border border-slate-200/90 bg-white px-4 py-3 text-sm text-[#1F242D] placeholder:text-[#5A6475] focus:border-[#2E3D58] focus:outline-none focus:ring-2 focus:ring-brand-100';

  return (
    <div className="space-y-4">
      {/* Behance Filter Pills with Count Badges */}
      <div className="flex flex-wrap gap-2">
        {(['all', 'open', 'resolved'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setFilterStatus(s)}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold capitalize transition-colors ${
              filterStatus === s
                ? 'bg-[#2E3D58] text-white'
                : 'border border-slate-200/80 bg-white text-[#475060] active:bg-slate-50'
            }`}
          >
            <span>{s}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                filterStatus === s ? 'bg-white/20 text-white' : 'bg-[#F1F2F5] text-[#2E3D58]'
              }`}
            >
              {counts[s]}
            </span>
          </button>
        ))}
      </div>

      {/* Warm Sand Quick-Add Bar */}
      <button
        type="button"
        onClick={() => setShowAdd(true)}
        aria-label="Add feedback"
        className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl border border-sand-200 bg-sand-100 px-4 py-2.5 text-sm font-semibold text-sand-800 transition-colors active:bg-sand-200/70"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sand-400 text-[#1F242D]">
          <Plus size={18} />
        </span>
        <span>Add Feedback or Concern</span>
      </button>

      {/* list */}
      {list.length === 0 ? (
        <EmptyState
          icon={<MessageSquare size={32} />}
          title="No feedback yet"
          description={isAdmin ? 'Parents can share concerns and feedback here' : 'Share concerns or feedback with your tutor'}
          action={
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="mt-2 min-h-[44px] rounded-full bg-[#2E3D58] px-6 py-3 text-sm font-semibold text-white active:bg-[#243046]"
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
              <div key={f.id} className="space-y-3 rounded-[22px] border border-slate-200/70 bg-white p-4 shadow-sm">
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusColor(f.type)}`}>{f.type}</span>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${statusColor(f.status)}`}>{f.status}</span>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-[#1F242D]">{f.parentName}</p>
                    <p className="text-xs text-[#5A6475]">
                      {student ? `${student.name} (Grade ${student.grade})` : 'Unknown'} · {new Date(f.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-[#1F242D]">{f.message}</p>
                {f.response && (
                  <div className="rounded-2xl bg-[#F3F5F9] p-3.5">
                    <p className="text-xs font-semibold text-[#2E3D58]">Tutor Response</p>
                    <p className="mt-0.5 text-sm text-[#1F242D]">{f.response}</p>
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
                      className="min-h-[46px] shrink-0 rounded-2xl bg-[#2E3D58] px-4 py-2 text-sm font-semibold text-white active:bg-[#243046]"
                    >
                      Send
                    </button>
                  </div>
                )}
                {isAdmin && (
                  <div className="flex gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => { setReplyId(f.id); setReplyText(f.response); }}
                      className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#F1F2F5] px-4 py-2 text-xs font-semibold text-[#2E3D58] active:bg-slate-200"
                    >
                      <Reply size={14} /> Reply
                    </button>
                    {f.status === 'open' && (
                      <button
                        type="button"
                        onClick={() => resolveFeedback(f.id)}
                        className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#E7F3EC] px-4 py-2 text-xs font-semibold text-[#235337] active:bg-emerald-100"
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
                className={`min-h-[44px] rounded-full py-2 text-xs font-semibold capitalize transition-colors ${
                  type === t ? statusColor(t) + ' ring-1 ring-inset ring-current/25' : 'bg-[#F1F2F5] text-[#475060]'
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
            className="min-h-[48px] w-full rounded-full bg-[#2E3D58] py-3 text-sm font-semibold text-white disabled:opacity-40 active:bg-[#243046]"
          >
            Submit
          </button>
        </div>
      </Modal>
    </div>
  );
}
