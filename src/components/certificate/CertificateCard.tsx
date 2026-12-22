import React from 'react';
import type { Translations } from '../../i18n/locales/en';
import { hi } from '../../i18n/locales/hi';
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
  t?: Translations;
  certificateRef?: React.Ref<HTMLDivElement>;
}

const PRIMARY_DARK = '#0b3c49';
const PRIMARY = '#0f4c5c';
const SECONDARY = '#315d70';
const ACCENT_LINE = 'rgba(15, 76, 92, 0.45)';
const PARCHMENT = '#fffdf7';
const TEXT_BODY = '#1e3842';
const PILL_BG = '#f0f8fa';
const PILL_BORDER = 'rgba(15, 76, 92, 0.28)';
const REG_BG = '#f4efe2';
const REG_BORDER = 'rgba(15, 76, 92, 0.35)';

/**
 * Computes explicit coordinates for each corner flourish without CSS or SVG transforms
 * so html2canvas v1.4 renders all 4 corners reliably.
 */
function CornerFlourish({
  corner,
  positionStyle,
}: {
  corner: 'tl' | 'tr' | 'bl' | 'br';
  positionStyle: React.CSSProperties;
}) {
  const flipX = corner === 'tr' || corner === 'br';
  const flipY = corner === 'bl' || corner === 'br';
  const px = (x: number) => (flipX ? 80 - x : x);
  const py = (y: number) => (flipY ? 80 - y : y);

  return (
    <svg
      width="72"
      height="72"
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{
        position: 'absolute',
        pointerEvents: 'none',
        zIndex: 25,
        display: 'block',
        ...positionStyle,
      }}
      aria-hidden="true"
    >
      <path
        d={`M${px(6)} ${py(6)} H${px(54)} C${px(36)} ${py(6)} ${px(24)} ${py(14)} ${px(16)} ${py(24)} C${px(10)} ${py(32)} ${px(6)} ${py(42)} ${px(6)} ${py(54)} Z`}
        stroke="#0f4c5c"
        strokeWidth="1.6"
        fill="none"
      />
      <path
        d={`M${px(12)} ${py(12)} C${px(24)} ${py(12)} ${px(31)} ${py(15)} ${px(36)} ${py(20)} C${px(28)} ${py(20)} ${px(22)} ${py(23)} ${px(19)} ${py(30)} C${px(15)} ${py(24)} ${px(12)} ${py(19)} ${px(12)} ${py(12)} Z`}
        fill="#315d70"
        fillOpacity="0.22"
        stroke="#315d70"
        strokeWidth="1.2"
      />
      <path
        d={`M${px(6)} ${py(6)} C${px(20)} ${py(10)} ${px(27)} ${py(17)} ${px(31)} ${py(31)}`}
        stroke="#315d70"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx={px(14)} cy={py(14)} r="2.6" fill="#0f4c5c" />
      <circle cx={px(42)} cy={py(11)} r="1.8" fill="#315d70" />
      <circle cx={px(11)} cy={py(42)} r="1.8" fill="#315d70" />
      <path
        d={`M${px(28)} ${py(11)} C${px(33)} ${py(14)} ${px(37)} ${py(18)} ${px(39)} ${py(24)} M${px(11)} ${py(28)} C${px(14)} ${py(33)} ${px(18)} ${py(37)} ${px(24)} ${py(39)}`}
        stroke="#315d70"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function LabelText({ children }: { children: React.ReactNode }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        height: '38px',
        lineHeight: 1,
        verticalAlign: 'middle',
      }}
    >
      {children}
    </span>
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
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '38px',
        backgroundColor: PILL_BG,
        border: `1px solid ${PILL_BORDER}`,
        borderRadius: '7px',
        padding: highlight ? '0 16px' : '0 14px',
        color: highlight ? PRIMARY : TEXT_BODY,
        fontWeight: highlight ? 800 : 700,
        lineHeight: 1,
        verticalAlign: 'middle',
      }}
    >
      {value || '—'}
    </span>
  );
}

export const CertificateCard: React.FC<CertificateCardProps> = ({
  data,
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
      <CertificateContent data={data} />
    </div>
  );
};

