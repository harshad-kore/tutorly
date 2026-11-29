import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  ClipboardList,
  Menu,
} from 'lucide-react';

const tabs = [
  { to: '/',           label: 'Home',       Icon: LayoutDashboard },
  { to: '/students',   label: 'Students',   Icon: Users },
  { to: '/attendance', label: 'Attendance', Icon: CalendarCheck },
  { to: '/tests',      label: 'Tests',      Icon: ClipboardList },
  { to: '/more',       label: 'More',       Icon: Menu },
];

const TITLES: Record<string, string> = {
  '/':              'Dashboard',
  '/students':      'Students',
  '/students/new':  'Add Student',
  '/attendance':    'Attendance',
  '/tests':         'Tests',
  '/tests/new':     'Add Test',
  '/parents':       'Parent Portal',
  '/materials':     'Study Materials',
  '/more':          'More',
};

export default function Layout() {
  const { pathname } = useLocation();

  const title =
    TITLES[pathname] ??
    (pathname.startsWith('/students/') ? 'Edit Student' : 'Tutorly');

  return (
    <div className="flex min-h-[100dvh] flex-col bg-stone-50">
      {/* ── top bar ── */}
      <header
        className="fixed inset-x-0 top-0 z-30 flex h-14 items-center border-b border-stone-200 bg-white/80 backdrop-blur-lg"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <h1 className="w-full truncate px-5 text-lg font-bold text-stone-900">
          {title}
        </h1>
      </header>

      {/* ── content ── */}
      <main
        className="flex-1 overflow-y-auto px-4 pb-24 pt-16"
        style={{
          paddingBottom: 'calc(5rem + env(safe-area-inset-bottom))',
        }}
      >
        <Outlet />
      </main>

      {/* ── bottom nav ── */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-stone-200 bg-white"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        {tabs.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex min-w-[48px] flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[11px] font-medium transition-colors ${
                isActive
                  ? 'text-brand-600'
                  : 'text-stone-400 active:text-stone-600'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={22} strokeWidth={isActive ? 2.4 : 1.8} />
                <span>{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
