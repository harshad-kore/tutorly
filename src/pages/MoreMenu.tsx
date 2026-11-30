import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useStore } from '../store/useStore';
import { signOutUser } from '../api/auth';
import { MessageSquare, BookOpen, ChevronRight, UsersRound, LogOut } from 'lucide-react';

export default function MoreMenu() {
  const nav = useNavigate();
  const { isAdmin } = useAuth();
  const appUsers = useStore((s) => s.appUsers);
  const pendingCount = appUsers.filter((u) => u.approvalStatus === 'pending').length;

  const items = isAdmin
    ? [
        { label: 'Parent Portal',   desc: 'Concerns & feedback from parents', Icon: MessageSquare, to: '/parents', badge: 0 },
        { label: 'Study Materials', desc: 'Upload notes by grade & board',    Icon: BookOpen,      to: '/materials', badge: 0 },
        { label: 'Manage Users',    desc: 'Approve registrations & link parents', Icon: UsersRound, to: '/manage-users', badge: pendingCount },
      ]
    : [];

  const handleLogout = async () => {
    await signOutUser();
    nav('/login');
  };

  return (
    <div className="space-y-2.5">
      {items.map(({ label, desc, Icon, to, badge }) => (
        <button
          key={label}
          type="button"
          onClick={() => nav(to)}
          className="flex min-h-[64px] w-full items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-sm transition-colors active:bg-stone-50"
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <Icon size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-stone-900">{label}</p>
            <p className="text-xs text-stone-600">{desc}</p>
          </div>
          {badge > 0 && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
              {badge} pending
            </span>
          )}
          <ChevronRight size={16} className="text-stone-400" />
        </button>
      ))}

      {/* logout */}
      <button
        type="button"
        onClick={handleLogout}
        className="mt-4 flex min-h-[64px] w-full items-center gap-3 rounded-2xl border border-rose-200 bg-white p-4 text-left shadow-sm transition-colors active:bg-rose-50"
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
          <LogOut size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-rose-700">Sign Out</p>
          <p className="text-xs text-stone-600">Log out of your account</p>
        </div>
      </button>
    </div>
  );
}
