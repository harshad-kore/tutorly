import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  ClipboardList,
  Menu,
  BookOpen,
  MessageSquare,
  LogOut,
  Shield,
  GraduationCap,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useStore } from '../store/useStore';
import { signOutUser } from '../api/auth';
import { isFirebaseConfigured } from '../config/firebase';
import Modal from './Modal';

export default function Layout() {
  const { pathname } = useLocation();
  const nav = useNavigate();
  const { user, isAdmin, isStudent, isParent } = useAuth();
  const loading = useStore((s) => s.loading);
  const students = useStore((s) => s.students);
  const [accountOpen, setAccountOpen] = useState(false);

  /* role-aware bottom nav */
  const tabs = isAdmin
    ? [
        { to: '/',           label: 'Home',       Icon: LayoutDashboard },
        { to: '/students',   label: 'Students',   Icon: Users },
        { to: '/attendance', label: 'Attendance', Icon: CalendarCheck },
        { to: '/tests',      label: 'Tests',      Icon: ClipboardList },
        { to: '/more',       label: 'More',       Icon: Menu },
      ]
    : isStudent
      ? [
          { to: '/',          label: 'Home',      Icon: LayoutDashboard },
          { to: '/tests',     label: 'My Grades', Icon: ClipboardList },
          { to: '/materials', label: 'Materials', Icon: BookOpen },
        ]
      : isParent
        ? [
            { to: '/',           label: 'Home',       Icon: LayoutDashboard },
            { to: '/tests',      label: 'Grades',     Icon: ClipboardList },
            { to: '/attendance', label: 'Attendance', Icon: CalendarCheck },
            { to: '/parents',    label: 'Feedback',   Icon: MessageSquare },
          ]
        : [
            { to: '/',        label: 'Home',     Icon: LayoutDashboard },
          ];

  /* resolve title */
  const TITLES: Record<string, string> = {
    '/':             'Dashboard',
    '/students':     'Students',
    '/students/new': 'Add Student',
    '/attendance':   isAdmin ? 'Attendance' : 'Child Attendance',
    '/tests':        isAdmin ? 'Tests' : 'Grades',
    '/tests/new':    'Add Test',
    '/parents':      'Parent Portal',
    '/materials':    'Study Materials',
    '/more':         'More',
    '/manage-users': 'Manage Users',
  };
  const title =
    TITLES[pathname] ??
    (pathname.startsWith('/students/') ? 'Edit Student' : 'Tutorly');

  const handleLogout = async () => {
    setAccountOpen(false);
    await signOutUser();
    nav('/login');
  };

  const roleBadgeClass =
    user?.role === 'admin'
      ? 'bg-brand-100 text-brand-700'
      : user?.role === 'student'
        ? 'bg-sky-100 text-sky-700'
        : 'bg-amber-100 text-amber-800';

  const RoleIcon =
    user?.role === 'admin'
      ? Shield
      : user?.role === 'student'
        ? GraduationCap
        : UserIcon;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-stone-50">
      {/* ── top bar ── */}
      <header
        className="fixed inset-x-0 top-0 z-30 border-b border-stone-200 bg-white/90 backdrop-blur-lg"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <h1 className="truncate text-lg font-bold text-stone-900">{title}</h1>
            {!isFirebaseConfigured && (
              <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                Preview
              </span>
            )}
          </div>
          {user && (
            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              aria-label="Account menu"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700 active:bg-brand-200"
            >
              {user.displayName.charAt(0).toUpperCase()}
            </button>
          )}
        </div>
      </header>

      {/* ── content ── */}
      <main
        className="flex-1 overflow-x-hidden px-4"
        style={{
          paddingTop: 'calc(3.5rem + env(safe-area-inset-top) + 1rem)',
          paddingBottom: 'calc(4.5rem + env(safe-area-inset-bottom) + 1.5rem)',
        }}
      >
        <div className="mx-auto w-full max-w-3xl">
          {loading ? (
            <div className="flex h-[50vh] items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-200 border-t-brand-600" />
            </div>
          ) : (
            <Outlet />
          )}
        </div>
      </main>

      {/* ── bottom nav ── */}
      <nav
        aria-label="Primary navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-around px-1">
          {tabs.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                  isActive
                    ? 'text-brand-700'
                    : 'text-stone-600 active:bg-stone-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={21} strokeWidth={isActive ? 2.4 : 1.9} />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* ── account modal ── */}
      <Modal open={accountOpen} onClose={() => setAccountOpen(false)} title="Account">
        {user && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-100 text-lg font-bold text-brand-700">
                {user.displayName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold text-stone-900">{user.displayName}</p>
                <p className="truncate text-xs text-stone-600">{user.email}</p>
                <span className={`mt-1.5 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${roleBadgeClass}`}>
                  <RoleIcon size={12} /> {user.role}
                </span>
              </div>
            </div>

            {!isAdmin && students.length > 0 && (
              <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                  {isStudent ? 'Student Profile' : 'Linked Student(s)'}
                </p>
                <ul className="mt-1.5 space-y-1">
                  {students.map((s) => (
                    <li key={s.id} className="text-sm font-medium text-stone-800">
                      {s.name} · <span className="text-stone-600">Grade {s.grade} ({s.board})</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 py-3 text-sm font-semibold text-white active:bg-rose-700"
            >
              <LogOut size={18} /> Sign Out
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
