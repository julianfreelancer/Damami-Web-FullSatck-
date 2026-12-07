import React, { useEffect, useState } from 'react';
import { useNavigate } from '@/lib/router';
import { FileText, FileSpreadsheet, CreditCard, CheckCircle2, Clock, Download, ArrowRight, Shield } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import { userApi } from '../../../api/user.api';
import type { UserRecord } from '../../../types/user.types';
import { LoadingState } from '../../../components/common/LoadingState';

export const UserDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLanguage();
  const [userData, setUserData] = useState<UserRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      userApi.getCurrentUser(user.id).then((res) => {
        setUserData(res);
        setLoading(false);
      });
    }
  }, [user]);

  if (loading) return <LoadingState />;

  const isPaid = userData?.paymentStatus === 'paid';

  return (
    <div className="space-y-6">
      <div
        className="relative overflow-hidden rounded-3xl p-6 sm:p-8 text-white shadow-xl"
        style={{
          background: 'linear-gradient(95deg, #0b3c49 0%, #0f4c5c 52%, #244755 100%)',
        }}
      >
        <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
        <div className="relative max-w-2xl space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold backdrop-blur-md">
            <Shield size={14} /> मध्य प्रदेश दमामी समाज
          </span>
          <h2 className="text-2xl font-black sm:text-4xl">
            {t.welcome}, {userData?.name || user?.name}!
          </h2>
          <p className="text-sm sm:text-base text-white/85 leading-relaxed">
            आपके समाज सदस्यता आवेदन की वर्तमान स्थिति नीचे दी गई है।
          </p>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-black text-slate-900 mb-4">आवेदन स्थिति (Application Status)</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-primary/20 bg-parchment p-4">
            <p className="text-xs font-bold text-text-muted">{t.regId}</p>
            <p className="mt-1 text-lg font-black text-primary">{userData?.regId || 'MDS/2026/00125'}</p>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
            <p className="text-xs font-bold text-slate-500">{t.paymentStatus}</p>
            <div className="mt-1 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold shadow-2xs">
              {isPaid ? (
                <span className="inline-flex items-center gap-1 text-primary bg-primary/10 px-3 py-1 rounded-full">
                  <CheckCircle2 size={14} /> {t.paid}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-700 bg-amber-100 px-3 py-1 rounded-full">
                  <Clock size={14} /> {t.unpaid}
                </span>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
            <p className="text-xs font-bold text-slate-500">{t.registeredDate}</p>
            <p className="mt-1 text-base font-bold text-slate-800">{userData?.registrationDate || '2026-09-11'}</p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <button
          onClick={() => navigate('/information')}
          className="flex flex-col items-start justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-primary hover:shadow-md text-left group"
        >
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary mb-4 group-hover:scale-105 transition">
            <FileText size={24} />
          </div>
          <div>
            <h4 className="text-lg font-black text-primary">1. संविधान व जानकारी</h4>
            <p className="mt-1 text-xs text-text-muted">समाज के नियम व दायित्व पढ़ें</p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-primary">
            देखें <ArrowRight size={14} />
          </span>
        </button>

        <button
          onClick={() => navigate('/form')}
          className="flex flex-col items-start justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-primary hover:shadow-md text-left group"
        >
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary mb-4 group-hover:scale-105 transition">
            <FileSpreadsheet size={24} />
          </div>
          <div>
            <h4 className="text-lg font-black text-primary">2. सदस्यता आवेदन फॉर्म</h4>
            <p className="mt-1 text-xs text-text-muted">पारिवारिक विवरण दर्ज करें</p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-primary">
            भरें / बदलें <ArrowRight size={14} />
          </span>
        </button>

        <button
          onClick={() => navigate('/payment')}
          className="flex flex-col items-start justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-primary hover:shadow-md text-left group"
        >
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary mb-4 group-hover:scale-105 transition">
            {isPaid ? <Download size={24} /> : <CreditCard size={24} />}
          </div>
          <div>
            <h4 className="text-lg font-black text-slate-900">3. भुगतान व प्रमाण-पत्र</h4>
            <p className="mt-1 text-xs text-slate-500">
              {isPaid ? 'PDF प्रमाण-पत्र डाउनलोड करें' : '₹ 500 शुल्क का भुगतान करें'}
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-primary">
            {isPaid ? t.downloadCertificate : t.payNow} <ArrowRight size={14} />
          </span>
        </button>
      </div>
    </div>
  );
};
