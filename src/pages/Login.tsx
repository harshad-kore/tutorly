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
    'min-h-[46px] w-full rounded-2xl border border-slate-200/90 bg-[#F7F8FA] px-4 py-3 text-sm text-[#1F242D] placeholder:text-[#5A6475] focus:border-[#2E3D58] focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-100';

  return (
    <div
      className="flex min-h-[100dvh] items-center justify-center bg-[#F7F8FA] px-5 py-8"
      style={{
        paddingTop: 'calc(2rem + env(safe-area-inset-top))',
        paddingBottom: 'calc(2rem + env(safe-area-inset-bottom))',
      }}
    >
      <div className="w-full max-w-sm space-y-5">
        {/* brand (Behance folded-corner app icon motif) */}
        <div className="text-center">
          <div className="relative mx-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-[20px] bg-[#2E3D58] text-white shadow-[0_12px_28px_rgba(46,61,88,0.22)]">
            <GraduationCap size={30} />
            <span className="absolute right-0 top-0 h-5 w-5 rounded-bl-xl bg-[#D6B489]" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-[#1F242D]">Tutorly</h1>
          <p className="mt-1 text-sm text-[#5A6475]">
            {tab === 'login'
              ? 'Sign in to your account'
              : regStep === 'details'
                ? 'Student & Parent registration'
                : 'Verify your email address'}
          </p>
        </div>

        {/* mode switcher */}
        <div className="grid grid-cols-2 gap-1.5 rounded-full border border-slate-200/80 bg-white p-1.5 shadow-sm">
          <button
            type="button"
            onClick={() => switchTab('login')}
            className={`min-h-[44px] rounded-full text-sm font-semibold transition-colors ${
              tab === 'login' ? 'bg-[#2E3D58] text-white shadow-sm' : 'text-[#5A6475]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchTab('register')}
            className={`min-h-[44px] rounded-full text-sm font-semibold transition-colors ${
              tab === 'register' ? 'bg-[#2E3D58] text-white shadow-sm' : 'text-[#5A6475]'
            }`}
          >
            Register
          </button>
        </div>

        {/* ── SIGN IN ── */}
        {tab === 'login' && (
          <div className="space-y-4 rounded-[26px] border border-slate-200/70 bg-white p-5 shadow-sm">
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
                className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-[#5A6475] active:bg-slate-100"
              >
                {showLoginPwd ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {error && (
              <p className="rounded-2xl bg-[#FCECEB] px-3.5 py-2.5 text-xs font-medium text-[#962D28]">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleLogin}
              disabled={busy}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#2E3D58] py-3.5 text-sm font-semibold text-white disabled:opacity-50 active:bg-[#243046]"
            >
              <LogIn size={18} />
              {busy ? 'Signing in…' : 'Sign In'}
            </button>
          </div>
        )}

        {/* ── STUDENT / PARENT REGISTRATION (STEP 1: DETAILS) ── */}
        {tab === 'register' && regStep === 'details' && (
          <div className="space-y-4 rounded-[26px] border border-slate-200/70 bg-white p-5 shadow-sm">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
                Register As
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setRegRole('student')}
                  className={`flex min-h-[44px] items-center justify-center gap-2 rounded-full border text-sm font-semibold transition-colors ${
                    regRole === 'student'
                      ? 'border-[#2E3D58] bg-[#2E3D58] text-white'
                      : 'border-slate-200 bg-[#F7F8FA] text-[#475060]'
                  }`}
                >
                  <GraduationCap size={17} /> Student
                </button>
                <button
                  type="button"
                  onClick={() => setRegRole('parent')}
                  className={`flex min-h-[44px] items-center justify-center gap-2 rounded-full border text-sm font-semibold transition-colors ${
                    regRole === 'parent'
                      ? 'border-[#2E3D58] bg-[#2E3D58] text-white'
                      : 'border-slate-200 bg-[#F7F8FA] text-[#475060]'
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
                className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-[#5A6475] active:bg-slate-100"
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
              <p className="rounded-2xl bg-[#FCECEB] px-3.5 py-2.5 text-xs font-medium text-[#962D28]">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleSendOtp}
              disabled={busy}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#2E3D58] py-3.5 text-sm font-semibold text-white disabled:opacity-50 active:bg-[#243046]"
            >
              <MailCheck size={18} />
              {busy ? 'Sending OTP…' : 'Send Email OTP'}
            </button>

            <p className="text-center text-xs text-[#5A6475]">
              After OTP verification, the tutor/admin will review and approve your account.
            </p>
          </div>
        )}

        {/* ── STUDENT / PARENT REGISTRATION (STEP 2: OTP VERIFICATION) ── */}
        {tab === 'register' && regStep === 'otp' && (
          <div className="space-y-4 rounded-[26px] border border-slate-200/70 bg-white p-5 shadow-sm">
            <button
              type="button"
              onClick={() => { setRegStep('details'); setError(''); }}
              className="inline-flex min-h-[44px] items-center gap-1 pr-2 text-sm font-semibold text-[#2E3D58]"
            >
              <ArrowLeft size={17} /> Edit details
            </button>

            <div className="rounded-2xl border border-brand-200 bg-brand-50 p-3.5 text-xs text-[#1F242D]">
              <p className="font-semibold">OTP sent to {regEmail.trim().toLowerCase()}</p>
              <p className="mt-0.5 text-[#475060]">Enter the 6-digit verification code below (valid for 10 minutes).</p>
            </div>

            {!isFirebaseConfigured && previewOtp && (
              <div className="rounded-2xl border border-sand-200 bg-sand-100 p-3.5 text-xs text-sand-800">
                <p className="font-semibold">Local Preview Email OTP</p>
                <p className="mt-1">
                  Code: <span className="rounded-lg bg-white px-2.5 py-0.5 font-mono text-sm font-bold tracking-widest text-[#1F242D]">{previewOtp}</span>
                </p>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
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
              <p className="rounded-2xl bg-[#FCECEB] px-3.5 py-2.5 text-xs font-medium text-[#962D28]">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleVerifyAndRegister}
              disabled={busy || otpCode.length !== 6}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#2E3D58] py-3.5 text-sm font-semibold text-white disabled:opacity-45 active:bg-[#243046]"
            >
              <UserPlus size={18} />
              {busy ? 'Verifying…' : 'Verify OTP & Register'}
            </button>

            <button
              type="button"
              onClick={handleSendOtp}
              disabled={busy || cooldown > 0}
              className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-[#F1F2F5] text-xs font-semibold text-[#2E3D58] disabled:opacity-50 active:bg-slate-200"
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
