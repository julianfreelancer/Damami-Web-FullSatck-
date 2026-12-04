import React from 'react';
import { Download, FileCheck, Shield } from 'lucide-react';
import { CertificatesListView } from '../../../components/certificate/CertificatesListView';
import { useLanguage } from '../../../contexts/LanguageContext';

export const AdminCertificatesPage: React.FC = () => {
  const { t } = useLanguage();

  return (
    <CertificatesListView
      subtitle={t.adminCertificatesSubtitle}
      actionIcon={<Download size={14} />}
      downloadBadgeIcon={<FileCheck size={14} />}
      headerBadge={
        <div className="flex items-center gap-2 rounded-xl bg-sky-50 border border-sky-200 px-3 py-1.5 text-xs font-bold text-sky-800">
          <Shield size={14} />
          <span>{t.readOnlyAdmin}</span>
        </div>
      }
    />
  );
};
