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
      <div className="flex min-h-[100dvh] items-center justify-center bg-stone-50">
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
      className="flex min-h-[100dvh] items-center justify-center bg-stone-50 px-5 py-8"
      style={{
        paddingTop: 'calc(2rem + env(safe-area-inset-top))',
        paddingBottom: 'calc(2rem + env(safe-area-inset-bottom))',
      }}
    >
      <div className="w-full max-w-sm space-y-5 rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-sm">
        <div
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${
            isRejected ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
          }`}
        >
          {isRejected ? <XCircle size={32} /> : <Clock size={32} />}
        </div>

        <div>
          <h1 className="text-xl font-bold text-stone-900">
            {isRejected ? 'Registration Not Approved' : 'Pending Admin Approval'}
          </h1>
          <p className="mt-1.5 text-sm text-stone-600">
            {isRejected
              ? 'Your registration request was declined by the tutor. Please contact your tutor for assistance.'
              : 'Your email is verified and your account is waiting for the tutor/admin to approve and link your profile.'}
          </p>
        </div>

        <div className="space-y-2 rounded-xl border border-stone-200 bg-stone-50 p-4 text-left text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-stone-600">Name</span>
            <span className="font-semibold text-stone-900">{user.displayName}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-stone-600">Email</span>
            <span className="inline-flex items-center gap-1 font-medium text-stone-900">
              {user.email}
              {user.emailVerified && <CheckCircle2 size={14} className="text-emerald-600" />}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-stone-600">Requested Role</span>
            <span className="rounded-md bg-brand-100 px-2 py-0.5 font-semibold capitalize text-brand-700">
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
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50 active:bg-brand-700"
            >
              <RefreshCw size={17} className={checking ? 'animate-spin' : ''} />
              {checking ? 'Checking…' : 'Check Approval Status'}
            </button>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm font-semibold text-stone-700 active:bg-stone-100"
          >
            <LogOut size={17} /> Sign Out
          </button>
        </div>
      </div>
    </div>
  );
}
