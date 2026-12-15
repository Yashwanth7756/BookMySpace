import React from 'react';

interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon = '📜', title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-6 text-center card-inset">
      <div
        className="w-14 h-14 rounded-2xl bg-white border border-paper-200 shadow-paper flex items-center justify-center text-2xl mb-4"
        aria-hidden="true"
      >
        {icon}
      </div>
      <h3 className="text-lg font-serif font-semibold text-ink-900 mb-1.5">{title}</h3>
      {description && <p className="text-ink-500 text-sm max-w-md mb-5 leading-relaxed">{description}</p>}
      {action}
    </div>
  );
}
