import React from 'react';
import { Award } from 'lucide-react';
import type { Translations } from '../../i18n/locales/en';

export interface CertificateData {
  name: string;
  father: string;
  caste: string;
  gotra: string;
  village: string;
  tehsil: string;
  district: string;
  registration: string;
  place: string;
  date: string;
}

interface CertificateCardProps {
  data: CertificateData;
  t: Translations;
  certificateRef?: React.Ref<HTMLDivElement>;
}

const PRIMARY = '#0f4c5c';
const PRIMARY_80 = 'rgba(15, 76, 92, 0.8)';
const PRIMARY_60 = 'rgba(15, 76, 92, 0.6)';
const PRIMARY_40 = 'rgba(15, 76, 92, 0.4)';
const PRIMARY_30 = 'rgba(15, 76, 92, 0.3)';
const PRIMARY_20 = 'rgba(15, 76, 92, 0.2)';
const PRIMARY_05 = 'rgba(15, 76, 92, 0.05)';
const PARCHMENT = '#fffdf7';
const TEXT_BODY = '#1e3842';
const OUTER_BORDER = '#cbd5e1';

export const CertificateCard: React.FC<CertificateCardProps> = ({
  data,
  t,
  certificateRef,
}) => {
  return (
    <div
      ref={certificateRef}
      className="certificate relative mx-auto w-full overflow-hidden"
      style={{
        aspectRatio: '1.414 / 1',
        maxWidth: '1123px',
        backgroundColor: '#ffffff',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
      }}
    >
      {/* Outer Frame */}
      <div
        className="pointer-events-none absolute inset-0 z-20"
        style={{ border: `1px solid ${OUTER_BORDER}` }}
      />

      {/* Inner Frame */}
      <div
        className="pointer-events-none absolute inset-[8px] z-20 sm:inset-[12px]"
        style={{ border: `1px solid ${PRIMARY_30}` }}
      />

      {/* Corner Decoration */}
      <div
        className="pointer-events-none absolute left-[14px] top-[14px] z-30 h-8 w-8 sm:left-[20px] sm:top-[20px] sm:h-10 sm:w-10"
        style={{ borderLeft: `2px solid ${PRIMARY_60}`, borderTop: `2px solid ${PRIMARY_60}` }}
      />
      <div
        className="pointer-events-none absolute right-[14px] top-[14px] z-30 h-8 w-8 sm:right-[20px] sm:top-[20px] sm:h-10 sm:w-10"
        style={{ borderRight: `2px solid ${PRIMARY_60}`, borderTop: `2px solid ${PRIMARY_60}` }}
      />
      <div
        className="pointer-events-none absolute bottom-[14px] left-[14px] z-30 h-8 w-8 sm:bottom-[20px] sm:left-[20px] sm:h-10 sm:w-10"
        style={{ borderBottom: `2px solid ${PRIMARY_60}`, borderLeft: `2px solid ${PRIMARY_60}` }}
      />
      <div
        className="pointer-events-none absolute bottom-[14px] right-[14px] z-30 h-8 w-8 sm:bottom-[20px] sm:right-[20px] sm:h-10 sm:w-10"
        style={{ borderBottom: `2px solid ${PRIMARY_60}`, borderRight: `2px solid ${PRIMARY_60}` }}
      />

      {/* Certificate Content */}
      <div className="absolute inset-0">
        <CertificateContent data={data} t={t} />
      </div>
    </div>
  );
};

