import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  description?: string;
  color?: 'teal' | 'emerald' | 'rose' | 'amber' | 'cyan';
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon,
  description,
  color = 'teal',
}) => {
  const colorMap = {
    teal: 'from-teal-600 to-cyan-600 text-teal-600 bg-teal-50 border-teal-100',
    emerald: 'from-emerald-600 to-teal-600 text-emerald-600 bg-emerald-50 border-emerald-100',
    rose: 'from-rose-600 to-pink-600 text-rose-600 bg-rose-50 border-rose-100',
    amber: 'from-amber-500 to-orange-600 text-amber-600 bg-amber-50 border-amber-100',
    cyan: 'from-cyan-600 to-sky-600 text-cyan-600 bg-cyan-50 border-cyan-100',
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{title}</p>
          <p className="mt-2 text-2xl font-black text-slate-900 sm:text-3xl">{value}</p>
          {description && <p className="mt-1 text-xs text-slate-500">{description}</p>}
        </div>
        <div className={`grid h-12 w-12 place-items-center rounded-2xl border ${colorMap[color]} shrink-0 shadow-xs`}>
          {icon}
        </div>
      </div>
    </div>
  );
};
