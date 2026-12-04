import React from 'react';
import { CertificatesListView } from '../../../components/certificate/CertificatesListView';
import { useLanguage } from '../../../contexts/LanguageContext';

export const SuperAdminCertificatesPage: React.FC = () => {
  const { t } = useLanguage();

  return <CertificatesListView subtitle={t.superAdminCertificatesSubtitle} />;
};
