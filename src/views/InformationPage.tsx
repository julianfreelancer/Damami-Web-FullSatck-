import { useMemo, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { useNavigate } from '@/lib/router';
import SectionCard from '../components/SectionCard';
import { constitution } from '../data/constitution';
import { useLanguage } from '../contexts/LanguageContext';
import {
  ConstitutionFrame,
  ConstitutionHeader,
} from '../components/constitution/ConstitutionDesignSystem';

export default function InformationPage() {
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [accepted, setAccepted] = useState(false);

  const sections = useMemo(() => constitution, []);

  return (
    <div className="space-y-8">
      {/* Centralized Constitution Header */}
      <ConstitutionHeader
        title={t.constitutionTitle}
        subtitle={t.readCarefully}
        badge={t.officialInfo}
      />

       <section className="relative flex min-h-screen w-full items-center justify-center overflow-hidden">
      <img
        src="/damami-samaj.png"
        alt="Madhya Pradesh Damami Samaj Constitution 2011"
        className="
          h-screen
          w-auto
          max-w-full
          object-contain
        "
      />
    </section>

      {/* Section Divider in Centralized Theme Color */}
      <div className="my-6 flex items-center gap-3 text-xs font-black uppercase tracking-[.25em] text-primary">
        <div className="h-px flex-1 bg-primary/30" />
        <span>{t.constitutionProvisions}</span>
        <div className="h-px flex-1 bg-primary/30" />
      </div>

      {/* All Constitution Sections rendered on a single page */}
      <div className="space-y-8">
        {sections.map((section) => (
          <ConstitutionFrame key={section.id}>
            <SectionCard section={section} />
          </ConstitutionFrame>
        ))}
      </div>

      {/* Acceptance Section styled with Centralized Theme Tokens */}
      <section className="relative overflow-hidden rounded-2xl border-[2px] border-primary bg-parchment p-5 shadow-md sm:p-7">
        <div className="pointer-events-none absolute inset-[4px] rounded-xl border border-primary/40" />

        <div className="relative z-10 space-y-4">
          <h3 className="text-lg font-black text-primary sm:text-xl">
            {t.readAndAccepted}
          </h3>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 shadow-2xs transition hover:border-primary">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="peer sr-only"
            />

            <span
              className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border-2 transition ${
                accepted
                  ? 'border-primary bg-primary text-white'
                  : 'border-primary/50 bg-parchment text-transparent'
              }`}
            >
              <Check size={16} strokeWidth={3} />
            </span>

            <span className="text-xs sm:text-sm font-bold leading-6 text-text-body">
              {t.readAndAcceptedCheck}
            </span>
          </label>

          <div className="flex justify-end pt-2">
            <button
              disabled={!accepted}
              onClick={() => navigate('/form')}
              className={`inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm sm:text-base font-extrabold transition shadow-md ${
                accepted
                  ? 'bg-primary text-white hover:bg-primary-hover'
                  : 'cursor-not-allowed bg-slate-200 text-slate-400'
              }`}
            >
              {t.proceedToForm}
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
