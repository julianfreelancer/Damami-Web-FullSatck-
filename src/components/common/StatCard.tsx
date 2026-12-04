import React from 'react';
import { ArrowUpRight } from 'lucide-react';

export type StatCardColor =
  | 'primary'
  | 'teal'
  | 'emerald'
  | 'rose'
  | 'amber'
  | 'cyan'
  | 'indigo';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  description?: string;
  badge?: string;
  progress?: number;
  color?: StatCardColor;
  onClick?: () => void;
}

const COLOR_THEMES: Record<
  StatCardColor,
  {
    topBar: string;
    glow: string;
    iconBox: string;
    badge: string;
    progressBar: string;
    hoverBorder: string;
  }
> = {
  primary: {
    topBar: 'from-[#0f4c5c] via-[#1b697d] to-cyan-600',
    glow: 'bg-teal-400/15',
    iconBox: 'bg-[#0f4c5c]/10 text-[#0f4c5c] border-[#0f4c5c]/15',
    badge: 'bg-[#0f4c5c]/10 text-[#0f4c5c]',
    progressBar: 'bg-[#0f4c5c]',
    hoverBorder: 'hover:border-[#0f4c5c]/35',
  },
  teal: {
    topBar: 'from-teal-600 to-cyan-500',
    glow: 'bg-teal-400/15',
    iconBox: 'bg-teal-50 text-teal-700 border-teal-200/80',
    badge: 'bg-teal-50 text-teal-700',
    progressBar: 'bg-teal-600',
    hoverBorder: 'hover:border-teal-300',
  },
  emerald: {
    topBar: 'from-emerald-600 to-teal-500',
    glow: 'bg-emerald-400/15',
    iconBox: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    badge: 'bg-emerald-50 text-emerald-700',
    progressBar: 'bg-emerald-600',
    hoverBorder: 'hover:border-emerald-300',
  },
  amber: {
    topBar: 'from-amber-500 to-orange-500',
    glow: 'bg-amber-400/15',
    iconBox: 'bg-amber-50 text-amber-700 border-amber-200/80',
    badge: 'bg-amber-50 text-amber-700',
    progressBar: 'bg-amber-500',
    hoverBorder: 'hover:border-amber-300',
  },
  cyan: {
    topBar: 'from-cyan-600 to-sky-500',
    glow: 'bg-cyan-400/15',
    iconBox: 'bg-cyan-50 text-cyan-700 border-cyan-200/80',
    badge: 'bg-cyan-50 text-cyan-700',
    progressBar: 'bg-cyan-600',
    hoverBorder: 'hover:border-cyan-300',
  },
  indigo: {
    topBar: 'from-indigo-600 to-violet-500',
    glow: 'bg-indigo-400/15',
    iconBox: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    badge: 'bg-indigo-50 text-indigo-700',
    progressBar: 'bg-indigo-600',
    hoverBorder: 'hover:border-indigo-300',
  },
  rose: {
    topBar: 'from-rose-600 to-pink-500',
    glow: 'bg-rose-400/15',
    iconBox: 'bg-rose-50 text-rose-700 border-rose-200/80',
    badge: 'bg-rose-50 text-rose-700',
    progressBar: 'bg-rose-600',
    hoverBorder: 'hover:border-rose-300',
  },
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon,
  description,
  badge,
  progress,
  color = 'primary',
  onClick,
}) => {
  const theme = COLOR_THEMES[color];
  const clampedProgress =
    typeof progress === 'number' ? Math.max(0, Math.min(100, progress)) : undefined;

  const content = (
    <>
      {/* Top gradient accent stripe */}
      <div className={`h-1 w-full bg-gradient-to-r ${theme.topBar}`} />

      {/* Soft ambient corner glow */}
      <div
        className={`pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full blur-2xl transition-opacity duration-300 group-hover:opacity-90 ${theme.glow}`}
      />

      <div className="relative flex flex-1 flex-col justify-between p-5">
        {/* Top Row: Title + Icon */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 truncate">
              {title}
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-2.5">
              <p className="text-2xl font-black tracking-tight text-slate-900 tabular-nums sm:text-3xl">
                {value}
              </p>
              {badge && (
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-extrabold ${theme.badge}`}
                >
                  {badge}
                </span>
              )}
            </div>
          </div>

          <div
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl border shadow-2xs transition-transform duration-200 group-hover:scale-105 ${theme.iconBox}`}
          >
            {icon}
          </div>
        </div>

        {/* Optional Progress Bar + Footer */}
        {(clampedProgress !== undefined || description || onClick) && (
          <div className="mt-4 space-y-2.5">
            {clampedProgress !== undefined && (
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${theme.progressBar}`}
                  style={{ width: `${clampedProgress}%` }}
                />
              </div>
            )}

            {(description || onClick) && (
              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] font-semibold text-slate-500">
                <span className="truncate">{description}</span>
                {onClick && (
                  <ArrowUpRight
                    size={14}
                    className="shrink-0 text-slate-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-slate-700"
                  />
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );

  const baseClass = `group relative flex w-full flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${theme.hoverBorder}`;

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={`${baseClass} cursor-pointer`}>
        {content}
      </button>
    );
  }

  return <div className={baseClass}>{content}</div>;
};
