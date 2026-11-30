import { useState } from 'react';
import { useStore } from '../store/useStore';
import { createUserAccount } from '../api/auth';
import { deleteDocument } from '../api/firestore';
import { UserPlus, Trash2, Shield, GraduationCap, User } from 'lucide-react';
import Modal from '../components/Modal';
import type { Role } from '../types';

export default function ManageUsers() {
  const { students, appUsers, loadData } = useStore();
  const [showAdd, setShowAdd] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  /* form */
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'student' | 'parent'>('student');
  const [linkedIds, setLinkedIds] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const toggleLink = (id: string) =>
    setLinkedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const resetForm = () => {
    setShowAdd(false);
    setEmail('');
    setPassword('');
    setName('');
    setRole('student');
    setLinkedIds([]);
    setError('');
  };

  const handleCreate = async () => {
    if (!email.trim() || !password || !name.trim()) {
      setError('All fields are required');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (linkedIds.length === 0) {
      setError('Link at least one student');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await createUserAccount(email.trim(), password, name.trim(), role, linkedIds);
      await loadData();
      resetForm();
    } catch (e: any) {
      setError(e.message ?? 'Failed to create account');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (uid: string) => {
    await deleteDocument('users', uid);
    await loadData();
    setConfirmId(null);
  };

  const roleIcon = (r: Role) => {
    switch (r) {
      case 'admin':   return <Shield size={13} />;
      case 'student': return <GraduationCap size={13} />;
      case 'parent':  return <User size={13} />;
    }
  };

  const roleBadge = (r: Role) => {
    const cls = r === 'admin'
      ? 'bg-brand-100 text-brand-700'
      : r === 'student'
        ? 'bg-sky-100 text-sky-700'
        : 'bg-amber-100 text-amber-800';
    return (
      <span className={`flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${cls}`}>
        {roleIcon(r)} {r}
      </span>
    );
  };

  const inputCls =
    'min-h-[44px] w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-900 placeholder:text-stone-500 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100';

  return (
    <div className="space-y-4">
      <p className="text-sm text-stone-600">
        Create login accounts for students and parents and link them to student profiles.
      </p>

      {/* user list */}
      <div className="space-y-2.5">
        {appUsers.map((u) => {
          const linkedNames = u.linkedStudentIds
            ?.map((id) => students.find((s) => s.id === id)?.name)
            .filter(Boolean)
            .join(', ');

          return (
            <div key={u.uid} className="relative flex items-start gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
              {confirmId === u.uid && (
                <div className="absolute inset-0 z-10 flex items-center justify-center gap-3 rounded-2xl bg-white/95 backdrop-blur-sm">
                  <span className="text-sm font-semibold text-stone-700">Remove access?</span>
                  <button type="button" onClick={() => handleDelete(u.uid)} className="min-h-[44px] rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white">Yes</button>
                  <button type="button" onClick={() => setConfirmId(null)} className="min-h-[44px] rounded-lg bg-stone-200 px-4 py-2 text-sm font-semibold text-stone-800">No</button>
                </div>
              )}
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stone-100 text-sm font-bold text-stone-700">
                {u.displayName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-sm font-semibold text-stone-900">{u.displayName}</p>
                  {roleBadge(u.role)}
                </div>
                <p className="mt-0.5 truncate text-xs text-stone-600">{u.email}</p>
                {linkedNames && (
                  <p className="mt-1 text-xs font-medium text-brand-700">Linked: {linkedNames}</p>
                )}
              </div>
              {u.role !== 'admin' && (
                <button
                  type="button"
                  onClick={() => setConfirmId(u.uid)}
                  aria-label={`Remove ${u.displayName}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-stone-600 active:bg-rose-50 active:text-rose-600"
                >
                  <Trash2 size={18} />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* FAB */}
      <button
        type="button"
        onClick={() => setShowAdd(true)}
        aria-label="Create user account"
        className="fixed bottom-20 right-4 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg shadow-brand-600/30 active:bg-brand-700"
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        <UserPlus size={24} />
      </button>

      {/* create modal */}
      <Modal open={showAdd} onClose={resetForm} title="Create Account">
        <div className="space-y-4">
          <input className={inputCls} placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />
          <input className={inputCls} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className={inputCls} type="text" placeholder="Temporary password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} />

          {/* role */}
          <div className="flex gap-2">
            {(['student', 'parent'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => { setRole(r); setLinkedIds([]); }}
                className={`min-h-[44px] flex-1 rounded-xl py-2.5 text-sm font-semibold capitalize transition-colors ${
                  role === r ? 'bg-brand-600 text-white' : 'bg-stone-100 text-stone-700 active:bg-stone-200'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {/* link students */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">
              Link to Student{role === 'parent' ? '(s)' : ''}
            </label>
            {students.length === 0 ? (
              <p className="text-xs text-stone-600">Add students first before creating accounts.</p>
            ) : (
              <div className="max-h-44 space-y-1.5 overflow-y-auto">
                {students.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      if (role === 'student') setLinkedIds([s.id]);
                      else toggleLink(s.id);
                    }}
                    className={`flex min-h-[44px] w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                      linkedIds.includes(s.id)
                        ? 'bg-brand-100 font-semibold text-brand-800'
                        : 'bg-stone-50 text-stone-700 active:bg-stone-100'
                    }`}
                  >
                    <span className="flex-1 truncate">{s.name}</span>
                    <span className="shrink-0 text-xs text-stone-600">Grade {s.grade} · {s.board}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>
          )}

          <button
            type="button"
            onClick={handleCreate}
            disabled={busy || !email.trim() || !password || !name.trim()}
            className="min-h-[48px] w-full rounded-xl bg-brand-600 py-3 text-sm font-semibold text-white disabled:opacity-40 active:bg-brand-700"
          >
            {busy ? 'Creating…' : 'Create Account'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
