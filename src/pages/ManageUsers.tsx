import { useState } from 'react';
import { useStore } from '../store/useStore';
import { createUserAccount } from '../api/auth';
import { deleteDocument } from '../api/firestore';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import { BOARDS, GRADES } from '../utils/helpers';
import type { AppUser, Board, Role } from '../types';
import {
  UserPlus,
  Trash2,
  Shield,
  GraduationCap,
  User,
  CheckCircle2,
  XCircle,
  Link2,
  Clock,
  UsersRound,
} from 'lucide-react';

export default function ManageUsers() {
  const { students, appUsers, loadData, addStudent, approveUser, rejectUser, updateUserLinks } =
    useStore();

  const pendingCount = appUsers.filter((u) => u.approvalStatus === 'pending').length;
  const [filterTab, setFilterTab] = useState<'pending' | 'approved' | 'all'>(
    pendingCount > 0 ? 'pending' : 'all',
  );
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);

  /* ── Approval & Linking Modal state ── */
  const [linkModalUser, setLinkModalUser] = useState<AppUser | null>(null);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [studentMode, setStudentMode] = useState<'create' | 'existing'>('existing');
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentGrade, setNewStudentGrade] = useState(5);
  const [newStudentBoard, setNewStudentBoard] = useState<Board>('CBSE');
  const [newParentName, setNewParentName] = useState('');
  const [newParentPhone, setNewParentPhone] = useState('');
  const [linkError, setLinkError] = useState('');
  const [linkBusy, setLinkBusy] = useState(false);

  /* ── Manual Create User Modal state (Admin shortcut) ── */
  const [showCreate, setShowCreate] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'student' | 'parent'>('student');
  const [linkedIds, setLinkedIds] = useState<string[]>([]);
  const [createError, setCreateError] = useState('');
  const [createBusy, setCreateBusy] = useState(false);

  const visibleUsers = appUsers
    .filter((u) => {
      if (filterTab === 'pending') return u.approvalStatus === 'pending';
      if (filterTab === 'approved') return u.approvalStatus === 'approved';
      return true;
    })
    .sort((a, b) => {
      if (a.approvalStatus === 'pending' && b.approvalStatus !== 'pending') return -1;
      if (b.approvalStatus === 'pending' && a.approvalStatus !== 'pending') return 1;
      return b.createdAt.localeCompare(a.createdAt);
    });

  const openApproveOrLinkModal = (u: AppUser) => {
    setLinkModalUser(u);
    setSelectedStudentIds([...(u.linkedStudentIds ?? [])]);
    setLinkError('');

    if (u.role === 'student') {
      const hasExisting = students.length > 0 && u.linkedStudentIds.length > 0;
      setStudentMode(u.approvalStatus === 'pending' && students.length === 0 ? 'create' : hasExisting ? 'existing' : u.approvalStatus === 'pending' ? 'create' : 'existing');
      setNewStudentName(u.displayName);
      setNewStudentGrade(u.requestedGrade ?? 5);
      setNewStudentBoard(u.requestedBoard ?? 'CBSE');
      setNewParentName('');
      setNewParentPhone('');
    }
  };

  const toggleSelectedStudent = (id: string, multi: boolean) => {
    if (!multi) {
      setSelectedStudentIds([id]);
      return;
    }
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleSaveApprovalOrLinks = async () => {
    if (!linkModalUser) return;
    setLinkBusy(true);
    setLinkError('');

    try {
      let targetIds = [...selectedStudentIds];

      if (linkModalUser.role === 'student' && linkModalUser.approvalStatus === 'pending' && studentMode === 'create') {
        if (!newStudentName.trim()) {
          setLinkError('Student name is required.');
          setLinkBusy(false);
          return;
        }
        const created = addStudent({
          name: newStudentName.trim(),
          grade: newStudentGrade,
          board: newStudentBoard,
          subjects: [],
          parentName: newParentName.trim() || 'Guardian',
          parentPhone: newParentPhone.trim() || 'Not provided',
          parentEmail: '',
          address: '',
          notes: '',
        });
        targetIds = [created.id];
      } else if (targetIds.length === 0) {
        setLinkError(
          linkModalUser.role === 'parent'
            ? 'Select at least one child to link with this parent.'
            : 'Select a student profile to link.',
        );
        setLinkBusy(false);
        return;
      }

      if (linkModalUser.approvalStatus === 'pending') {
        await approveUser(linkModalUser.uid, targetIds);
      } else {
        await updateUserLinks(linkModalUser.uid, targetIds);
      }
      setLinkModalUser(null);
    } catch (e: any) {
      setLinkError(e?.message ?? 'Failed to update user.');
    } finally {
      setLinkBusy(false);
    }
  };

  const handleReject = async (uid: string) => {
    await rejectUser(uid);
  };

  const handleDelete = async (uid: string) => {
    await deleteDocument('users', uid);
    await loadData();
    setConfirmDeleteUid(null);
  };

  const resetCreateForm = () => {
    setShowCreate(false);
    setEmail('');
    setPassword('');
    setName('');
    setRole('student');
    setLinkedIds([]);
    setCreateError('');
  };

  const handleCreateAccount = async () => {
    if (!email.trim() || !password || !name.trim()) {
      setCreateError('All fields are required.');
      return;
    }
    if (password.length < 6) {
      setCreateError('Password must be at least 6 characters.');
      return;
    }
    if (linkedIds.length === 0) {
      setCreateError('Link at least one student.');
      return;
    }
    setCreateBusy(true);
    setCreateError('');
    try {
      await createUserAccount(email.trim(), password, name.trim(), role, linkedIds);
      await loadData();
      resetCreateForm();
    } catch (e: any) {
      setCreateError(e.message ?? 'Failed to create account.');
    } finally {
      setCreateBusy(false);
    }
  };

  const roleIcon = (r: Role) => {
    switch (r) {
      case 'admin':   return <Shield size={12} />;
      case 'student': return <GraduationCap size={12} />;
      case 'parent':  return <User size={12} />;
    }
  };

  const roleBadge = (r: Role) => {
    const cls = r === 'admin'
      ? 'bg-brand-100 text-brand-700'
      : r === 'student'
        ? 'bg-sand-100 text-sand-800'
        : 'bg-[#E7F3EC] text-[#235337]';
    return (
      <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${cls}`}>
        {roleIcon(r)} {r}
      </span>
    );
  };

  const statusBadge = (status: AppUser['approvalStatus']) => {
    if (status === 'pending') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#F9EFE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#784E14]">
          <Clock size={11} /> Pending
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-[#FCECEB] px-2.5 py-0.5 text-[11px] font-semibold text-[#962D28]">
          <XCircle size={11} /> Rejected
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#E7F3EC] px-2.5 py-0.5 text-[11px] font-semibold text-[#235337]">
        <CheckCircle2 size={11} /> Approved
      </span>
    );
  };

  const inputCls =
    'min-h-[46px] w-full rounded-2xl border border-slate-200/90 bg-white px-4 py-3 text-sm text-[#1F242D] placeholder:text-[#5A6475] focus:border-[#2E3D58] focus:outline-none focus:ring-2 focus:ring-brand-100';

  const approvedCount = appUsers.filter((u) => u.approvalStatus === 'approved').length;

  return (
    <div className="space-y-4">
      <p className="text-sm text-[#5A6475]">
        Approve OTP-verified Student &amp; Parent registrations and link parents to their children.
      </p>

      {/* filter tabs with count badges */}
      <div className="flex flex-wrap gap-2">
        {([
          { id: 'pending', label: 'Pending', count: pendingCount },
          { id: 'approved', label: 'Approved', count: approvedCount },
          { id: 'all', label: 'All', count: appUsers.length },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilterTab(t.id)}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              filterTab === t.id
                ? 'bg-[#2E3D58] text-white'
                : 'border border-slate-200/80 bg-white text-[#475060] active:bg-slate-50'
            }`}
          >
            <span>{t.label}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                filterTab === t.id ? 'bg-white/20 text-white' : 'bg-[#F1F2F5] text-[#2E3D58]'
              }`}
            >
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Behance Warm Sand Quick-Add Bar */}
      <button
        type="button"
        onClick={() => setShowCreate(true)}
        aria-label="Create user account"
        className="flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl border border-sand-200 bg-sand-100 px-4 py-2.5 text-sm font-semibold text-sand-800 transition-colors active:bg-sand-200/70"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sand-400 text-[#1F242D]">
          <UserPlus size={16} />
        </span>
        <span>Create Approved Account</span>
      </button>

      {/* user list */}
      {visibleUsers.length === 0 ? (
        <EmptyState
          icon={<UsersRound size={32} />}
          title={filterTab === 'pending' ? 'No pending requests' : 'No users found'}
          description={
            filterTab === 'pending'
              ? 'New student and parent registrations appear here after email OTP verification.'
              : 'Registered accounts appear here.'
          }
        />
      ) : (
        <div className="space-y-3">
          {visibleUsers.map((u) => {
            const linkedNames = u.linkedStudentIds
              ?.map((id) => students.find((s) => s.id === id)?.name)
              .filter(Boolean)
              .join(', ');

            return (
              <div key={u.uid} className="relative space-y-3 rounded-[22px] border border-slate-200/70 bg-white p-4 shadow-sm">
                {confirmDeleteUid === u.uid && (
                  <div className="absolute inset-0 z-10 flex items-center justify-center gap-3 rounded-[22px] bg-white/95 backdrop-blur-sm">
                    <span className="text-sm font-semibold text-[#1F242D]">Remove user?</span>
                    <button type="button" onClick={() => handleDelete(u.uid)} className="min-h-[44px] rounded-full bg-[#C85A53] px-5 py-2 text-sm font-semibold text-white">Yes</button>
                    <button type="button" onClick={() => setConfirmDeleteUid(null)} className="min-h-[44px] rounded-full bg-[#F1F2F5] px-5 py-2 text-sm font-semibold text-[#1F242D]">No</button>
                  </div>
                )}

                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F1F2F5] text-sm font-bold text-[#2E3D58]">
                    {u.displayName.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-semibold text-[#1F242D]">{u.displayName}</p>
                      {roleBadge(u.role)}
                      {statusBadge(u.approvalStatus)}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[#5A6475]">
                      {u.email} {u.emailVerified ? '· Email verified' : ''}
                    </p>

                    {u.role === 'student' && u.requestedGrade && u.approvalStatus === 'pending' && (
                      <p className="mt-1 text-xs font-medium text-[#1F242D]">
                        Requested: Grade {u.requestedGrade} · {u.requestedBoard}
                      </p>
                    )}
                    {u.role === 'parent' && u.requestedChildName && u.approvalStatus === 'pending' && (
                      <p className="mt-1 text-xs font-medium text-[#1F242D]">
                        Child note: {u.requestedChildName}
                      </p>
                    )}
                    {linkedNames && (
                      <p className="mt-1 text-xs font-semibold text-[#2E3D58]">
                        Linked: {linkedNames}
                      </p>
                    )}
                  </div>
                  {u.role !== 'admin' && (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteUid(u.uid)}
                      aria-label={`Remove ${u.displayName}`}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F7F8FA] text-[#5A6475] active:bg-[#FCECEB] active:text-[#962D28]"
                    >
                      <Trash2 size={17} />
                    </button>
                  )}
                </div>

                {/* Action buttons */}
                {u.role !== 'admin' && (
                  <div className="flex flex-wrap gap-2 pt-0.5">
                    {u.approvalStatus === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => openApproveOrLinkModal(u)}
                          className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#2E3D58] px-4 py-2 text-xs font-semibold text-white active:bg-[#243046]"
                        >
                          <CheckCircle2 size={15} />
                          {u.role === 'parent' ? 'Approve & Link Child' : 'Approve & Link'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReject(u.uid)}
                          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-rose-200 bg-[#FCECEB] px-4 py-2 text-xs font-semibold text-[#962D28] active:bg-rose-100"
                        >
                          <XCircle size={15} /> Reject
                        </button>
                      </>
                    )}
                    {u.approvalStatus === 'approved' && (
                      <button
                        type="button"
                        onClick={() => openApproveOrLinkModal(u)}
                        className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#F1F2F5] px-4 py-2 text-xs font-semibold text-[#2E3D58] active:bg-slate-200"
                      >
                        <Link2 size={15} />
                        {u.role === 'parent' ? 'Link / Edit Children' : 'Change Linked Student'}
                      </button>
                    )}
                    {u.approvalStatus === 'rejected' && (
                      <button
                        type="button"
                        onClick={() => openApproveOrLinkModal(u)}
                        className="flex min-h-[44px] items-center gap-1.5 rounded-full bg-brand-100 px-4 py-2 text-xs font-semibold text-brand-700 active:bg-brand-200"
                      >
                        <CheckCircle2 size={15} /> Reconsider &amp; Approve
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── Approve & Link Modal ── */}
      <Modal
        open={!!linkModalUser}
        onClose={() => setLinkModalUser(null)}
        title={
          linkModalUser?.approvalStatus === 'pending'
            ? `Approve ${linkModalUser.role === 'parent' ? 'Parent' : 'Student'}`
            : `Link ${linkModalUser?.role === 'parent' ? 'Children' : 'Student'}`
        }
      >
        {linkModalUser && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200/80 bg-[#F7F8FA] p-3.5 text-xs">
              <p className="font-semibold text-[#1F242D]">{linkModalUser.displayName}</p>
              <p className="text-[#5A6475]">{linkModalUser.email}</p>
              {linkModalUser.requestedChildName && (
                <p className="mt-1 font-medium text-[#2E3D58]">
                  Requested child: {linkModalUser.requestedChildName}
                </p>
              )}
            </div>

            {linkModalUser.role === 'student' && linkModalUser.approvalStatus === 'pending' && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStudentMode('create')}
                  className={`min-h-[44px] rounded-full px-3 text-xs font-semibold ${
                    studentMode === 'create' ? 'bg-[#2E3D58] text-white' : 'bg-[#F1F2F5] text-[#475060]'
                  }`}
                >
                  New Student Profile
                </button>
                <button
                  type="button"
                  onClick={() => setStudentMode('existing')}
                  className={`min-h-[44px] rounded-full px-3 text-xs font-semibold ${
                    studentMode === 'existing' ? 'bg-[#2E3D58] text-white' : 'bg-[#F1F2F5] text-[#475060]'
                  }`}
                >
                  Link Existing ({students.length})
                </button>
              </div>
            )}

            {linkModalUser.role === 'student' && linkModalUser.approvalStatus === 'pending' && studentMode === 'create' ? (
              <div className="space-y-3">
                <input
                  className={inputCls}
                  placeholder="Student name *"
                  value={newStudentName}
                  onChange={(e) => setNewStudentName(e.target.value)}
                />
                <div className="grid grid-cols-2 gap-3">
                  <select className={inputCls} value={newStudentGrade} onChange={(e) => setNewStudentGrade(Number(e.target.value))}>
                    {GRADES.map((g) => <option key={g} value={g}>Grade {g}</option>)}
                  </select>
                  <select className={inputCls} value={newStudentBoard} onChange={(e) => setNewStudentBoard(e.target.value as Board)}>
                    {BOARDS.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
                <input
                  className={inputCls}
                  placeholder="Parent name (optional)"
                  value={newParentName}
                  onChange={(e) => setNewParentName(e.target.value)}
                />
                <input
                  className={inputCls}
                  placeholder="Parent phone (optional)"
                  type="tel"
                  value={newParentPhone}
                  onChange={(e) => setNewParentPhone(e.target.value)}
                />
              </div>
            ) : (
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                  {linkModalUser.role === 'parent' ? 'Select Child(ren) to Link *' : 'Select Student Profile *'}
                </label>
                {students.length === 0 ? (
                  <p className="rounded-2xl bg-[#F9EFE0] p-3 text-xs font-medium text-[#784E14]">
                    No student profiles exist yet. Add a student first under the Students tab.
                  </p>
                ) : (
                  <div className="max-h-52 space-y-1.5 overflow-y-auto">
                    {students.map((s) => {
                      const selected = selectedStudentIds.includes(s.id);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => toggleSelectedStudent(s.id, linkModalUser.role === 'parent')}
                          className={`flex min-h-[48px] w-full items-center gap-2 rounded-2xl px-3.5 py-2 text-left text-sm transition-colors ${
                            selected
                              ? 'bg-[#2E3D58] font-semibold text-white'
                              : 'bg-[#F7F8FA] text-[#1F242D] active:bg-slate-200'
                          }`}
                        >
                          <span className="flex-1 truncate">{s.name}</span>
                          <span className={`shrink-0 text-xs ${selected ? 'text-white/80' : 'text-[#5A6475]'}`}>
                            Grade {s.grade} · {s.board}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {linkError && (
              <p className="rounded-2xl bg-[#FCECEB] px-3 py-2 text-xs font-semibold text-[#962D28]">{linkError}</p>
            )}

            <button
              type="button"
              onClick={handleSaveApprovalOrLinks}
              disabled={linkBusy}
              className="min-h-[48px] w-full rounded-full bg-[#2E3D58] py-3 text-sm font-semibold text-white disabled:opacity-45 active:bg-[#243046]"
            >
              {linkBusy
                ? 'Saving…'
                : linkModalUser.approvalStatus === 'pending'
                  ? 'Approve & Activate'
                  : 'Save Links'}
            </button>
          </div>
        )}
      </Modal>

      {/* ── Admin Direct Account Creation Modal ── */}
      <Modal open={showCreate} onClose={resetCreateForm} title="Create Approved Account">
        <div className="space-y-4">
          <input className={inputCls} placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} />
          <input className={inputCls} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className={inputCls} type="text" placeholder="Temporary password (min 6 chars)" value={password} onChange={(e) => setPassword(e.target.value)} />

          <div className="flex gap-2">
            {(['student', 'parent'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => { setRole(r); setLinkedIds([]); }}
                className={`min-h-[44px] flex-1 rounded-full py-2.5 text-sm font-semibold capitalize transition-colors ${
                  role === r ? 'bg-[#2E3D58] text-white' : 'bg-[#F1F2F5] text-[#475060] active:bg-slate-200'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
              Link to Student{role === 'parent' ? '(s)' : ''}
            </label>
            {students.length === 0 ? (
              <p className="text-xs text-[#5A6475]">Add students first before creating accounts.</p>
            ) : (
              <div className="max-h-44 space-y-1.5 overflow-y-auto">
                {students.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      if (role === 'student') setLinkedIds([s.id]);
                      else setLinkedIds((prev) => (prev.includes(s.id) ? prev.filter((x) => x !== s.id) : [...prev, s.id]));
                    }}
                    className={`flex min-h-[44px] w-full items-center gap-2 rounded-2xl px-3.5 py-2 text-left text-sm transition-colors ${
                      linkedIds.includes(s.id)
                        ? 'bg-[#2E3D58] font-semibold text-white'
                        : 'bg-[#F7F8FA] text-[#1F242D] active:bg-slate-200'
                    }`}
                  >
                    <span className="flex-1 truncate">{s.name}</span>
                    <span className={`shrink-0 text-xs ${linkedIds.includes(s.id) ? 'text-white/80' : 'text-[#5A6475]'}`}>
                      Grade {s.grade} · {s.board}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {createError && (
            <p className="rounded-2xl bg-[#FCECEB] px-3 py-2 text-xs font-semibold text-[#962D28]">{createError}</p>
          )}

          <button
            type="button"
            onClick={handleCreateAccount}
            disabled={createBusy || !email.trim() || !password || !name.trim()}
            className="min-h-[48px] w-full rounded-full bg-[#2E3D58] py-3 text-sm font-semibold text-white disabled:opacity-40 active:bg-[#243046]"
          >
            {createBusy ? 'Creating…' : 'Create Account'}
          </button>
        </div>
      </Modal>
    </div>
  );
}
