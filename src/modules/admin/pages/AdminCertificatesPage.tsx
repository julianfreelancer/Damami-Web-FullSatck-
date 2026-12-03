import React, { useEffect, useState } from 'react';
import { Download, FileCheck, Shield } from 'lucide-react';
import { certificateApi, type CertificateRecord } from '../../../api/certificate.api';
import { LoadingState } from '../../../components/common/LoadingState';
import { EmptyState } from '../../../components/common/EmptyState';
import { useLanguage } from '../../../contexts/LanguageContext';
import { CertificatePreviewModal } from '../../../components/certificate/CertificatePreviewModal';
import { buildCertificateData } from '../../../utils/certificateDownload';

export const AdminCertificatesPage: React.FC = () => {
  const { t } = useLanguage();
  const [certs, setCerts] = useState<CertificateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCert, setSelectedCert] = useState<CertificateRecord | null>(null);

  useEffect(() => {
    certificateApi.getCertificates().then((res) => {
      setCerts(res);
      setLoading(false);
    });
  }, []);

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-black text-slate-900">{t.certificates}</h2>
          <p className="text-xs text-slate-500">{t.adminCertificatesSubtitle}</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-sky-50 border border-sky-200 px-3 py-1.5 text-xs font-bold text-sky-800">
          <Shield size={14} />
          <span>{t.readOnlyAdmin}</span>
        </div>
      </div>

      {certs.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-xs font-extrabold uppercase text-slate-800 border-b border-slate-300">
                <tr>
                  <th className="p-4">{t.regId}</th>
                  <th className="p-4">{t.name}</th>
                  <th className="p-4">{t.cityDistrict}</th>
                  <th className="p-4">{t.issuedDate}</th>
                  <th className="p-4 text-center">{t.downloadsCount}</th>
                  <th className="p-4 text-right">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {certs.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70 transition">
                    <td className="p-4 font-bold text-teal-800">{c.regId}</td>
                    <td className="p-4 font-bold text-slate-800">{c.userName}</td>
                    <td className="p-4 text-slate-600">{c.district}</td>
                    <td className="p-4 text-slate-600">{c.issuedDate}</td>
                    <td className="p-4 text-center">
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-xs font-black text-teal-700 border border-teal-200">
                        <FileCheck size={14} /> {c.downloadCount} {t.downloadsTimes}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedCert(c)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-teal-800 transition"
                      >
                        <Download size={14} />
                        {t.downloadCertificate}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedCert && (
        <CertificatePreviewModal
          isOpen={Boolean(selectedCert)}
          onClose={() => setSelectedCert(null)}
          certData={buildCertificateData(selectedCert)}
          targetId={selectedCert.id}
          isPaid={true}
          paymentStatus="paid"
          onDownloaded={(newCount) => {
            setCerts((prev) =>
              prev.map((item) =>
                item.id === selectedCert.id
                  ? { ...item, downloadCount: newCount ?? item.downloadCount + 1 }
                  : item,
              ),
            );
          }}
        />
      )}
    </div>
  );
};
