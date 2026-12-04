import React from 'react';

export const TABLE_CARD_CLASS = 'overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm';
export const TABLE_CLASS = 'w-full text-left text-sm';
export const THEAD_CLASS =
  'bg-slate-50/90 text-[11px] font-extrabold uppercase tracking-wider text-slate-600 border-b border-slate-200';
export const TH_CLASS = 'px-5 py-3.5 whitespace-nowrap';
export const TBODY_CLASS = 'divide-y divide-slate-100 font-medium';
export const TR_CLASS = 'hover:bg-slate-50/70 transition';
export const TD_CLASS = 'px-5 py-4';
export const REG_ID_TD_CLASS = 'px-5 py-4 font-mono text-xs font-bold text-teal-800 whitespace-nowrap';
export const ACTIONS_TD_CLASS = 'px-5 py-4 text-right whitespace-nowrap';

export type PillTone = 'emerald' | 'amber' | 'rose' | 'sky' | 'indigo' | 'teal' | 'purple' | 'slate';

const PILL_TONE_CLASSES: Record<PillTone, { badge: string; dot: string }> = {
  emerald: {
    badge: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    dot: 'bg-emerald-500',
  },
  amber: {
    badge: 'bg-amber-50 border-amber-200 text-amber-700',
    dot: 'bg-amber-500',
  },
  rose: {
    badge: 'bg-rose-50 border-rose-200 text-rose-700',
    dot: 'bg-rose-500',
  },
  sky: {
    badge: 'bg-sky-50 border-sky-200 text-sky-700',
    dot: 'bg-sky-500',
  },
  indigo: {
    badge: 'bg-indigo-50 border-indigo-200 text-indigo-700',
    dot: 'bg-indigo-500',
  },
  teal: {
    badge: 'bg-teal-50 border-teal-200 text-teal-700',
    dot: 'bg-teal-500',
  },
  purple: {
    badge: 'bg-purple-50 border-purple-200 text-purple-700',
    dot: 'bg-purple-500',
  },
  slate: {
    badge: 'bg-slate-50 border-slate-200 text-slate-700',
    dot: 'bg-slate-500',
  },
};

interface StatusPillProps {
  tone: PillTone;
  children: React.ReactNode;
  icon?: React.ReactNode;
  showDot?: boolean;
}

/**
 * Unified non-wrapping status pill badge used across all administrative tables.
 */
export const StatusPill: React.FC<StatusPillProps> = ({
  tone,
  children,
  icon,
  showDot = false,
}) => {
  const styles = PILL_TONE_CLASSES[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-bold ${styles.badge}`}
    >
      {icon || (showDot ? <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} /> : null)}
      <span>{children}</span>
    </span>
  );
};
