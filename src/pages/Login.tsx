import { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { signIn, registerPendingUser } from '../api/auth';
import { sendEmailOtp, verifyEmailOtp } from '../api/otp';
import { isFirebaseConfigured } from '../config/firebase';
import { useAuth } from '../hooks/useAuth';
import { useStore } from '../store/useStore';
import { BOARDS, GRADES } from '../utils/helpers';
import type { Board } from '../types';
import {
  GraduationCap,
  LogIn,
  UserPlus,
  Eye,
  EyeOff,
  MailCheck,
  ArrowLeft,
  User,
  RefreshCw,
} from 'lucide-react';

export default function Login() {
  const nav = useNavigate();
  const { user, authLoading, isApproved } = useAuth();

  const [tab, setTab] = useState<'login' | 'register'>('login');

  /* login state */
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd] = useState(false);

  /* registration state (Student & Parent only) */
  const [regStep, setRegStep] = useState<'details' | 'otp'>('details');
  const [regRole, setRegRole] = useState<'student' | 'parent'>('student');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [regGrade, setRegGrade] = useState(5);
  const [regBoard, setRegBoard] = useState<Board>('CBSE');
  const [regChildName, setRegChildName] = useState('');

  /* OTP state */
  const [otpCode, setOtpCode] = useState('');
  const [previewOtp, setPreviewOtp] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  if (!authLoading && user) {
    return <Navigate to={isApproved ? '/' : '/pending'} replace />;
  }

  const switchTab = (next: 'login' | 'register') => {
    setTab(next);
    setError('');
    setRegStep('details');
    setOtpCode('');
    setPreviewOtp(null);
  };

  const handleLogin = async () => {
    if (!loginEmail.trim() || !loginPassword) {
      setError('Please enter your email address and password.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const profile = await signIn(loginEmail.trim(), loginPassword);
      useStore.getState().setUser(profile);
      useStore.getState().setAuthLoading(false);
      if (profile.approvalStatus === 'approved') {
        useStore.getState().loadData();
        nav('/');
      } else {
        nav('/pending');
      }
    } catch (e: any) {
      setError(friendlyError(e.code ?? e.message));
    } finally {
      setBusy(false);
    }
  };

  const handleSendOtp = async () => {
    if (!regName.trim() || !regEmail.trim() || !regPassword) {
      setError('Please enter your full name, email ID, and password.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (regPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await sendEmailOtp(regEmail.trim(), regName.trim());
      setPreviewOtp(res.previewCode ?? null);
      setOtpCode('');
      setCooldown(30);
      setRegStep('otp');
    } catch (e: any) {
      setError(friendlyError(e.code ?? e.message));
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyAndRegister = async () => {
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setError('Enter the 6-digit OTP code sent to your email.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await verifyEmailOtp(regEmail.trim(), otpCode.trim());
      const profile = await registerPendingUser({
        email: regEmail.trim(),
        password: regPassword,
        displayName: regName.trim(),
        role: regRole,
        ...(regRole === 'student'
          ? { requestedGrade: regGrade, requestedBoard: regBoard }
          : { requestedChildName: regChildName.trim() }),
      });
      useStore.getState().setUser(profile);
      useStore.getState().setAuthLoading(false);
      nav('/pending');
    } catch (e: any) {
      setError(friendlyError(e.code ?? e.message));
    } finally {
      setBusy(false);
    }
  };

  const inputCls =
    'min-h-[44px] w-full rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-900 placeholder:text-stone-500 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100';

  return (
    <div
      className="flex min-h-[100dvh] items-center justify-center bg-stone-50 px-5 py-8"
      style={{
        paddingTop: 'calc(2rem + env(safe-area-inset-top))',
        paddingBottom: 'calc(2rem + env(safe-area-inset-bottom))',
      }}
    >
      <div className="w-full max-w-sm space-y-5">
        {/* brand */}
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-md shadow-brand-600/20">
            <GraduationCap size={32} />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-stone-900">Tutorly</h1>
          <p className="mt-1 text-sm text-stone-600">
            {tab === 'login'
              ? 'Sign in to your account'
              : regStep === 'details'
                ? 'Student & Parent registration'
                : 'Verify your email address'}
          </p>
        </div>

        {/* mode switcher */}
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-stone-200 bg-stone-100 p-1.5">
          <button
            type="button"
            onClick={() => switchTab('login')}
            className={`min-h-[44px] rounded-xl text-sm font-semibold transition-colors ${
              tab === 'login' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchTab('register')}
            className={`min-h-[44px] rounded-xl text-sm font-semibold transition-colors ${
              tab === 'register' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600'
            }`}
          >
            Register
          </button>
        </div>

        {/* ── SIGN IN ── */}
        {tab === 'login' && (
          <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <input
              className={inputCls}
              type="email"
              placeholder="Email address"
              autoComplete="email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
            />
            <div className="relative">
              <input
                className={inputCls + ' pr-12'}
                type={showLoginPwd ? 'text' : 'password'}
                placeholder="Password"
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
              />
              <button
                type="button"
                onClick={() => setShowLoginPwd(!showLoginPwd)}
                aria-label={showLoginPwd ? 'Hide password' : 'Show password'}
                className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-stone-500 active:bg-stone-100"
              >
                {showLoginPwd ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {error && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleLogin}
              disabled={busy}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3.5 text-sm font-semibold text-white disabled:opacity-50 active:bg-brand-700"
            >
              <LogIn size={18} />
              {busy ? 'Signing in…' : 'Sign In'}
            </button>
          </div>
        )}

        {/* ── STUDENT / PARENT REGISTRATION (STEP 1: DETAILS) ── */}
        {tab === 'register' && regStep === 'details' && (
          <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                Register As
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRegRole('student')}
                  className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors ${
                    regRole === 'student'
                      ? 'border-brand-600 bg-brand-50 text-brand-700'
                      : 'border-stone-200 bg-stone-50 text-stone-700'
                  }`}
                >
                  <GraduationCap size={17} /> Student
                </button>
                <button
                  type="button"
                  onClick={() => setRegRole('parent')}
                  className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border text-sm font-semibold transition-colors ${
                    regRole === 'parent'
                      ? 'border-brand-600 bg-brand-50 text-brand-700'
                      : 'border-stone-200 bg-stone-50 text-stone-700'
                  }`}
                >
                  <User size={17} /> Parent
                </button>
              </div>
            </div>

            <input
              className={inputCls}
              placeholder="Full name *"
              autoComplete="name"
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
            />
            <input
              className={inputCls}
              type="email"
              placeholder="Email ID *"
              autoComplete="email"
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
            />
            <div className="relative">
              <input
                className={inputCls + ' pr-12'}
                type={showRegPwd ? 'text' : 'password'}
                placeholder="Create password (min 6 chars) *"
                autoComplete="new-password"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowRegPwd(!showRegPwd)}
                aria-label={showRegPwd ? 'Hide password' : 'Show password'}
                className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-stone-500 active:bg-stone-100"
              >
                {showRegPwd ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {regRole === 'student' ? (
              <div className="grid grid-cols-2 gap-3">
                <select
                  aria-label="Grade"
                  className={inputCls}
                  value={regGrade}
                  onChange={(e) => setRegGrade(Number(e.target.value))}
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>Grade {g}</option>
                  ))}
                </select>
                <select
                  aria-label="Board"
                  className={inputCls}
                  value={regBoard}
                  onChange={(e) => setRegBoard(e.target.value as Board)}
                >
                  {BOARDS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>
            ) : (
              <input
                className={inputCls}
                placeholder="Child's full name (helps tutor link)"
                value={regChildName}
                onChange={(e) => setRegChildName(e.target.value)}
              />
            )}

            {error && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleSendOtp}
              disabled={busy}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3.5 text-sm font-semibold text-white disabled:opacity-50 active:bg-brand-700"
            >
              <MailCheck size={18} />
              {busy ? 'Sending OTP…' : 'Send Email OTP'}
            </button>

            <p className="text-center text-xs text-stone-600">
              After OTP verification, the tutor/admin will review and approve your account.
            </p>
          </div>
        )}

        {/* ── STUDENT / PARENT REGISTRATION (STEP 2: OTP VERIFICATION) ── */}
        {tab === 'register' && regStep === 'otp' && (
          <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
            <button
              type="button"
              onClick={() => { setRegStep('details'); setError(''); }}
              className="inline-flex min-h-[44px] items-center gap-1 pr-2 text-sm font-semibold text-brand-700"
            >
              <ArrowLeft size={17} /> Edit details
            </button>

            <div className="rounded-xl border border-brand-200 bg-brand-50 p-3.5 text-xs text-brand-900">
              <p className="font-semibold">OTP sent to {regEmail.trim().toLowerCase()}</p>
              <p className="mt-0.5 text-brand-800">Enter the 6-digit verification code below (valid for 10 minutes).</p>
            </div>

            {!isFirebaseConfigured && previewOtp && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                <p className="font-semibold">Local Preview Email OTP</p>
                <p className="mt-1">
                  Code: <span className="rounded bg-white px-2 py-0.5 font-mono text-sm font-bold tracking-widest text-stone-900">{previewOtp}</span>
                </p>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                6-Digit OTP *
              </label>
              <input
                className={inputCls + ' text-center font-mono text-lg font-bold tracking-[0.4em]'}
                inputMode="numeric"
                maxLength={6}
                placeholder="000000"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                onKeyDown={(e) => e.key === 'Enter' && handleVerifyAndRegister()}
              />
            </div>

            {error && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleVerifyAndRegister}
              disabled={busy || otpCode.length !== 6}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3.5 text-sm font-semibold text-white disabled:opacity-45 active:bg-brand-700"
            >
              <UserPlus size={18} />
              {busy ? 'Verifying…' : 'Verify OTP & Register'}
            </button>

            <button
              type="button"
              onClick={handleSendOtp}
              disabled={busy || cooldown > 0}
              className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-stone-100 text-xs font-semibold text-stone-700 disabled:opacity-50 active:bg-stone-200"
            >
              <RefreshCw size={14} />
              {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function friendlyError(code: string): string {
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address (not a username).';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters';
    case 'auth/too-many-requests':
      return 'Too many attempts — try again later';
    default:
      return code;
  }
}
