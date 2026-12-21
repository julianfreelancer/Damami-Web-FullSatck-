import React from 'react';
import {
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  Building2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { UserRecord, VerificationStepInfo } from '../../types/user.types';
import { useLanguage } from '../../contexts/LanguageContext';

interface VerificationTimelineProps {
  user: Pick<
    UserRecord,
    | 'registrationDate'
    | 'verificationStage'
    | 'tehsilVerification'
    | 'districtVerification'
    | 'superAdminVerification'
    | 'tehsil'
    | 'district'
  >;
}

const formatDate = (iso?: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const VerificationTimeline: React.FC<VerificationTimelineProps> = ({ user }) => {
  const { language } = useLanguage();
  const isHi = language === 'hi';

  const stage = user.verificationStage || 'TEHSIL_PENDING';

  const steps: Array<{
    key: string;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    status: 'VERIFIED' | 'PENDING' | 'REJECTED' | 'WAITING';
    info?: VerificationStepInfo;
    dateFallback?: string;
  }> = [
    {
      key: 'submitted',
      title: isHi ? 'आवेदन सबमिट' : 'Form Submitted',
      subtitle: isHi ? 'सदस्य आवेदन दर्ज' : 'Application received',
      icon: <FileText size={16} />,
      status: 'VERIFIED',
      dateFallback: user.registrationDate,
    },
    {
      key: 'tehsil',
      title: isHi ? 'तहसील सत्यापन' : 'Tehsil Admin Verification',
      subtitle: user.tehsil ? `${user.tehsil}` : isHi ? 'तहसील स्तर' : 'Tehsil Level',
      icon: <MapPin size={16} />,
      status:
        user.tehsilVerification?.status === 'VERIFIED' ||
        user.tehsilVerification?.status === 'REJECTED'
          ? user.tehsilVerification.status
          : stage === 'DISTRICT_PENDING' ||
              stage === 'SUPERADMIN_PENDING' ||
              stage === 'VERIFIED'
            ? 'VERIFIED'
            : stage === 'TEHSIL_PENDING'
              ? 'PENDING'
              : 'WAITING',
      info: user.tehsilVerification,
    },
    {
      key: 'district',
      title: isHi ? 'जिला सत्यापन' : 'District Admin Verification',
      subtitle: user.district ? `${user.district}` : isHi ? 'जिला स्तर' : 'District Level',
      icon: <Building2 size={16} />,
      status:
        user.districtVerification?.status === 'VERIFIED' ||
        user.districtVerification?.status === 'REJECTED'
          ? user.districtVerification.status
          : stage === 'SUPERADMIN_PENDING' || stage === 'VERIFIED'
            ? 'VERIFIED'
            : stage === 'DISTRICT_PENDING'
              ? 'PENDING'
              : 'WAITING',
      info: user.districtVerification,
    },
    {
      key: 'superadmin',
      title: isHi ? 'सुपर एडमिन अंतिम स्वीकृति' : 'Super Admin Final Approval',
      subtitle: isHi ? 'प्रदेश / केंद्रीय स्तर' : 'Final Authority',
      icon: <ShieldCheck size={16} />,
      status:
        user.superAdminVerification?.status === 'VERIFIED' ||
        user.superAdminVerification?.status === 'REJECTED'
          ? user.superAdminVerification.status
          : stage === 'VERIFIED'
            ? 'VERIFIED'
            : stage === 'SUPERADMIN_PENDING'
              ? 'PENDING'
              : 'WAITING',
      info: user.superAdminVerification,
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((step, idx) => {
        const isDone = step.status === 'VERIFIED';
        const isRejected = step.status === 'REJECTED';
        const isCurrent = step.status === 'PENDING';

        const cardStyle = isDone
          ? 'border-emerald-200 bg-emerald-50/60'
          : isRejected
            ? 'border-rose-200 bg-rose-50/70'
            : isCurrent
              ? 'border-amber-300 bg-amber-50/70 ring-2 ring-amber-200/60'
              : 'border-slate-200 bg-slate-50/70 opacity-75';

        const badgeStyle = isDone
          ? 'bg-emerald-600 text-white'
          : isRejected
            ? 'bg-rose-600 text-white'
            : isCurrent
              ? 'bg-amber-500 text-white'
              : 'bg-slate-300 text-slate-700';

        const statusText = isDone
          ? isHi
            ? 'सत्यापित'
            : 'Verified'
          : isRejected
            ? isHi
              ? 'अस्वीकृत'
              : 'Rejected'
            : isCurrent
              ? isHi
                ? 'प्रक्रियाधीन'
                : 'In Review'
              : isHi
                ? 'प्रतीक्षित'
                : 'Waiting';

        return (
          <div
            key={step.key}
            className={`relative flex flex-col justify-between rounded-2xl border p-4 transition ${cardStyle}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${badgeStyle}`}>
                  {isDone ? (
                    <CheckCircle2 size={16} />
                  ) : isRejected ? (
                    <XCircle size={16} />
                  ) : isCurrent ? (
                    <Clock size={16} />
                  ) : (
                    step.icon
                  )}
                </div>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    {isHi ? `चरण ${idx + 1}` : `Step ${idx + 1}`}
                  </p>
                  <p className="text-xs font-black text-slate-900">{step.title}</p>
                </div>
              </div>

              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                  isDone
                    ? 'bg-emerald-100 text-emerald-800'
                    : isRejected
                      ? 'bg-rose-100 text-rose-800'
                      : isCurrent
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-200 text-slate-600'
                }`}
              >
                {statusText}
              </span>
            </div>

            <div className="mt-3 space-y-1 border-t border-slate-200/70 pt-2.5 text-[11px]">
              <p className="font-semibold text-slate-600 truncate">{step.subtitle}</p>
              {step.info?.verifiedByName && (
                <p className="font-bold text-slate-800 truncate">
                  {isHi ? 'द्वारा:' : 'By:'} {step.info.verifiedByName}
                </p>
              )}
              {(step.info?.verifiedAt || step.dateFallback) && (
                <p className="text-[10px] font-semibold text-slate-500">
                  {formatDate(step.info?.verifiedAt || step.dateFallback)}
                </p>
              )}
              {step.info?.remarks && (
                <p className="mt-1 rounded-lg bg-white/80 px-2 py-1 text-[10px] font-semibold text-slate-700 border border-slate-200/60">
                  {step.info.remarks}
                </p>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
