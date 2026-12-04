import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from '@/lib/router';
import {
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  MapPin,
  ShieldCheck,
  RotateCcw,
  Eye,
  IndianRupee,
  ArrowRight,
} from 'lucide-react';
import { adminApi } from '../../../api/admin.api';
import type { DashboardStats, UserRecord } from '../../../types/user.types';
import { StatCard } from '../../../components/common/StatCard';
import { LoadingState } from '../../../components/common/LoadingState';
import { VerificationStageBadge } from '../../../components/common/VerificationStageBadge';
import {
  ACTIONS_TD_CLASS,
  REG_ID_TD_CLASS,
  StatusPill,
  TABLE_CLASS,
  TBODY_CLASS,
  TD_CLASS,
  THEAD_CLASS,
  TH_CLASS,
  TR_CLASS,
} from '../../../components/common/TablePrimitives';
import { useAuth } from '../../../contexts/AuthContext';
import { useLanguage } from '../../../contexts/LanguageContext';
import {
  canActorRejectUser,
  canActorVerifyUser,
  promptAndExecuteVerification,
} from '../../../utils/verificationActions';

export const AreaAdminDashboardPage: React.FC = () => {
  const { role, user: authUser } = useAuth();
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  const isHi = language === 'hi';

  const isTehsil = role === 'TEHSIL_ADMIN';
  const basePath = isTehsil ? '/tehsil-admin' : '/district-admin';

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [stageTab, setStageTab] = useState<'MY_QUEUE' | 'ALL' | 'FORWARDED' | 'REJECTED'>('MY_QUEUE');

  const loadData = useCallback(async () => {
    setLoading(true);
    const [sData, uData] = await Promise.all([
      adminApi.getDashboardStats(),
      adminApi.getUsers(),
    ]);
    setStats(sData);
    setUsers(uData);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) return <LoadingState />;

  const myPendingStage = isTehsil ? 'TEHSIL_PENDING' : 'DISTRICT_PENDING';
  const myPendingCount = isTehsil
    ? stats?.tehsilPendingCount || 0
    : stats?.districtPendingCount || 0;
  const forwardedCount = isTehsil
    ? (stats?.districtPendingCount || 0) +
      (stats?.superAdminPendingCount || 0) +
      (stats?.verifiedCount || 0)
    : (stats?.superAdminPendingCount || 0) + (stats?.verifiedCount || 0);

  const areaTitle = isTehsil
    ? isHi
      ? 'तहसील एडमिन पैनल'
      : 'Tehsil Admin Panel'
    : isHi
      ? 'जिला एडमिन पैनल'
      : 'District Admin Panel';

  const areaLocationText = isTehsil
    ? [authUser?.assignedTehsil, authUser?.assignedDistrict].filter(Boolean).join(', ')
    : authUser?.assignedDistrict || '';

  const filteredUsers = users.filter((u) => {
    const stage = u.verificationStage || 'TEHSIL_PENDING';
    if (stageTab === 'MY_QUEUE') return stage === myPendingStage;
    if (stageTab === 'FORWARDED') {
      return isTehsil
        ? stage === 'DISTRICT_PENDING' || stage === 'SUPERADMIN_PENDING' || stage === 'VERIFIED'
        : stage === 'SUPERADMIN_PENDING' || stage === 'VERIFIED';
    }
    if (stageTab === 'REJECTED') return stage === 'REJECTED';
    return true;
  });

  const handleAction = async (member: UserRecord, action: 'VERIFY' | 'REJECT') => {
    await promptAndExecuteVerification({
      user: member,
      action,
      actorRole: role,
      isHi,
      onSuccess: () => loadData(),
    });
  };

  return (
    <div className="space-y-6">
      {/* Area Admin Overview Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0f4c5c] via-[#135b6d] to-[#264b5b] p-5 text-white shadow-md sm:p-6">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-bold text-teal-50">
                <ShieldCheck size={13} />
                {areaTitle}
              </span>
              {areaLocationText && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-300/30 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-200">
                  <MapPin size={12} />
                  {areaLocationText}
                </span>
              )}
            </div>
            <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              {t.dashboard}
            </h2>
            <p className="text-xs text-teal-100/90 sm:text-sm">
              {isTehsil
                ? isHi
                  ? 'आपके निर्धारित तहसील क्षेत्र के सदस्यों की सूची एवं प्रथम-स्तरीय सत्यापन नियंत्रण'
                  : 'View members in your assigned Tehsil and perform first-level application verification'
                : isHi
                  ? 'आपके निर्धारित जिले के तहसील-सत्यापित आवेदनों की द्वितीय-स्तरीय समीक्षा व सत्यापन'
                  : 'Review Tehsil-verified applications in your assigned District and forward to Super Admin'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/20"
            >
              <RotateCcw size={14} />
              {t.refreshData}
            </button>
            <button
              type="button"
              onClick={() => navigate(`${basePath}/users`)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#0f4c5c] shadow-sm transition hover:bg-teal-50"
            >
              <Users size={14} />
              {t.users}
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* Area KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={isHi ? 'क्षेत्र के कुल सदस्य' : 'Area Members'}
          value={stats?.totalUsers || 0}
          icon={<Users size={20} />}
          color="primary"
          badge={areaLocationText || t.assignedArea}
          description={isHi ? 'आपके क्षेत्र में पंजीकृत' : 'Registered in your area'}
          onClick={() => navigate(`${basePath}/users`)}
        />
        <StatCard
          title={isHi ? 'सत्यापन हेतु लंबित' : 'Pending My Verification'}
          value={myPendingCount}
          icon={<Clock size={20} />}
          color="amber"
          badge={isTehsil ? t.tehsilPending : t.districtPending}
          description={
            isTehsil
              ? isHi
                ? 'नए सबमिट किए गए आवेदन'
                : 'Newly submitted forms'
              : isHi
                ? 'तहसील से सत्यापित आवेदन'
                : 'Verified by Tehsil Admin'
          }
          onClick={() => setStageTab('MY_QUEUE')}
        />
        <StatCard
          title={isHi ? 'सत्यापित / अग्रेषित' : 'Verified & Forwarded'}
          value={forwardedCount}
          icon={<CheckCircle2 size={20} />}
          color="emerald"
          description={
            isTehsil
              ? isHi
                ? 'जिला स्तर पर अग्रेषित'
                : 'Forwarded to District'
              : isHi
                ? 'सुपर एडमिन को अग्रेषित'
                : 'Forwarded to Super Admin'
          }
          onClick={() => setStageTab('FORWARDED')}
        />
        <StatCard
          title={t.totalPaidUsers}
          value={stats?.paidUsers || 0}
          icon={<IndianRupee size={20} />}
          color="indigo"
          description={t.verifiedPaidMembers}
          onClick={() => navigate(`${basePath}/paid-users`)}
        />
      </div>

      {/* Verification Queue Table */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-lg font-black text-slate-900">
              {isHi ? 'सत्यापन कतार एवं क्षेत्रीय सदस्य' : 'Verification Queue & Area Members'}
            </h3>
            <p className="text-xs text-slate-500">
              {isTehsil
                ? isHi
                  ? 'आवेदन सबमिट होने के बाद यहाँ तहसील सत्यापन करें ताकि जिला एडमिन आगे की जांच कर सके।'
                  : 'Verify newly submitted applications in your Tehsil to forward them to District Admin.'
                : isHi
                  ? 'तहसील द्वारा सत्यापित आवेदनों की जांच करें और सुपर एडमिन की अंतिम स्वीकृति हेतु सत्यापित करें।'
                  : 'Verify Tehsil-approved applications in your District to forward them to Super Admin.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-2xl bg-slate-100 p-1">
            {(
              [
                { key: 'MY_QUEUE', label: isHi ? `लंबित (${myPendingCount})` : `Action Required (${myPendingCount})` },
                { key: 'FORWARDED', label: isHi ? 'सत्यापित' : 'Verified' },
                { key: 'REJECTED', label: isHi ? 'अस्वीकृत' : 'Rejected' },
                { key: 'ALL', label: isHi ? 'सभी' : 'All' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStageTab(tab.key)}
                className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                  stageTab === tab.key
                    ? 'bg-primary text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className={TABLE_CLASS}>
            <thead className={THEAD_CLASS}>
              <tr>
                <th className={TH_CLASS}>{t.regId}</th>
                <th className={TH_CLASS}>{t.name}</th>
                <th className={TH_CLASS}>{isHi ? 'ग्राम / तहसील' : 'Village / Tehsil'}</th>
                <th className={TH_CLASS}>{t.verificationStatus}</th>
                <th className={TH_CLASS}>{t.paymentStatus}</th>
                <th className={`${TH_CLASS} text-right`}>{t.actions}</th>
              </tr>
            </thead>
            <tbody className={TBODY_CLASS}>
              {filteredUsers.length > 0 ? (
                filteredUsers.map((u) => {
                  const allowVerify = canActorVerifyUser(role, u);
                  const allowReject = canActorRejectUser(role, u);

                  return (
                    <tr key={u.id} className={TR_CLASS}>
                      <td className={REG_ID_TD_CLASS}>
                        {u.regId}
                      </td>
                      <td className={TD_CLASS}>
                        <p className="font-bold text-slate-900 whitespace-nowrap">{u.name}</p>
                        {u.fatherName && (
                          <p className="text-[11px] text-slate-500 whitespace-nowrap">
                            {t.fatherName}: {u.fatherName}
                          </p>
                        )}
                      </td>
                      <td className={`${TD_CLASS} text-xs font-semibold text-slate-600 whitespace-nowrap`}>
                        {[u.village, u.tehsil, u.district].filter(Boolean).join(', ') || '-'}
                      </td>
                      <td className={`${TD_CLASS} whitespace-nowrap`}>
                        <VerificationStageBadge stage={u.verificationStage} />
                      </td>
                      <td className={`${TD_CLASS} whitespace-nowrap`}>
                        <StatusPill
                          tone={
                            u.paymentStatus === 'paid'
                              ? 'emerald'
                              : u.paymentStatus === 'pending'
                                ? 'amber'
                                : 'rose'
                          }
                          showDot
                        >
                          {u.paymentStatus === 'paid'
                            ? t.paid
                            : u.paymentStatus === 'pending'
                              ? t.pending
                              : t.unpaid}
                        </StatusPill>
                      </td>
                      <td className={ACTIONS_TD_CLASS}>
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {allowVerify && (
                            <button
                              type="button"
                              onClick={() => handleAction(u, 'VERIFY')}
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-700"
                            >
                              <CheckCircle2 size={13} />
                              {t.verifyAction}
                            </button>
                          )}
                          {allowReject && (
                            <button
                              type="button"
                              onClick={() => handleAction(u, 'REJECT')}
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                            >
                              <XCircle size={13} />
                              {t.rejectAction}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => navigate(`${basePath}/users/${u.id}`)}
                            title={t.viewDetails}
                            className="grid h-8 w-8 place-items-center rounded-xl border border-slate-200 bg-white text-teal-700 shadow-2xs transition hover:bg-teal-50"
                          >
                            <Eye size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-sm font-semibold text-slate-500">
                    {stageTab === 'MY_QUEUE'
                      ? isHi
                        ? 'सत्यापन के लिए कोई लंबित आवेदन नहीं है।'
                        : 'No applications currently awaiting your verification.'
                      : t.noData}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
