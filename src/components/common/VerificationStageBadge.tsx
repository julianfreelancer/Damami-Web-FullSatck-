import React from 'react';
import { CheckCircle2, Clock, XCircle, ShieldCheck } from 'lucide-react';
import type { VerificationStage } from '../../types/user.types';
import { useLanguage } from '../../contexts/LanguageContext';

interface VerificationStageBadgeProps {
  stage?: VerificationStage;
  compact?: boolean;
}

export const VerificationStageBadge: React.FC<VerificationStageBadgeProps> = ({
  stage = 'TEHSIL_PENDING',
  compact = false,
}) => {
  const { t } = useLanguage();

  const config: Record<
    VerificationStage,
    { label: string; classes: string; icon: React.ReactNode }
  > = {
    TEHSIL_PENDING: {
      label: t.tehsilPending,
      classes: 'bg-amber-50 text-amber-800 border-amber-200',
      icon: <Clock size={compact ? 11 : 12} />,
    },
    DISTRICT_PENDING: {
      label: t.districtPending,
      classes: 'bg-sky-50 text-sky-800 border-sky-200',
      icon: <Clock size={compact ? 11 : 12} />,
    },
    SUPERADMIN_PENDING: {
      label: t.superAdminPending,
      classes: 'bg-indigo-50 text-indigo-800 border-indigo-200',
      icon: <ShieldCheck size={compact ? 11 : 12} />,
    },
    VERIFIED: {
      label: t.stageVerified,
      classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      icon: <CheckCircle2 size={compact ? 11 : 12} />,
    },
    REJECTED: {
      label: t.stageRejected,
      classes: 'bg-rose-50 text-rose-800 border-rose-200',
      icon: <XCircle size={compact ? 11 : 12} />,
    },
  };

  const current = config[stage] || config.TEHSIL_PENDING;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-extrabold whitespace-nowrap ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
      } ${current.classes}`}
    >
      {current.icon}
      <span>{current.label}</span>
    </span>
  );
};
