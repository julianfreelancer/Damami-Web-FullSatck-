import React, { useRef, useState } from 'react';
import { Award, Download, LockKeyhole, X } from 'lucide-react';
import { CertificateCard, type CertificateData } from './CertificateCard';
import { ResponsiveCertificateScaler } from './ResponsiveCertificateScaler';
import { executeCertificateDownload } from '../../utils/certificateDownload';
import { useLanguage } from '../../contexts/LanguageContext';

interface CertificatePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  certData: CertificateData;
  targetId?: string;
  isPaid: boolean;
  paymentStatus?: string;
  onDownloaded?: (downloadCount?: number) => void;
}

export const CertificatePreviewModal: React.FC<CertificatePreviewModalProps> = ({
  isOpen,
  onClose,
  certData,
  targetId,
  isPaid,
  paymentStatus,
  onDownloaded,
}) => {
  const { t } = useLanguage();
  const [downloading, setDownloading] = useState(false);
  const certificateRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const handleDownload = async () => {
    if (!certificateRef.current || downloading || !isPaid) return;
    setDownloading(true);
    try {
      await executeCertificateDownload({
        element: certificateRef.current,
        targetId,
        registrationId: certData.registration,
        onRecorded: onDownloaded,
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 sm:p-6 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl my-auto">
        <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-teal-50 text-teal-700 border border-teal-200">
              <Award size={18} />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                {t.certificateTitle}
              </h3>
              <p className="text-xs font-semibold text-slate-500">
                {certData.name} • {certData.registration}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-xl bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
            title={t.close}
          >
            <X size={18} />
          </button>
        </header>

        <div className="p-4 sm:p-6 space-y-4">
          {!isPaid && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-800">
              <LockKeyhole size={16} className="shrink-0" />
              <span>
                {paymentStatus === 'pending'
                  ? 'भुगतान सत्यापन लंबित है (Payment Pending) — सत्यापन के बाद प्रमाण-पत्र डाउनलोड सक्रिय होगा।'
                  : t.downloadLocked}
              </span>
            </div>
          )}

          <div className="w-full rounded-2xl bg-slate-200/70 p-2 sm:p-4">
            <ResponsiveCertificateScaler designWidth={900} maxWidth={1000}>
              <CertificateCard
                certificateRef={certificateRef}
                data={certData}
                t={t}
              />
            </ResponsiveCertificateScaler>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-extrabold text-slate-700 hover:bg-slate-100 transition"
            >
              {t.close}
            </button>
            <button
              type="button"
              disabled={!isPaid || downloading}
              onClick={handleDownload}
              className={`inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-2.5 text-sm font-black transition ${
                isPaid && !downloading
                  ? 'bg-primary text-white shadow-lg shadow-primary/20 hover:bg-primary-hover'
                  : 'cursor-not-allowed bg-slate-200 text-slate-400'
              }`}
            >
              {isPaid ? <Download size={17} /> : <LockKeyhole size={17} />}
              {downloading
                ? t.downloading
                : isPaid
                  ? t.downloadCertificate
                  : t.downloadLocked}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
