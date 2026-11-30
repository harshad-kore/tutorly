import { useState, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { signIn, registerAdmin, signInDemo } from '../api/auth';
import { docExists } from '../api/firestore';
import { isFirebaseConfigured } from '../config/firebase';
import { useAuth } from '../hooks/useAuth';
import { GraduationCap, LogIn, UserPlus, Eye, EyeOff, Shield, User } from 'lucide-react';

export default function Login() {
  const nav = useNavigate();
  const { user, authLoading } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [adminExists, setAdminExists] = useState(true);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  /* check if an admin account already exists */
  useEffect(() => {
    docExists('config', 'app').then((exists) => setAdminExists(exists)).catch(() => {});
  }, []);

  if (!authLoading && user) {
    return <Navigate to="/" replace />;
  }

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('Please enter your email and password');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await signIn(email.trim(), password);
      nav('/');
    } catch (e: any) {
      setError(friendlyError(e.code ?? e.message));
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password) {
      setError('All fields are required');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await registerAdmin(email.trim(), password, name.trim());
      nav('/');
    } catch (e: any) {
      setError(friendlyError(e.code ?? e.message));
    } finally {
      setBusy(false);
    }
  };

  const handleDemo = (role: 'admin' | 'student' | 'parent') => {
    signInDemo(role);
    nav('/');
  };

  const inputCls =
    'w-full min-h-[44px] rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-stone-900 placeholder:text-stone-500 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100';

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
            {mode === 'login' ? 'Sign in to continue' : 'Create your admin account'}
          </p>
        </div>

        {/* local preview notice when Firebase .env is not set */}
        {!isFirebaseConfigured && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            <p className="font-semibold">Local Preview Mode</p>
            <p className="mt-0.5 text-amber-800">
              Add your Firebase keys to <code className="font-mono">.env</code> (see{' '}
              <code className="font-mono">.env.example</code>) for live cloud sync.
            </p>
          </div>
        )}

        {/* form */}
        <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          {mode === 'register' && (
            <input
              className={inputCls}
              placeholder="Your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          )}
          <input
            className={inputCls}
            type="email"
            placeholder="Email address"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <div className="relative">
            <input
              className={inputCls + ' pr-12'}
              type={showPwd ? 'text' : 'password'}
              placeholder="Password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (mode === 'login' ? handleLogin() : handleRegister())}
            />
            <button
              type="button"
              onClick={() => setShowPwd(!showPwd)}
              aria-label={showPwd ? 'Hide password' : 'Show password'}
              className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-stone-500 active:bg-stone-100"
            >
              {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {error && (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={mode === 'login' ? handleLogin : handleRegister}
            disabled={busy}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-3.5 text-sm font-semibold text-white disabled:opacity-50 active:bg-brand-700"
          >
            {mode === 'login' ? <LogIn size={18} /> : <UserPlus size={18} />}
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Admin Account'}
          </button>
        </div>

        {/* toggle mode */}
        {!adminExists && mode === 'login' && (
          <p className="text-center text-sm text-stone-600">
            First time?{' '}
            <button
              type="button"
              onClick={() => { setError(''); setMode('register'); }}
              className="min-h-[44px] px-1 font-semibold text-brand-600"
            >
              Set up admin account
            </button>
          </p>
        )}
        {mode === 'register' && (
          <p className="text-center text-sm text-stone-600">
            Already set up?{' '}
            <button
              type="button"
              onClick={() => { setError(''); setMode('login'); }}
              className="min-h-[44px] px-1 font-semibold text-brand-600"
            >
              Sign in
            </button>
          </p>
        )}

        {/* local preview demo switcher (only shown when Firebase is not configured) */}
        {!isFirebaseConfigured && (
          <div className="space-y-2.5 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">
              Quick Demo Access (3 Roles)
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleDemo('admin')}
                className="flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-xl border border-brand-200 bg-brand-50 px-2 py-2 text-xs font-semibold text-brand-700 active:bg-brand-100"
              >
                <Shield size={16} />
                Admin
              </button>
              <button
                type="button"
                onClick={() => handleDemo('student')}
                className="flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-2 py-2 text-xs font-semibold text-sky-700 active:bg-sky-100"
              >
                <GraduationCap size={16} />
                Student
              </button>
              <button
                type="button"
                onClick={() => handleDemo('parent')}
                className="flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2 py-2 text-xs font-semibold text-amber-800 active:bg-amber-100"
              >
                <User size={16} />
                Parent
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function friendlyError(code: string): string {
  switch (code) {
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Invalid email or password';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters';
    case 'auth/too-many-requests':
      return 'Too many attempts — try again later';
    default:
      return code;
  }
}
