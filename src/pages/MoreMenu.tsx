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
        { label: 'Parent Portal',   desc: 'Concerns & feedback from parents',   Icon: MessageSquare, to: '/parents',      badge: 0 },
        { label: 'Study Materials', desc: 'Upload notes by grade & board',      Icon: BookOpen,      to: '/materials',    badge: 0 },
        { label: 'Manage Users',    desc: 'Approve registrations & link parents', Icon: UsersRound,  to: '/manage-users', badge: pendingCount },
      ]
    : [];

  const handleLogout = async () => {
    await signOutUser();
    nav('/login');
  };

  return (
    <div className="space-y-3">
      {items.map(({ label, desc, Icon, to, badge }) => (
        <button
          key={label}
          type="button"
          onClick={() => nav(to)}
          className="flex min-h-[72px] w-full items-center gap-3.5 rounded-[22px] border border-slate-200/70 bg-white p-4 text-left shadow-sm transition-colors active:bg-slate-50"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F1F2F5] text-[#2E3D58]">
            <Icon size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[#1F242D]">{label}</p>
            <p className="text-xs text-[#5A6475]">{desc}</p>
          </div>
          {badge > 0 && (
            <span className="rounded-full bg-sand-100 px-2.5 py-0.5 text-xs font-bold text-sand-800">
              {badge} pending
            </span>
          )}
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2E3D58] text-white">
            <ChevronRight size={15} />
          </span>
        </button>
      ))}

      {/* logout */}
      <button
        type="button"
        onClick={handleLogout}
        className="mt-4 flex min-h-[68px] w-full items-center gap-3.5 rounded-[22px] border border-rose-200 bg-white p-4 text-left shadow-sm transition-colors active:bg-[#FCECEB]"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#FCECEB] text-[#962D28]">
          <LogOut size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#962D28]">Sign Out</p>
          <p className="text-xs text-[#5A6475]">Log out of your account</p>
        </div>
      </button>
    </div>
  );
}
