import React from 'react';
import { ChevronLeft, ChevronRight, ShieldCheck } from 'lucide-react';

/* =========================================================
   1. CONSTITUTION CORNER (Centralized Theme: var(--primary))
========================================================= */
export function ConstitutionCorner({
  position,
  rotation = '',
}: {
  position: string;
  rotation?: string;
}) {
  return (
    <div
      className={`pointer-events-none absolute z-20 ${position} ${rotation}`}
    >
      <div className="relative h-14 w-14 sm:h-16 sm:w-16">
        {/* Outer corner */}
        <div className="absolute left-0 top-0 h-9 w-9 rounded-tl-xl border-l-[3px] border-t-[3px] border-primary sm:h-11 sm:w-11 sm:rounded-tl-2xl" />

        {/* Middle corner */}
        <div className="absolute left-[4px] top-[4px] h-7 w-7 rounded-tl-lg border-l-[2px] border-t-[2px] border-primary/70 sm:left-[5px] sm:top-[5px] sm:h-9 sm:w-9 sm:rounded-tl-xl" />

        {/* Inner corner */}
        <div className="absolute left-[8px] top-[8px] h-5 w-5 rounded-tl-md border-l border-t border-primary/40 sm:left-[9px] sm:top-[9px] sm:h-7 sm:w-7 sm:rounded-tl-lg" />

        {/* Diamond center ornament */}
        <div className="absolute left-[10px] top-[10px] grid h-4 w-4 rotate-45 place-items-center border border-primary bg-parchment sm:left-[11px] sm:top-[11px] sm:h-5 sm:w-5">
          <div className="h-1.5 w-1.5 border border-primary sm:h-2 sm:w-2" />
        </div>

        {/* Decorative curves */}
        <div className="absolute left-[20px] top-[3px] h-6 w-6 rounded-tl-full border-l border-t border-primary/60 sm:left-[22px] sm:top-[4px] sm:h-7 sm:w-7" />
        <div className="absolute left-[25px] top-[8px] h-5 w-5 rounded-tl-full border-l border-t border-primary/40 sm:left-[29px] sm:top-[10px] sm:h-6 sm:w-6" />

        {/* Small dot */}
        <div className="absolute left-[29px] top-[18px] h-1.5 w-1.5 rounded-full bg-primary sm:left-[32px] sm:top-[23px]" />
      </div>
    </div>
  );
}

/* =========================================================
   2. CONSTITUTION FRAME (Centralized Theme: var(--primary))
========================================================= */
export function ConstitutionFrame({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`relative rounded-2xl bg-parchment p-5 shadow-[0_8px_30px_rgba(15,76,92,0.06)] sm:p-8 ${className}`}
    >
      {/* Outer Border */}
      <div className="pointer-events-none absolute inset-0 rounded-2xl border-[3px] border-primary" />

      {/* Middle Border */}
      <div className="pointer-events-none absolute inset-[5px] rounded-xl border-[2px] border-primary/60" />

      {/* Inner Line */}
      <div className="pointer-events-none absolute inset-[9px] rounded-lg border border-primary/35" />

      {/* Top Center Ornament */}
      <div className="pointer-events-none absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-1/2">
        <div className="flex items-center gap-1">
          <span className="h-2 w-8 rotate-45 border-b border-primary sm:w-16" />
          <span className="grid h-7 w-7 rotate-45 place-items-center border-2 border-primary bg-parchment">
            <span className="h-2.5 w-2.5 border border-primary" />
          </span>
          <span className="h-2 w-8 -rotate-45 border-b border-primary sm:w-16" />
        </div>
      </div>

      {/* Bottom Center Ornament */}
      <div className="pointer-events-none absolute bottom-0 left-1/2 z-20 -translate-x-1/2 translate-y-1/2">
        <div className="flex items-center gap-1">
          <span className="h-2 w-8 -rotate-45 border-t border-primary sm:w-16" />
          <span className="grid h-7 w-7 rotate-45 place-items-center border-2 border-primary bg-parchment">
            <span className="h-2.5 w-2.5 border border-primary" />
          </span>
          <span className="h-2 w-8 rotate-45 border-t border-primary sm:w-16" />
        </div>
      </div>

      {/* 4 Corners */}
      <ConstitutionCorner position="left-2 top-2" />
      <ConstitutionCorner position="right-2 top-2" rotation="rotate-90" />
      <ConstitutionCorner position="left-2 bottom-2" rotation="-rotate-90" />
      <ConstitutionCorner position="right-2 bottom-2" rotation="rotate-180" />

      {/* Content Container */}
      <div className="relative z-10 px-2 py-2 sm:px-4 sm:py-4">{children}</div>
    </div>
  );
}

