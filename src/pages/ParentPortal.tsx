import { useState } from 'react';
import { useStore } from '../store/useStore';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { statusColor } from '../utils/helpers';
import { MessageSquare, Plus, CheckCircle, Reply } from 'lucide-react';
import type { FeedbackType } from '../types';

const TYPES: FeedbackType[] = ['concern', 'feedback', 'appreciation'];

export default function ParentPortal() {
  const { students, feedback, addFeedback, respondFeedback, resolveFeedback } = useStore();
  const [showAdd, setShowAdd] = useState(false);
  const [replyId, setReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'open' | 'resolved'>('all');

  /* new feedback form */
  const [studentId, setStudentId] = useState('');
  const [parentName, setParentName] = useState('');
  const [type, setType] = useState<FeedbackType>('feedback');
  const [message, setMessage] = useState('');

  const list = feedback
    .filter((f) => filterStatus === 'all' || f.status === filterStatus)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const handleAdd = () => {
    if (!studentId || !parentName.trim() || !message.trim()) return;
    addFeedback({ studentId, parentName: parentName.trim(), type, message: message.trim() });
    setShowAdd(false);
    setStudentId('');
    setParentName('');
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
    'w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm placeholder:text-stone-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100';

  return (
    <div className="space-y-4">
      {/* filter tabs */}
      <div className="flex gap-2">
        {(['all', 'open', 'resolved'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
              filterStatus === s
                ? 'bg-brand-600 text-white'
                : 'bg-stone-100 text-stone-600 active:bg-stone-200'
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
          description="Parents can share concerns and feedback here"
          action={
            <button
              onClick={() => setShowAdd(true)}
              className="mt-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white active:bg-brand-700"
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
              <div key={f.id} className="rounded-2xl bg-white p-4 shadow-sm border border-stone-100 space-y-2">
                <div className="flex items-start gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize ${statusColor(f.type)}`}>
                        {f.type}
                      </span>
                      <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize ${statusColor(f.status)}`}>
                        {f.status}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-stone-900">{f.parentName}</p>
                    <p className="text-xs text-stone-400">
                      {student?.name ?? 'Unknown'} · {new Date(f.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-stone-700">{f.message}</p>

                {f.response && (
                  <div className="rounded-xl bg-brand-50 p-3">
                    <p className="text-xs font-semibold text-brand-700">Tutor Response</p>
                    <p className="mt-0.5 text-sm text-brand-800">{f.response}</p>
                  </div>
                )}

                {/* reply inline */}
                {replyId === f.id && (
                  <div className="flex gap-2">
                    <input
                      className={inputCls + ' flex-1'}
                      placeholder="Type your reply…"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleReply(f.id)}
                    />
                    <button
                      onClick={() => handleReply(f.id)}
                      className="shrink-0 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white active:bg-brand-700"
                    >
                      Send
                    </button>
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => { setReplyId(f.id); setReplyText(f.response); }}
                    className="flex items-center gap-1 rounded-lg bg-stone-100 px-3 py-1.5 text-xs font-semibold text-stone-600 active:bg-stone-200"
                  >
                    <Reply size={13} /> Reply
                  </button>
                  {f.status === 'open' && (
                    <button
                      onClick={() => resolveFeedback(f.id)}
                      className="flex items-center gap-1 rounded-lg bg-emerald-100 px-3 py-1.5 text-xs font-semibold text-emerald-700 active:bg-emerald-200"
                    >
                      <CheckCircle size={13} /> Resolve
                    </button>
                  )}
                </div>
              </div>
            );
          })}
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

      {/* add modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="New Feedback">
        <div className="space-y-4">
          <select className={inputCls} value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            <option value="">Select student…</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
          <input className={inputCls} placeholder="Parent name" value={parentName} onChange={(e) => setParentName(e.target.value)} />
          <div className="flex gap-2">
            {TYPES.map((t) => (
              <button
                key={t}
                onClick={() => setType(t)}
                className={`flex-1 rounded-lg py-2 text-xs font-semibold capitalize transition-colors ${
                  type === t ? statusColor(t) : 'bg-stone-100 text-stone-500'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <textarea
            className={inputCls + ' resize-none'}
            rows={4}
            placeholder="Write message…"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          <button
            onClick={handleAdd}
            disabled={!studentId || !parentName.trim() || !message.trim()}
            className="w-full rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white disabled:opacity-40 active:bg-brand-700"
          >
            Submit
          </button>
        </div>
      </Modal>
    </div>
  );
}
