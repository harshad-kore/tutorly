import type { ReactNode } from 'react';

interface Props {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export default function EmptyState({ icon, title, description, action }: Props) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-slate-200/70 bg-white px-6 py-12 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#F1F2F5] text-[#2E3D58]">
        {icon}
      </div>
      <p className="text-base font-semibold text-[#1F242D]">{title}</p>
      {description && <p className="max-w-xs text-sm text-[#5A6475]">{description}</p>}
      {action}
    </div>
  );
}
