import React from 'react';
import type { Translations } from '../../i18n/locales/en';
import { SamajEmblem } from '../common/SamajEmblem';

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

const PRIMARY_DARK = '#0b3c49';
const PRIMARY = '#0f4c5c';
const SECONDARY = '#315d70';
const ACCENT_LINE = 'rgba(15, 76, 92, 0.45)';
const PARCHMENT = '#fffdf7';
const TEXT_BODY = '#1e3842';
const PILL_BG = '#f0f8fa';
const PILL_BORDER = 'rgba(15, 76, 92, 0.25)';
const REG_BG = '#f4efe2';
const REG_BORDER = 'rgba(15, 76, 92, 0.35)';

function CornerFlourish({
  positionStyle,
  transform,
}: {
  positionStyle: React.CSSProperties;
  transform?: string;
}) {
  return (
    <svg
      width="74"
      height="74"
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        position: 'absolute',
        pointerEvents: 'none',
        zIndex: 25,
        transform,
        ...positionStyle,
      }}
      aria-hidden="true"
    >
      <path
        d="M6 6H54C36 6 24 14 16 24C10 32 6 42 6 54V6Z"
        stroke="#0f4c5c"
        strokeWidth="1.6"
        fill="none"
      />
      <path
        d="M12 12C24 12 31 15 36 20C28 20 22 23 19 30C15 24 12 19 12 12Z"
        fill="#315d70"
        fillOpacity="0.22"
        stroke="#315d70"
        strokeWidth="1.2"
      />
      <path
        d="M6 6C20 10 27 17 31 31"
        stroke="#315d70"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="14" cy="14" r="2.6" fill="#0f4c5c" />
      <circle cx="42" cy="11" r="1.8" fill="#315d70" />
      <circle cx="11" cy="42" r="1.8" fill="#315d70" />
      <path
        d="M28 11C33 14 37 18 39 24M11 28C14 33 18 37 24 39"
        stroke="#315d70"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function DataPill({
  value,
  highlight = false,
}: {
  value: string;
  highlight?: boolean;
}) {
  return (
    <span
      style={{
        display: 'inline-block',
        backgroundColor: PILL_BG,
        border: `1px solid ${PILL_BORDER}`,
        borderRadius: '6px',
        padding: highlight ? '2px 14px' : '1px 11px',
        color: highlight ? PRIMARY : TEXT_BODY,
        fontWeight: highlight ? 800 : 700,
        lineHeight: 1.45,
        margin: '0 2px',
      }}
    >
      {value || '—'}
    </span>
  );
}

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
        boxShadow: '0 8px 28px rgba(15, 76, 92, 0.12)',
        borderRadius: '6px',
      }}
    >
      <CertificateContent data={data} t={t} />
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
      className="relative flex h-full w-full flex-col justify-between overflow-hidden"
      style={{
        backgroundColor: PARCHMENT,
        backgroundImage: 'radial-gradient(circle at 50% 42%, #ffffff 0%, #fffdf7 75%, #f4efe2 100%)',
        color: TEXT_BODY,
        padding: '28px 42px 26px',
      }}
    >
      {/* Triple Heritage Primary + Accent Frame */}
      <div
        className="pointer-events-none absolute inset-0 z-20"
        style={{ border: `4px solid ${PRIMARY}` }}
      />
      <div
        className="pointer-events-none absolute z-20"
        style={{ inset: '6px', border: `1.5px solid ${ACCENT_LINE}` }}
      />
      <div
        className="pointer-events-none absolute z-20"
        style={{ inset: '10px', border: `1px solid rgba(15, 76, 92, 0.4)` }}
      />

      {/* Four Corner Filigree Ornaments */}
      <CornerFlourish positionStyle={{ top: '12px', left: '12px' }} />
      <CornerFlourish positionStyle={{ top: '12px', right: '12px' }} transform="scaleX(-1)" />
      <CornerFlourish positionStyle={{ bottom: '12px', left: '12px' }} transform="scaleY(-1)" />
      <CornerFlourish positionStyle={{ bottom: '12px', right: '12px' }} transform="scale(-1, -1)" />

      {/* Bottom Sweeping Decorative Wave Accent */}
      <svg
        viewBox="0 0 1123 80"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          position: 'absolute',
          left: '10px',
          right: '10px',
          bottom: '10px',
          width: 'calc(100% - 20px)',
          height: '54px',
          pointerEvents: 'none',
          zIndex: 5,
        }}
        aria-hidden="true"
      >
        <path
          d="M0 14C115 54 250 70 430 78H0V14Z"
          fill="#0b3c49"
        />
        <path
          d="M0 28C110 60 235 73 400 80H0V28Z"
          fill="#0f4c5c"
        />
        <path
          d="M0 36C105 62 220 74 375 80H275C165 73 78 59 0 43V36Z"
          fill="#315d70"
        />
        <path
          d="M1123 14C1008 54 873 70 693 78H1123V14Z"
          fill="#0b3c49"
        />
        <path
          d="M1123 28C1013 60 888 73 723 80H1123V28Z"
          fill="#0f4c5c"
        />
        <path
          d="M1123 36C1018 62 903 74 748 80H848C958 73 1045 59 1123 43V36Z"
          fill="#315d70"
        />
      </svg>

      {/* Subtle Center Watermark Emblem */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        style={{ opacity: 0.04, zIndex: 1 }}
      >
        <SamajEmblem size={340} />
      </div>

      {/* HEADER SECTION */}
      <header className="relative z-10 text-center" style={{ paddingTop: '2px' }}>
        {/* Top Crest Emblem */}
        <div className="mx-auto mb-1 flex items-center justify-center">
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '9999px',
              backgroundColor: '#ffffff',
              border: `2px solid ${ACCENT_LINE}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(15, 76, 92, 0.14)',
            }}
          >
            <SamajEmblem size={44} />
          </div>
        </div>

        {/* Organization Name */}
        <h1
          style={{
            color: PRIMARY,
            fontSize: '36px',
            fontWeight: 900,
            lineHeight: 1.15,
            letterSpacing: '0.01em',
            margin: '2px 0 6px',
          }}
        >
          {t.certificateOrgName}
        </h1>

        {/* Tapered Ornamental Divider */}
        <div
          className="mx-auto flex items-center justify-center gap-2"
          style={{ maxWidth: '420px', marginBottom: '10px' }}
        >
          <div
            style={{
              height: '1.5px',
              flex: 1,
              backgroundImage: 'linear-gradient(to right, rgba(15, 76, 92, 0), #0f4c5c)',
            }}
          />
          <svg width="26" height="12" viewBox="0 0 26 12" fill="none" aria-hidden="true">
            <path d="M13 1L17 6L13 11L9 6L13 1Z" fill="#0f4c5c" />
            <circle cx="4" cy="6" r="1.8" fill="#315d70" />
            <circle cx="22" cy="6" r="1.8" fill="#315d70" />
          </svg>
          <div
            style={{
              height: '1.5px',
              flex: 1,
              backgroundImage: 'linear-gradient(to left, rgba(15, 76, 92, 0), #0f4c5c)',
            }}
          />
        </div>

        {/* Ribbon Banner Heading */}
        <div className="mx-auto flex items-center justify-center">
          <div
            className="relative inline-flex items-center justify-center"
            style={{ minWidth: '420px', maxWidth: '90%' }}
          >
            {/* Left Ribbon Tail */}
            <svg
              width="26"
              height="38"
              viewBox="0 0 26 38"
              fill="none"
              style={{ marginRight: '-2px', flexShrink: 0 }}
              aria-hidden="true"
            >
              <path d="M0 2H26V36H0L10 19L0 2Z" fill="#315d70" />
              <path d="M18 2H26V36H18V2Z" fill="#244755" />
            </svg>

            <div
              style={{
                background: 'linear-gradient(90deg, #0b3c49 0%, #0f4c5c 50%, #0b3c49 100%)',
                borderTop: `2px solid ${SECONDARY}`,
                borderBottom: `2px solid ${SECONDARY}`,
                padding: '6px 34px',
                color: '#ffffff',
                fontSize: '21px',
                fontWeight: 900,
                letterSpacing: '0.02em',
                lineHeight: 1.25,
                whiteSpace: 'nowrap',
              }}
            >
              {t.certificateDocHeading}
            </div>

            {/* Right Ribbon Tail */}
            <svg
              width="26"
              height="38"
              viewBox="0 0 26 38"
              fill="none"
              style={{ marginLeft: '-2px', flexShrink: 0 }}
              aria-hidden="true"
            >
              <path d="M26 2H0V36H26L16 19L26 2Z" fill="#315d70" />
              <path d="M8 2H0V36H8V2Z" fill="#244755" />
            </svg>
          </div>
        </div>
      </header>

      {/* BODY CONTENT */}
      <main
        className="relative z-10 my-auto text-center"
        style={{
          color: TEXT_BODY,
          fontSize: '17px',
          fontWeight: 600,
          lineHeight: 1.85,
          padding: '6px 26px',
        }}
      >
        <div className="mx-auto space-y-2.5" style={{ maxWidth: '880px' }}>
          <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span>{t.certHonorable}</span>
            <DataPill value={d.name} highlight />
            <span>{t.certFatherOf}</span>
            <DataPill value={d.father} highlight />
          </p>

          <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span>{t.certCaste}</span>
            <DataPill value={d.caste} />
            <span>{t.certGotra}</span>
            <DataPill value={d.gotra} />
            <span>{t.certResidentOf}</span>
            <DataPill value={d.village} />
            <span>{t.certTehsil}</span>
            <DataPill value={d.tehsil} />
          </p>

          <p className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
            <span>{t.certDistrict}</span>
            <DataPill value={d.district} />
            <span>{t.certStateSuffix}</span>
          </p>

          <p
            style={{
              color: TEXT_BODY,
              fontSize: '16px',
              fontWeight: 600,
              paddingTop: '4px',
            }}
          >
            {t.certGrantText}
          </p>

          {/* Registration Number Badge */}
          <div style={{ paddingTop: '6px' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '10px',
                backgroundColor: REG_BG,
                border: `1.5px solid ${REG_BORDER}`,
                borderRadius: '10px',
                padding: '6px 20px',
                color: PRIMARY_DARK,
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="4" y="3" width="16" height="18" rx="2.5" stroke="#0f4c5c" strokeWidth="2" />
                <path d="M8 8H16M8 12H16M8 16H12" stroke="#0f4c5c" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span style={{ fontSize: '15px', fontWeight: 700, color: SECONDARY }}>
                {t.certRegNoLabel}
              </span>
              <span
                style={{
                  fontSize: '18px',
                  fontWeight: 900,
                  letterSpacing: '0.04em',
                  color: PRIMARY_DARK,
                }}
              >
                {d.registration}
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* FOOTER & SIGNATURES */}
      <footer
        className="relative z-10"
        style={{
          padding: '8px 36px 20px',
        }}
      >
        <div className="flex items-end justify-between gap-4">
          {/* Place & Date */}
          <div
            className="text-left space-y-1.5"
            style={{
              color: TEXT_BODY,
              fontSize: '14px',
              fontWeight: 700,
              minWidth: '190px',
            }}
          >
            <div className="flex items-center gap-2">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M12 21C12 21 18 14.5 18 9.5C18 6.18629 15.3137 3.5 12 3.5C8.68629 3.5 6 6.18629 6 9.5C6 14.5 12 21 12 21Z"
                  stroke="#0f4c5c"
                  strokeWidth="2.1"
                />
                <circle cx="12" cy="9.5" r="2.2" fill="#0f4c5c" />
              </svg>
              <span style={{ color: PRIMARY, fontWeight: 800 }}>{t.certPlaceLabel}</span>
              <span>{d.place}</span>
            </div>

            <div className="flex items-center gap-2">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="3" y="5" width="18" height="16" rx="2.5" stroke="#0f4c5c" strokeWidth="2" />
                <path d="M8 3V7M16 3V7M3 10H21" stroke="#0f4c5c" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span style={{ color: PRIMARY, fontWeight: 800 }}>{t.certDateLabel}</span>
              <span>{d.date}</span>
            </div>
          </div>

          {/* Center Official Seal */}
          <div className="flex flex-col items-center">
            <div
              style={{
                width: '62px',
                height: '62px',
                borderRadius: '9999px',
                border: `2px solid ${PRIMARY}`,
                backgroundColor: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '3px',
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: '9999px',
                  border: `1.2px solid ${ACCENT_LINE}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: PILL_BG,
                }}
              >
                <SamajEmblem size={36} />
              </div>
            </div>
            <span
              style={{
                marginTop: '4px',
                fontSize: '11px',
                fontWeight: 800,
                color: PRIMARY,
                letterSpacing: '0.02em',
                whiteSpace: 'nowrap',
              }}
            >
              {t.certOfficialStamp}
            </span>
          </div>

          {/* Officers Signatures */}
          <div
            className="flex items-end gap-10 text-center"
            style={{
              color: PRIMARY,
              fontSize: '14px',
              fontWeight: 800,
              minWidth: '210px',
              justifyContent: 'flex-end',
            }}
          >
            <div style={{ minWidth: '88px' }}>
              <div
                style={{
                  height: '28px',
                  marginBottom: '5px',
                  borderBottom: `1.5px solid rgba(15, 76, 92, 0.45)`,
                }}
              />
              <p>{t.certSecretary}</p>
            </div>
            <div style={{ minWidth: '88px' }}>
              <div
                style={{
                  height: '28px',
                  marginBottom: '5px',
                  borderBottom: `1.5px solid rgba(15, 76, 92, 0.45)`,
                }}
              />
              <p>{t.certPresident}</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
