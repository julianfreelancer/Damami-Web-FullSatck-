import { BookOpen } from 'lucide-react';
import type { Section } from '../data/constitution';
import { ConstitutionTable } from './constitution/ConstitutionDesignSystem';

export default function SectionCard({ section }: { section: Section }) {
  const tableHeaders = [
    { label: 'पद का नाम', align: 'left' as const },
    { label: 'पदों की संख्या', align: 'center' as const, width: 'w-36' },
  ];

  const tableRows = section.rows
    ? section.rows.map((r) => ({
        col_0: <span className="font-medium text-text-body">{r.name}</span>,
        col_1: <span className="font-bold text-primary">{r.count}</span>,
      }))
    : [];

  return (
    <article
      id={`section-${section.id}`}
      className="scroll-mt-28 space-y-4"
    >
      {/* Level 1: Main Section Heading */}
      <div className="flex items-start gap-3 border-b-2 border-primary/30 pb-3">
        <div className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary text-white shadow-2xs">
          <BookOpen size={18} />
        </div>
        <h2 className="text-xl font-black leading-snug tracking-tight text-primary sm:text-2xl">
          {section.title}
        </h2>
      </div>

      {/* Paragraphs: Section Headings vs Body Text in Centralized Theme */}
      {section.content && (
        <div className="space-y-2.5">
          {section.content.map((p, i) => {
            const isSectionHeading =
              /^(\d+\.|\([क-ह]\)|भाग|अधिवेशन|अभिलेख|सदस्यता|उद्देश्य|कार्यालय|समाज का वर्ष|धन का निक्षेपण|शक्ति पर प्रतिबंध|वार्षिक महासभा|मताधिकार|सभापतित्व)/.test(
                p,
              );

            if (isSectionHeading) {
              return (
                <h3
                  key={i}
                  className="mt-3.5 text-base sm:text-lg font-bold text-primary tracking-wide"
                >
                  {p}
                </h3>
              );
            }

            return (
              <p
                key={i}
                className="text-sm sm:text-[15px] font-normal leading-7 text-text-body pl-1"
              >
                {p}
              </p>
            );
          })}
        </div>
      )}

      {/* Table */}
      {section.rows && (
        <ConstitutionTable headers={tableHeaders} rows={tableRows} />
      )}

      {/* Bullets */}
      {section.bullets && (
        <ul className="space-y-2 text-sm sm:text-[15px] leading-7 text-text-body">
          {section.bullets.map((b, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="mt-2 h-2 w-2 shrink-0 rotate-45 border border-primary bg-primary" />
              <span className="font-normal text-text-body">{b}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Note */}
      {section.note && (
        <div className="rounded-xl border border-primary/35 bg-primary/5 px-4 py-3 text-xs sm:text-sm font-semibold leading-6 text-primary">
          {section.note}
        </div>
      )}
    </article>
  );
}