/* =========================================================
   3. CONSTITUTION HEADER (Centralized Theme: var(--primary))
========================================================= */
export function ConstitutionHeader({
  title,
  subtitle,
  badge,
}: {
  title: string;
  subtitle: string;
  badge?: string;
}) {
  return (
    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary-hover via-primary to-secondary px-6 py-8 text-white shadow-xl sm:px-10 sm:py-10">
      {/* Background glow */}
      <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-white/10 blur-2xl" />

      {/* Outer frame */}
      <div className="pointer-events-none absolute inset-0 rounded-2xl border-[3px] border-primary" />

      {/* Middle frame */}
      <div className="pointer-events-none absolute inset-[5px] rounded-xl border-[2px] border-white/30" />

      {/* Inner line */}
      <div className="pointer-events-none absolute inset-[9px] rounded-lg border border-white/20" />

      {/* Top center ornament */}
      <div className="pointer-events-none absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-1/2">
        <div className="flex items-center gap-1">
          <span className="h-2 w-8 rotate-45 border-b border-white/50 sm:w-16" />
          <span className="grid h-7 w-7 rotate-45 place-items-center border-2 border-white/60 bg-primary">
            <span className="h-2.5 w-2.5 border border-white/80" />
          </span>
          <span className="h-2 w-8 -rotate-45 border-b border-white/50 sm:w-16" />
        </div>
      </div>

      {/* Bottom center ornament */}
      <div className="pointer-events-none absolute bottom-0 left-1/2 z-20 -translate-x-1/2 translate-y-1/2">
        <div className="flex items-center gap-1">
          <span className="h-2 w-8 -rotate-45 border-t border-white/50 sm:w-16" />
          <span className="grid h-7 w-7 rotate-45 place-items-center border-2 border-white/60 bg-primary">
            <span className="h-2.5 w-2.5 border border-white/80" />
          </span>
          <span className="h-2 w-8 rotate-45 border-t border-white/50 sm:w-16" />
        </div>
      </div>

      {/* Decorative corners */}
      <ConstitutionCorner position="left-2 top-2" />
      <ConstitutionCorner position="right-2 top-2" rotation="rotate-90" />
      <ConstitutionCorner position="left-2 bottom-2" rotation="-rotate-90" />
      <ConstitutionCorner position="right-2 bottom-2" rotation="rotate-180" />

      {/* Header Content */}
      <div className="relative z-10 px-3 sm:px-6 text-center">
        {badge && (
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
            <ShieldCheck size={14} />
            {badge}
          </div>
        )}

        <h1 className="text-2xl font-black leading-tight tracking-tight sm:text-4xl text-white">
          {title}
        </h1>

        <p className="mt-2.5 mx-auto max-w-2xl text-xs sm:text-sm font-medium leading-6 text-white/90">
          {subtitle}
        </p>
      </div>
    </section>
  );
}

/* =========================================================
   4. CONSTITUTION TABLE (Centralized Theme: var(--primary))
========================================================= */
export function ConstitutionTable({
  headers,
  rows,
}: {
  headers: { label: string; width?: string; align?: 'left' | 'center' | 'right' }[];
  rows: { [key: string]: React.ReactNode }[];
}) {
  return (
    <div className="my-3 overflow-hidden rounded-xl border border-primary/35 bg-parchment">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b-2 border-primary bg-primary/10">
              {headers.map((h, idx) => (
                <th
                  key={idx}
                  className={`px-4 py-2.5 font-extrabold text-primary border-r border-primary/20 last:border-r-0 ${
                    h.align === 'center'
                      ? 'text-center'
                      : h.align === 'right'
                      ? 'text-right'
                      : 'text-left'
                  } ${h.width || ''}`}
                >
                  {h.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rIdx) => (
              <tr
                key={rIdx}
                className="border-b border-primary/15 transition hover:bg-primary/5 last:border-b-0 odd:bg-parchment even:bg-primary/[0.03]"
              >
                {headers.map((h, cIdx) => (
                  <td
                    key={cIdx}
                    className={`px-4 py-2.5 text-text-body border-r border-primary/10 last:border-r-0 ${
                      h.align === 'center'
                        ? 'text-center'
                        : h.align === 'right'
                        ? 'text-right'
                        : 'text-left'
                    }`}
                  >
                    {row[`col_${cIdx}`] ?? row[h.label] ?? '-'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* =========================================================
   5. CONSTITUTION PAGINATION (Centralized Theme: var(--primary))
========================================================= */
export function ConstitutionPagination({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  return (
    <div className="my-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/35 bg-primary/5 px-4 py-3 shadow-2xs">
      <div className="text-xs font-bold text-primary">
        Page <span className="text-primary font-black">{currentPage}</span> of{' '}
        <span className="text-primary font-black">{totalPages}</span>
      </div>

      <div className="flex items-center gap-1.5">
        {/* Previous Button */}
        <button
          type="button"
          disabled={currentPage === 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-primary/35 bg-parchment px-3 py-1.5 text-xs font-bold text-primary transition hover:bg-primary hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={14} />
          <span>Previous</span>
        </button>

        {/* Page numbers */}
        {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
          <button
            key={pageNum}
            type="button"
            onClick={() => onPageChange(pageNum)}
            className={`grid h-8 w-8 place-items-center rounded-lg text-xs font-black transition ${
              currentPage === pageNum
                ? 'bg-primary text-white shadow-2xs'
                : 'border border-primary/30 bg-parchment text-primary hover:bg-primary hover:text-white'
            }`}
          >
            {pageNum}
          </button>
        ))}

        {/* Next Button */}
        <button
          type="button"
          disabled={currentPage === totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-primary/35 bg-parchment px-3 py-1.5 text-xs font-bold text-primary transition hover:bg-primary hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>Next</span>
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
