import React from 'react';

const statusStyles = {
  // Project & Task Statuses
  planning: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  active: 'bg-blue-50 text-blue-700 border-blue-200',
  on_hold: 'bg-amber-50 text-amber-700 border-amber-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  todo: 'bg-slate-100 text-slate-700 border-slate-200',
  in_progress: 'bg-sky-50 text-sky-700 border-sky-200',
  review: 'bg-purple-50 text-purple-700 border-purple-200',

  // Priorities
  low: 'bg-slate-50 text-slate-600 border-slate-200',
  medium: 'bg-blue-50 text-blue-700 border-blue-200',
  high: 'bg-amber-50 text-amber-700 border-amber-200',
  critical: 'bg-rose-50 text-rose-700 border-rose-200',

  // Roles
  admin: 'bg-violet-50 text-violet-700 border-violet-200',
  project_manager: 'bg-blue-50 text-blue-700 border-blue-200',
  employee: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  // System
  active_user: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  inactive_user: 'bg-slate-100 text-slate-500 border-slate-200',
};

export const Badge = ({ variant = 'default', children, className = '', dot = false }) => {
  const normalizedVariant = variant.toLowerCase().replace(/\s+/g, '_');
  const style = statusStyles[normalizedVariant] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${style} ${className}`}
    >
      {dot && (
        <span className="w-1.5 h-1.5 rounded-full bg-current opacity-75" />
      )}
      {children}
    </span>
  );
};