export function CertificateContent({
  data,
  t,
}: {
  data: CertificateData;
  t: Translations;
}) {
  const d = data;

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between p-6 sm:p-10 md:p-12"
      style={{ backgroundColor: PARCHMENT, color: TEXT_BODY }}
    >
      {/* Outer Theme Double Border */}
      <div
        className="pointer-events-none absolute inset-3 rounded-sm"
        style={{ border: `4px solid ${PRIMARY_80}` }}
      />
      <div
        className="pointer-events-none absolute inset-5"
        style={{ border: `2px solid ${PRIMARY}` }}
      />
      <div
        className="pointer-events-none absolute inset-7"
        style={{ border: `1px solid ${PRIMARY_40}` }}
      />

      {/* Decorative Corner Ornaments */}
      <div
        className="pointer-events-none absolute left-5 top-5 h-12 w-12"
        style={{ borderBottom: `2px solid ${PRIMARY}`, borderRight: `2px solid ${PRIMARY}` }}
      />
      <div
        className="pointer-events-none absolute right-5 top-5 h-12 w-12"
        style={{ borderBottom: `2px solid ${PRIMARY}`, borderLeft: `2px solid ${PRIMARY}` }}
      />
      <div
        className="pointer-events-none absolute bottom-5 left-5 h-12 w-12"
        style={{ borderTop: `2px solid ${PRIMARY}`, borderRight: `2px solid ${PRIMARY}` }}
      />
      <div
        className="pointer-events-none absolute bottom-5 right-5 h-12 w-12"
        style={{ borderTop: `2px solid ${PRIMARY}`, borderLeft: `2px solid ${PRIMARY}` }}
      />

      {/* Watermark Emblem Background */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        style={{ opacity: 0.04 }}
      >
        <Award size={380} color={PRIMARY} />
      </div>

      {/* HEADER SECTION */}
      <header className="relative z-10 text-center">
        <div className="mx-auto mb-2 flex items-center justify-center gap-3">
          <div className="h-px w-16" style={{ backgroundColor: PRIMARY_60 }} />
          <Award size={32} color={PRIMARY} />
          <div className="h-px w-16" style={{ backgroundColor: PRIMARY_60 }} />
        </div>

        <h1
          className="text-2xl sm:text-4xl md:text-5xl font-black tracking-wide"
          style={{ color: PRIMARY }}
        >
          {t.certificateOrgName}
        </h1>

        <div className="mx-auto my-3 flex max-w-md items-center justify-center gap-2">
          <div
            className="h-0.5 flex-1"
            style={{
              backgroundImage: `linear-gradient(to right, rgba(15, 76, 92, 0), rgba(15, 76, 92, 0.5), ${PRIMARY})`,
            }}
          />
          <span className="text-sm font-bold" style={{ color: PRIMARY }}>
            ❖
          </span>
          <div
            className="h-0.5 flex-1"
            style={{
              backgroundImage: `linear-gradient(to left, rgba(15, 76, 92, 0), rgba(15, 76, 92, 0.5), ${PRIMARY})`,
            }}
          />
        </div>

        <h2
          className="text-lg sm:text-2xl md:text-3xl font-black tracking-tight"
          style={{ color: PRIMARY }}
        >
          {t.certificateDocHeading}
        </h2>
      </header>

      {/* BODY CONTENT */}
      <main
        className="relative z-10 my-auto py-4 px-2 sm:px-8 text-center text-sm sm:text-lg md:text-xl leading-relaxed font-medium"
        style={{ color: TEXT_BODY }}
      >
        <div className="space-y-3 max-w-4xl mx-auto">
          <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span>{t.certHonorable}</span>
            <strong
              className="font-extrabold px-2 py-0.5"
              style={{ color: PRIMARY, borderBottom: `2px solid ${PRIMARY_40}` }}
            >
              {d.name}
            </strong>

            <span>{t.certFatherOf}</span>
            <strong
              className="font-extrabold px-2 py-0.5"
              style={{ color: PRIMARY, borderBottom: `2px solid ${PRIMARY_40}` }}
            >
              {d.father}
            </strong>
          </p>

          <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <span>{t.certCaste}</span>
            <strong
              className="font-bold px-2"
              style={{ color: TEXT_BODY, borderBottom: `1px solid ${PRIMARY_30}` }}
            >
              {d.caste}
            </strong>

            <span>{t.certGotra}</span>
            <strong
              className="font-bold px-2"
              style={{ color: TEXT_BODY, borderBottom: `1px solid ${PRIMARY_30}` }}
            >
              {d.gotra}
            </strong>

            <span>{t.certResidentOf}</span>
            <strong
              className="font-bold px-2"
              style={{ color: TEXT_BODY, borderBottom: `1px solid ${PRIMARY_30}` }}
            >
              {d.village}
            </strong>

            <span>{t.certTehsil}</span>
            <strong
              className="font-bold px-2"
              style={{ color: TEXT_BODY, borderBottom: `1px solid ${PRIMARY_30}` }}
            >
              {d.tehsil}
            </strong>
          </p>

          <p className="flex flex-wrap items-center justify-center gap-x-2">
            <span>{t.certDistrict}</span>
            <strong
              className="font-bold px-2"
              style={{ color: TEXT_BODY, borderBottom: `1px solid ${PRIMARY_30}` }}
            >
              {d.district}
            </strong>
            <span>{t.certStateSuffix}</span>
          </p>

          <p className="pt-2 text-xs sm:text-base md:text-lg" style={{ color: TEXT_BODY }}>
            {t.certGrantText}
          </p>

          <p className="pt-1 text-sm sm:text-lg font-bold" style={{ color: PRIMARY }}>
            <span>{t.certRegNoLabel}</span>{' '}
            <span
              className="font-extrabold tracking-wider px-3 py-1 rounded-md"
              style={{
                backgroundColor: PARCHMENT,
                color: PRIMARY,
                border: `1px solid ${PRIMARY_30}`,
              }}
            >
              {d.registration}
            </span>
          </p>
        </div>
      </main>

      {/* FOOTER & SIGNATURES */}
      <footer
        className="relative z-10 pt-2"
        style={{ borderTop: `1px solid ${PRIMARY_20}` }}
      >
        <div className="flex items-end justify-between px-2 sm:px-8">
          {/* Place & Date */}
          <div
            className="text-left text-xs sm:text-sm font-semibold space-y-1"
            style={{ color: TEXT_BODY }}
          >
            <p>
              <span className="font-bold" style={{ color: PRIMARY }}>
                {t.certPlaceLabel}
              </span>{' '}
              {d.place}
            </p>
            <p>
              <span className="font-bold" style={{ color: PRIMARY }}>
                {t.certDateLabel}
              </span>{' '}
              {d.date}
            </p>
          </div>

          {/* Center Official Seal */}
          <div className="hidden sm:flex flex-col items-center">
            <div
              className="h-16 w-16 rounded-full flex items-center justify-center"
              style={{
                border: `2px dashed ${PRIMARY_80}`,
                backgroundColor: PRIMARY_05,
                color: PRIMARY,
              }}
            >
              <Award size={28} color={PRIMARY} />
            </div>
            <span
              className="mt-1 text-[10px] font-black uppercase tracking-wider"
              style={{ color: PRIMARY }}
            >
              {t.certOfficialStamp}
            </span>
          </div>

          {/* Officers Signatures */}
          <div
            className="flex items-center gap-8 sm:gap-16 text-center text-xs sm:text-sm font-black"
            style={{ color: PRIMARY }}
          >
            <div>
              <div className="h-8 mb-1" style={{ borderBottom: `1px solid ${PRIMARY_40}` }} />
              <p>{t.certSecretary}</p>
            </div>
            <div>
              <div className="h-8 mb-1" style={{ borderBottom: `1px solid ${PRIMARY_40}` }} />
              <p>{t.certPresident}</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
