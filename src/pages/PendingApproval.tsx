import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useStore } from '../store/useStore';
import { signOutUser } from '../api/auth';
import { Clock, XCircle, CheckCircle2, RefreshCw, LogOut } from 'lucide-react';

export default function PendingApproval() {
  const { user, authLoading, isApproved } = useAuth();
  const refreshProfile = useStore((s) => s.refreshProfile);
  const nav = useNavigate();
  const [checking, setChecking] = useState(false);

  if (authLoading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-[#F7F8FA]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (isApproved) return <Navigate to="/" replace />;

  const isRejected = user.approvalStatus === 'rejected';

  const handleCheck = async () => {
    setChecking(true);
    try {
      await refreshProfile();
    } finally {
      setChecking(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    nav('/login');
  };

  return (
    <div
      className="flex min-h-[100dvh] items-center justify-center bg-[#F7F8FA] px-5 py-8"
      style={{
        paddingTop: 'calc(2rem + env(safe-area-inset-top))',
        paddingBottom: 'calc(2rem + env(safe-area-inset-bottom))',
      }}
    >
      <div className="w-full max-w-sm space-y-5 rounded-[28px] border border-slate-200/70 bg-white p-6 text-center shadow-sm">
        <div
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-[20px] ${
            isRejected ? 'bg-[#FCECEB] text-[#962D28]' : 'bg-sand-100 text-sand-800'
          }`}
        >
          {isRejected ? <XCircle size={32} /> : <Clock size={32} />}
        </div>

        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#1F242D]">
            {isRejected ? 'Registration Not Approved' : 'Pending Admin Approval'}
          </h1>
          <p className="mt-1.5 text-sm text-[#5A6475]">
            {isRejected
              ? 'Your registration request was declined by the tutor. Please contact your tutor for assistance.'
              : 'Your email is verified and your account is waiting for the tutor/admin to approve and link your profile.'}
          </p>
        </div>

        <div className="space-y-2.5 rounded-2xl border border-slate-200/70 bg-[#F7F8FA] p-4 text-left text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#5A6475]">Name</span>
            <span className="font-semibold text-[#1F242D]">{user.displayName}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#5A6475]">Email</span>
            <span className="inline-flex items-center gap-1 font-medium text-[#1F242D]">
              {user.email}
              {user.emailVerified && <CheckCircle2 size={14} className="text-[#3F6B4E]" />}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#5A6475]">Requested Role</span>
            <span className="rounded-full bg-brand-100 px-2.5 py-0.5 font-semibold capitalize text-brand-700">
              {user.role}
            </span>
          </div>
        </div>

        <div className="space-y-2.5">
          {!isRejected && (
            <button
              type="button"
              onClick={handleCheck}
              disabled={checking}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#2E3D58] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50 active:bg-[#243046]"
            >
              <RefreshCw size={17} className={checking ? 'animate-spin' : ''} />
              {checking ? 'Checking…' : 'Check Approval Status'}
            </button>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#F1F2F5] px-4 py-3 text-sm font-semibold text-[#2E3D58] active:bg-slate-200"
          >
            <LogOut size={17} /> Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
