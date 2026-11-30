import type { ReactNode } from 'react';

interface Props {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export default function EmptyState({ icon, title, description, action }: Props) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
      <div className="text-stone-400">{icon}</div>
      <p className="text-base font-semibold text-stone-800">{title}</p>
      {description && <p className="max-w-xs text-sm text-stone-600">{description}</p>}
      {action}
    </div>
  );
}
