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
  ChevronLeft,
  MoreVertical,
  Bell,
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
  const appUsers = useStore((s) => s.appUsers);
  const feedback = useStore((s) => s.feedback);
  const [accountOpen, setAccountOpen] = useState(false);

  const pendingCount = appUsers.filter((u) => u.approvalStatus === 'pending').length;
  const openFeedback = feedback.filter((f) => f.status === 'open').length;
  const hasAlerts = isAdmin ? (pendingCount > 0 || openFeedback > 0) : false;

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
          { to: '/tests',     label: 'Grades',    Icon: ClipboardList },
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
            { to: '/', label: 'Home', Icon: LayoutDashboard },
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

  /* sub-page back paths */
  const backTarget =
    pathname === '/students/new' || pathname.startsWith('/students/')
      ? '/students'
      : pathname === '/tests/new'
        ? '/tests'
        : pathname === '/manage-users' ||
          (isAdmin && (pathname === '/parents' || pathname === '/materials'))
          ? '/more'
          : null;

  const handleLogout = async () => {
    setAccountOpen(false);
    await signOutUser();
    nav('/login');
  };

  const roleBadgeClass =
    user?.role === 'admin'
      ? 'bg-brand-100 text-brand-700'
      : user?.role === 'student'
        ? 'bg-sand-100 text-sand-800'
        : 'bg-[#E7F3EC] text-[#235337]';

  const RoleIcon =
    user?.role === 'admin'
      ? Shield
      : user?.role === 'student'
        ? GraduationCap
        : UserIcon;

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#F7F8FA]">
      {/* ── minimal architectural top bar ── */}
      <header
        className="fixed inset-x-0 top-0 z-30 bg-[#F7F8FA]/90 backdrop-blur-xl"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between gap-3 px-4">
          {/* Left circular action */}
          {backTarget ? (
            <button
              type="button"
              onClick={() => nav(backTarget)}
              aria-label="Go back"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-white text-[#2E3D58] shadow-sm active:scale-95"
            >
              <ChevronLeft size={20} />
            </button>
          ) : isAdmin ? (
            <button
              type="button"
              onClick={() => nav('/more')}
              aria-label="Open menu"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-white text-[#2E3D58] shadow-sm active:scale-95"
            >
              <MoreVertical size={18} />
            </button>
          ) : (
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#2E3D58] text-sm font-bold text-white shadow-sm">
              <span>T</span>
              <span className="absolute right-0 top-0 h-3.5 w-3.5 rounded-bl-md bg-[#D6B489]" />
            </div>
          )}

          {/* Centered title */}
          <div className="flex min-w-0 flex-1 items-center justify-center gap-2">
            <h1 className="truncate text-base font-semibold tracking-tight text-[#1F242D]">
              {title}
            </h1>
            {!isFirebaseConfigured && (
              <span className="shrink-0 rounded-full bg-sand-100 px-2 py-0.5 text-[10px] font-semibold text-sand-800">
                Preview
              </span>
            )}
          </div>

          {/* Right circular account / notification button */}
          {user ? (
            <button
              type="button"
              onClick={() => setAccountOpen(true)}
              aria-label="Account menu"
              className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200/80 bg-white text-[#2E3D58] shadow-sm active:scale-95"
            >
              {hasAlerts ? (
                <Bell size={18} />
              ) : (
                <span className="text-sm font-bold text-[#2E3D58]">
                  {user.displayName.charAt(0).toUpperCase()}
                </span>
              )}
              {hasAlerts && (
                <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-[#C85A53] ring-2 ring-white" />
              )}
            </button>
          ) : (
            <div className="h-11 w-11 shrink-0" />
          )}
        </div>
      </header>

      {/* ── content ── */}
      <main
        className="flex-1 overflow-x-hidden px-4"
        style={{
          paddingTop: 'calc(4rem + env(safe-area-inset-top) + 0.5rem)',
          paddingBottom: 'calc(6.5rem + env(safe-area-inset-bottom))',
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

      {/* ── floating capsule bottom navigation ── */}
      <nav
        aria-label="Primary navigation"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-4"
        style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}
      >
        <div className="pointer-events-auto mx-auto flex w-full max-w-lg items-center justify-around rounded-full border border-slate-200/80 bg-white/95 px-2 py-1.5 shadow-[0_10px_30px_rgba(31,36,45,0.08)] backdrop-blur-xl">
          {tabs.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className="flex min-h-[48px] min-w-[52px] flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1 transition-colors"
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-full transition-all ${
                      isActive
                        ? 'bg-[#2E3D58] text-white shadow-sm'
                        : 'text-[#4B5565]'
                    }`}
                  >
                    <Icon size={18} strokeWidth={isActive ? 2.2 : 1.8} />
                  </span>
                  <span
                    className={`text-[10px] leading-none ${
                      isActive
                        ? 'font-bold text-[#2E3D58]'
                        : 'font-medium text-[#5A6475]'
                    }`}
                  >
                    {label}
                  </span>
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
            <div className="flex items-center gap-3.5 rounded-3xl border border-slate-200/80 bg-[#F7F8FA] p-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#2E3D58] text-lg font-bold text-white">
                {user.displayName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold text-[#1F242D]">{user.displayName}</p>
                <p className="truncate text-xs text-[#5A6475]">{user.email}</p>
                <span className={`mt-1.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${roleBadgeClass}`}>
                  <RoleIcon size={12} /> {user.role}
                </span>
              </div>
            </div>

            {isAdmin && hasAlerts && (
              <div className="space-y-2 rounded-3xl border border-sand-200 bg-sand-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-sand-800">Notifications</p>
                {pendingCount > 0 && (
                  <button
                    type="button"
                    onClick={() => { setAccountOpen(false); nav('/manage-users'); }}
                    className="flex min-h-[44px] w-full items-center justify-between rounded-2xl bg-white px-3.5 py-2 text-xs font-semibold text-[#1F242D]"
                  >
                    <span>Pending user approvals</span>
                    <span className="rounded-full bg-sand-100 px-2.5 py-0.5 text-sand-800">{pendingCount}</span>
                  </button>
                )}
                {openFeedback > 0 && (
                  <button
                    type="button"
                    onClick={() => { setAccountOpen(false); nav('/parents'); }}
                    className="flex min-h-[44px] w-full items-center justify-between rounded-2xl bg-white px-3.5 py-2 text-xs font-semibold text-[#1F242D]"
                  >
                    <span>Open parent feedback</span>
                    <span className="rounded-full bg-[#FCECEB] px-2.5 py-0.5 text-[#962D28]">{openFeedback}</span>
                  </button>
                )}
              </div>
            )}

            {!isAdmin && students.length > 0 && (
              <div className="rounded-3xl border border-slate-200/80 bg-white p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-[#5A6475]">
                  {isStudent ? 'Student Profile' : 'Linked Student(s)'}
                </p>
                <ul className="mt-2 space-y-1.5">
                  {students.map((s) => (
                    <li key={s.id} className="text-sm font-semibold text-[#1F242D]">
                      {s.name} · <span className="font-medium text-[#5A6475]">Grade {s.grade} ({s.board})</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#2E3D58] px-4 py-3 text-sm font-semibold text-white active:bg-[#243046]"
            >
              <LogOut size={18} /> Sign Out
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
