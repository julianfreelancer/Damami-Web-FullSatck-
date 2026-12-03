import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  TrendingUp,
  PieChart,
  Users,
  MapPin,
  CheckCircle2,
  FileCheck,
  IndianRupee,
  RotateCcw,
} from 'lucide-react';
import { adminApi } from '../../../api/admin.api';
import type { UserRecord, DashboardStats } from '../../../types/user.types';
import { LoadingState } from '../../../components/common/LoadingState';
import { useLanguage } from '../../../contexts/LanguageContext';

export const AdminAnalyticsPage: React.FC = () => {
  const { t } = useLanguage();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    const [sData, uData] = await Promise.all([
      adminApi.getDashboardStats(),
      adminApi.getUsers(),
    ]);
    setStats(sData);
    setUsers(uData);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) return <LoadingState />;

  // Calculate district breakdown
  const districtCounts: Record<string, number> = {};
  users.forEach((u) => {
    const dist = u.district?.trim() || t.otherUnspecified;
    districtCounts[dist] = (districtCounts[dist] || 0) + 1;
  });

  const sortedDistricts = Object.entries(districtCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  const totalMembersInFamilies = users.reduce(
    (sum, u) => sum + (u.familyMembers ? u.familyMembers.length : 0),
    0,
  );

  const paidRatio = stats?.totalUsers
    ? Math.round(((stats?.paidUsers || 0) / stats.totalUsers) * 100)
    : 0;

  const certRatio = stats?.paidUsers
    ? Math.round(((stats?.certificatesDownloaded || 0) / stats.paidUsers) * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <BarChart3 className="text-teal-700" size={24} />
            {t.analyticsPageTitle}
          </h2>
          <p className="text-xs text-slate-500">
            {t.analyticsSubtitle}
          </p>
        </div>
        <button
          onClick={loadData}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
        >
          <RotateCcw size={14} /> {t.refreshData}
        </button>
      </div>

      {/* Top Metric Cards */}
      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">{t.totalRegisteredFamilies}</span>
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-teal-50 text-teal-700">
              <Users size={20} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900">{stats?.totalUsers || 0}</p>
          <p className="mt-1 text-[11px] font-semibold text-teal-700 flex items-center gap-1">
            <TrendingUp size={13} /> {totalMembersInFamilies} {t.totalFamilyMembersLogged}
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">{t.feePaymentRate}</span>
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 size={20} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900">{paidRatio}%</p>
          <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${paidRatio}%` }} />
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">{t.certificateDownloadRate}</span>
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-cyan-50 text-cyan-700">
              <FileCheck size={20} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900">{certRatio}%</p>
          <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-cyan-600 rounded-full" style={{ width: `${certRatio}%` }} />
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">{t.estimatedFundCollection}</span>
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-teal-50 text-teal-700">
              <IndianRupee size={20} />
            </div>
          </div>
          <p className="mt-2 text-2xl font-black text-slate-900">
            ₹ {((stats?.paidUsers || 0) * 500).toLocaleString('en-IN')}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-slate-500">
            {t.familiesCountByFee.replace('{count}', String(stats?.paidUsers || 0))}
          </p>
        </div>
      </div>

      {/* District Breakdown & Status Breakdown */}
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
        {/* District Chart Card */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-slate-900 text-base flex items-center gap-2">
              <MapPin className="text-teal-700" size={18} />
              {t.districtDistribution}
            </h3>
            <span className="text-xs font-bold text-slate-400">{t.topDistricts}</span>
          </div>

          <div className="space-y-3 pt-2">
            {sortedDistricts.length > 0 ? (
              sortedDistricts.map(([district, count]) => {
                const percentage = stats?.totalUsers
                  ? Math.round((count / stats.totalUsers) * 100)
                  : 0;

                return (
                  <div key={district} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-800">{district}</span>
                      <span className="text-teal-800">
                        {count} {t.familiesCount} ({percentage}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-teal-700 rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(percentage, 5)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-xs font-semibold text-slate-400 text-center py-6">
                {t.noDistrictData}
              </p>
            )}
          </div>
        </div>

        {/* Payment & Verification Distribution */}
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-black text-slate-900 text-base flex items-center gap-2">
              <PieChart className="text-teal-700" size={18} />
              {t.feeStatusBreakdown}
            </h3>
          </div>

          <div className="space-y-4 pt-2">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-emerald-800">{t.verifiedPaidMembers}</p>
                <p className="text-xl font-black text-emerald-950 mt-0.5">{stats?.paidUsers || 0} {t.familiesCount}</p>
                <p className="text-[11px] text-emerald-700 font-semibold">{t.eligibleForCert}</p>
              </div>
              <div className="text-2xl font-black text-emerald-800">{paidRatio}%</div>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-amber-800">{t.unpaidPendingFee}</p>
                <p className="text-xl font-black text-amber-950 mt-0.5">{stats?.unpaidUsers || 0} {t.familiesCount}</p>
                <p className="text-[11px] text-amber-700 font-semibold">{t.pendingFeeDesc}</p>
              </div>
              <div className="text-2xl font-black text-amber-800">{100 - paidRatio}%</div>
            </div>

            <div className="rounded-2xl border border-cyan-200 bg-cyan-50/50 p-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-cyan-800">{t.certificatesDownloadedCount}</p>
                <p className="text-xl font-black text-cyan-950 mt-0.5">{stats?.certificatesDownloaded || 0} {t.copies}</p>
                <p className="text-[11px] text-cyan-700 font-semibold">{t.digitallyReceived}</p>
              </div>
              <div className="text-2xl font-black text-cyan-800">{certRatio}%</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
