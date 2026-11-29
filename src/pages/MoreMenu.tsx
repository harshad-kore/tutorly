import { useNavigate } from 'react-router-dom';
import { MessageSquare, BookOpen, Settings, ChevronRight } from 'lucide-react';

const items = [
  { label: 'Parent Portal',    desc: 'Concerns & feedback from parents', Icon: MessageSquare, to: '/parents' },
  { label: 'Study Materials',  desc: 'Upload notes by grade & board',    Icon: BookOpen,      to: '/materials' },
  { label: 'Settings',         desc: 'App preferences (coming soon)',     Icon: Settings,      to: '' },
];

export default function MoreMenu() {
  const nav = useNavigate();
  return (
    <div className="space-y-2">
      {items.map(({ label, desc, Icon, to }) => (
        <button
          key={label}
          onClick={() => to && nav(to)}
          disabled={!to}
          className="flex w-full items-center gap-3 rounded-2xl bg-white p-4 shadow-sm border border-stone-100 active:bg-stone-50 disabled:opacity-50 transition-colors text-left"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <Icon size={20} />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-stone-800">{label}</p>
            <p className="text-xs text-stone-400">{desc}</p>
          </div>
          <ChevronRight size={16} className="text-stone-300" />
        </button>
      ))}
    </div>
  );
}