export function CertificateContent({
  data,
}: {
  data: CertificateData;
  t?: Translations;
}) {
  const d = data;
  // Certificates are always generated in Hindi regardless of the active UI language
  const t = hi;

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden"
      style={{
        backgroundColor: PARCHMENT,
        backgroundImage: 'radial-gradient(circle at 50% 42%, #ffffff 0%, #fffdf7 75%, #f4efe2 100%)',
        color: TEXT_BODY,
        padding: '22px 40px 22px',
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

      {/* Four Corner Filigree Ornaments (Zero transforms for html2canvas) */}
      <CornerFlourish corner="tl" positionStyle={{ top: '12px', left: '12px' }} />
      <CornerFlourish corner="tr" positionStyle={{ top: '12px', right: '12px' }} />
      <CornerFlourish corner="bl" positionStyle={{ bottom: '12px', left: '12px' }} />
      <CornerFlourish corner="br" positionStyle={{ bottom: '12px', right: '12px' }} />

      {/* Bottom Sweeping Decorative Wave Accent (Explicit height for html2canvas) */}
      <div
        className="pointer-events-none absolute overflow-hidden"
        style={{ inset: '10px', zIndex: 5 }}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1103 50"
          width="1103"
          height="50"
          xmlns="http://www.w3.org/2000/svg"
          style={{
            position: 'absolute',
            left: 0,
            bottom: 0,
            width: '100%',
            height: '50px',
            display: 'block',
          }}
        >
          <path d="M0 8C115 34 245 44 420 50H0V8Z" fill="#0b3c49" />
          <path d="M0 18C110 38 230 46 390 50H0V18Z" fill="#0f4c5c" />
          <path d="M0 24C105 40 215 47 365 50H265C160 45 75 37 0 28V24Z" fill="#315d70" />
          <path d="M1103 8C988 34 858 44 683 50H1103V8Z" fill="#0b3c49" />
          <path d="M1103 18C993 38 873 46 713 50H1103V18Z" fill="#0f4c5c" />
          <path d="M1103 24C998 40 888 47 738 50H838C943 45 1028 37 1103 28V24Z" fill="#315d70" />
        </svg>
      </div>

      {/* Subtle Center Watermark Emblem */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
        style={{ opacity: 0.04, zIndex: 1 }}
      >
        <SamajEmblem size={320} />
      </div>

      {/* HEADER SECTION */}
      <header className="relative z-10 text-center">
        {/* Top Crest Emblem */}
        <div className="mx-auto mb-2 flex items-center justify-center">
          <div
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '9999px',
              backgroundColor: '#ffffff',
              border: `2px solid ${ACCENT_LINE}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <SamajEmblem size={50} />
          </div>
        </div>

        {/* Organization Name */}
        <h1
          style={{
            color: PRIMARY,
            fontSize: '44px',
            fontWeight: 900,
            lineHeight: 1.25,
            letterSpacing: '0.01em',
            margin: '0 0 4px',
          }}
        >
          {t.certificateOrgName}
        </h1>

        {/* Organization Registration Number */}
        <p
          style={{
            color: SECONDARY,
            fontSize: '17px',
            fontWeight: 800,
            letterSpacing: '0.03em',
            lineHeight: 1.2,
            margin: '0 0 10px',
          }}
        >
          {t.certOrgRegNo}
        </p>

        {/* Tapered Ornamental Divider */}
        <div
          className="mx-auto flex items-center justify-center gap-2"
          style={{ maxWidth: '420px', marginBottom: '12px' }}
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
          <div className="flex items-center justify-center">
            <svg
              width="28"
              height="48"
              viewBox="0 0 24 40"
              fill="none"
              style={{ flexShrink: 0, display: 'block' }}
              aria-hidden="true"
            >
              <path d="M0 0H24V40H0L9 20L0 0Z" fill="#315d70" />
              <path d="M17 0H24V40H17V0Z" fill="#244755" />
            </svg>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '48px',
                background: 'linear-gradient(90deg, #0b3c49 0%, #0f4c5c 50%, #0b3c49 100%)',
                borderTop: `2px solid ${SECONDARY}`,
                borderBottom: `2px solid ${SECONDARY}`,
                padding: '0 40px',
                color: '#ffffff',
                fontSize: '24px',
                fontWeight: 900,
                letterSpacing: '0.02em',
                lineHeight: 1,
                whiteSpace: 'nowrap',
              }}
            >
              {t.certificateDocHeading}
            </div>

            <svg
              width="28"
              height="48"
              viewBox="0 0 24 40"
              fill="none"
              style={{ flexShrink: 0, display: 'block' }}
              aria-hidden="true"
            >
              <path d="M24 0H0V40H24L15 20L24 0Z" fill="#315d70" />
              <path d="M7 0H0V40H7V0Z" fill="#244755" />
            </svg>
          </div>
        </div>
      </header>

      {/* BODY CONTENT */}
      <main
        className="relative z-10 my-auto text-center"
        style={{
          color: TEXT_BODY,
          fontSize: '21px',
          fontWeight: 600,
          padding: '8px 16px',
        }}
      >
        <div className="mx-auto space-y-4" style={{ maxWidth: '940px' }}>
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-2">
            <LabelText>{t.certHonorable}</LabelText>
            <DataPill value={d.name} highlight />
            <LabelText>{t.certFatherOf}</LabelText>
            <DataPill value={d.father} highlight />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-2">
            <LabelText>{t.certCaste}</LabelText>
            <DataPill value={d.caste} />
            <LabelText>{t.certGotra}</LabelText>
            <DataPill value={d.gotra} />
            <LabelText>{t.certResidentOf}</LabelText>
            <DataPill value={d.village} />
            <LabelText>{t.certTehsil}</LabelText>
            <DataPill value={d.tehsil} />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-2">
            <LabelText>{t.certDistrict}</LabelText>
            <DataPill value={d.district} />
            <LabelText>{t.certStateSuffix}</LabelText>
          </div>

          <p
            style={{
              color: TEXT_BODY,
              fontSize: '19px',
              fontWeight: 600,
              lineHeight: 1.5,
              paddingTop: '4px',
              margin: 0,
            }}
          >
            {t.certGrantText}
          </p>

          {/* Registration Number Badge */}
          <div className="flex justify-center pt-2">
            <div
              className="inline-flex items-center justify-center gap-3"
              style={{
                height: '46px',
                backgroundColor: REG_BG,
                border: `1.5px solid ${REG_BORDER}`,
                borderRadius: '10px',
                padding: '0 28px',
                lineHeight: 1,
              }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <rect x="4" y="3" width="16" height="18" rx="2.5" stroke="#0f4c5c" strokeWidth="2" />
                <path d="M8 8H16M8 12H16M8 16H12" stroke="#0f4c5c" strokeWidth="2" strokeLinecap="round" />
              </svg>
              <span style={{ fontSize: '18px', fontWeight: 700, color: SECONDARY, lineHeight: 1 }}>
                {t.certRegNoLabel}
              </span>
              <span
                style={{
                  fontSize: '21px',
                  fontWeight: 900,
                  letterSpacing: '0.04em',
                  color: PRIMARY_DARK,
                  lineHeight: 1,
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
          padding: '4px 34px 20px',
        }}
      >
        <div className="flex items-end justify-between gap-4">
          {/* Place & Date */}
          <div
            className="text-left space-y-2"
            style={{
              color: TEXT_BODY,
              fontSize: '17px',
              fontWeight: 700,
              lineHeight: 1.35,
              minWidth: '210px',
            }}
          >
            <div className="flex items-center gap-2">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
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
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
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
                width: '72px',
                height: '72px',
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
                <SamajEmblem size={42} />
              </div>
            </div>
            <span
              style={{
                marginTop: '4px',
                fontSize: '13px',
                fontWeight: 800,
                color: PRIMARY,
                letterSpacing: '0.02em',
                whiteSpace: 'nowrap',
                lineHeight: 1.2,
              }}
            >
              {t.certOfficialStamp}
            </span>
          </div>

          {/* Officers Signatures */}
          <div
            className="flex items-end gap-12 text-center"
            style={{
              color: PRIMARY,
              fontSize: '17px',
              fontWeight: 800,
              lineHeight: 1.3,
              minWidth: '240px',
              justifyContent: 'flex-end',
            }}
          >
            <div style={{ minWidth: '125px' }}>
              <div
                style={{
                  height: '48px',
                  marginBottom: '5px',
                  borderBottom: `1.5px solid rgba(15, 76, 92, 0.45)`,
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  paddingBottom: '2px',
                }}
              >
                <img
                  src="/sachiv.png"
                  alt={t.certSecretary}
                  style={{
                    maxHeight: '44px',
                    maxWidth: '120px',
                    width: 'auto',
                    height: 'auto',
                    objectFit: 'contain',
                    display: 'block',
                  }}
                />
              </div>
              <p style={{ margin: 0 }}>{t.certSecretary}</p>
            </div>
            <div style={{ minWidth: '125px' }}>
              <div
                style={{
                  height: '48px',
                  marginBottom: '5px',
                  borderBottom: `1.5px solid rgba(15, 76, 92, 0.45)`,
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  paddingBottom: '2px',
                }}
              >
                <img
                  src="/adhiyach.png"
                  alt={t.certPresident}
                  style={{
                    maxHeight: '44px',
                    maxWidth: '120px',
                    width: 'auto',
                    height: 'auto',
                    objectFit: 'contain',
                    display: 'block',
                  }}
                />
              </div>
              <p style={{ margin: 0 }}>{t.certPresident}</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
