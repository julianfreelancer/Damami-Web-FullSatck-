import React, { useEffect, useState } from 'react';
import {
  Users,
  CheckCircle2,
  XCircle,
  FileCheck,
  Eye,
  Shield,
  CreditCard,
  BarChart3,
  IndianRupee,
} from 'lucide-react';
import { adminApi } from '../../../api/admin.api';
import type { UserRecord, DashboardStats } from '../../../types/user.types';
import { StatCard } from '../../../components/common/StatCard';
import { LoadingState } from '../../../components/common/LoadingState';
import { Modal } from '../../../components/common/Modal';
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
import { useLanguage } from '../../../contexts/LanguageContext';
import { useAuth } from '../../../contexts/AuthContext';
import { hasPermission } from '../../../permissions/permission.utils';
import { useNavigate } from '@/lib/router';

export const AdminDashboardPage: React.FC = () => {
  const { t } = useLanguage();
  const { role, permissions } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([adminApi.getDashboardStats(), adminApi.getUsers()]).then(([sData, uData]) => {
      setStats(sData);
      setUsers(uData.slice(0, 6));
      setLoading(false);
    });
  }, []);

  if (loading) return <LoadingState />;

  const totalUsersCount = stats?.totalUsers || 0;
  const paidUsersCount = stats?.paidUsers || 0;
  const unpaidUsersCount = stats?.unpaidUsers || 0;
  const paidPercent = totalUsersCount > 0 ? Math.round((paidUsersCount / totalUsersCount) * 100) : 0;
  const unpaidPercent = totalUsersCount > 0 ? Math.round((unpaidUsersCount / totalUsersCount) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50/80 px-4 py-3 text-sky-900 text-xs font-extrabold shadow-2xs">
        <div className="flex items-center gap-2">
          <Shield size={16} className="text-sky-700" />
          <span>{t.readOnlyNotice}</span>
        </div>
        <span className="rounded-full bg-sky-200/80 px-2.5 py-0.5 text-[11px] text-sky-800">
          {t.guardNotice}
        </span>
      </div>

      {/* KPI Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title={t.totalUsers}
          value={totalUsersCount}
          icon={<Users size={20} />}
          color="primary"
          badge={`${totalUsersCount} ${t.familiesCount}`}
          description={t.totalRegisteredUsers}
        />
        <StatCard
          title={t.totalPaidUsers}
          value={paidUsersCount}
          icon={<CheckCircle2 size={20} />}
          color="emerald"
          badge={`${paidPercent}%`}
          progress={paidPercent}
          description={t.verifiedPaidMembers}
        />
        <StatCard
          title={t.totalUnpaidUsers}
          value={unpaidUsersCount}
          icon={<XCircle size={20} />}
          color="amber"
          badge={`${unpaidPercent}%`}
          progress={unpaidPercent}
          description={t.pendingFeeDesc}
        />
        <StatCard
          title={t.totalRevenue}
          value={`₹ ${((paidUsersCount) * 500).toLocaleString('en-IN')}`}
          icon={<IndianRupee size={20} />}
          color="indigo"
          badge={t.paid}
          description={t.familiesCountByFee.replace('{count}', String(paidUsersCount))}
        />
      </div>

      {/* Quick Shortcuts */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        {hasPermission(role, permissions, 'users') && (
          <button
            onClick={() => navigate('/admin/users')}
            className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 bg-white hover:border-teal-400 hover:shadow-sm transition text-left group"
          >
            <div>
              <p className="font-extrabold text-slate-800 text-xs">{t.users}</p>
              <p className="text-[10px] text-slate-400">{t.viewDetails}</p>
            </div>
            <Users size={16} className="text-teal-700 group-hover:translate-x-0.5 transition" />
          </button>
        )}

        {hasPermission(role, permissions, 'certificates') && (
          <button
            onClick={() => navigate('/admin/certificates')}
            className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 bg-white hover:border-teal-400 hover:shadow-sm transition text-left group"
          >
            <div>
              <p className="font-extrabold text-slate-800 text-xs">{t.certificates}</p>
              <p className="text-[10px] text-slate-400">{t.viewDetails}</p>
            </div>
            <FileCheck size={16} className="text-cyan-700 group-hover:translate-x-0.5 transition" />
          </button>
        )}

        {hasPermission(role, permissions, 'payments') && (
          <button
            onClick={() => navigate('/admin/payments')}
            className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 bg-white hover:border-teal-400 hover:shadow-sm transition text-left group"
          >
            <div>
              <p className="font-extrabold text-slate-800 text-xs">{t.payments}</p>
              <p className="text-[10px] text-slate-400">{t.viewDetails}</p>
            </div>
            <CreditCard size={16} className="text-emerald-700 group-hover:translate-x-0.5 transition" />
          </button>
        )}

        {hasPermission(role, permissions, 'analytics') && (
          <button
            onClick={() => navigate('/admin/analytics')}
            className="flex items-center justify-between p-4 rounded-2xl border border-slate-200 bg-white hover:border-teal-400 hover:shadow-sm transition text-left group"
          >
            <div>
              <p className="font-extrabold text-slate-800 text-xs">{t.analytics}</p>
              <p className="text-[10px] text-slate-400">{t.chartAndStats}</p>
            </div>
            <BarChart3 size={16} className="text-purple-700 group-hover:translate-x-0.5 transition" />
          </button>
        )}
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5 flex items-center justify-between">
          <h3 className="text-lg font-black text-slate-900">{t.recentMembers}</h3>
          <span className="text-xs font-extrabold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
            {t.readOnlyAdmin}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className={TABLE_CLASS}>
            <thead className={THEAD_CLASS}>
              <tr>
                <th className={TH_CLASS}>{t.regId}</th>
                <th className={TH_CLASS}>{t.name}</th>
                <th className={TH_CLASS}>{t.cityDistrict}</th>
                <th className={TH_CLASS}>{t.paymentStatus}</th>
                <th className={`${TH_CLASS} text-right`}>{t.actions}</th>
              </tr>
            </thead>
            <tbody className={TBODY_CLASS}>
              {users.map((u) => (
                <tr key={u.id} className={TR_CLASS}>
                  <td className={REG_ID_TD_CLASS}>{u.regId}</td>
                  <td className={`${TD_CLASS} font-bold text-slate-900 whitespace-nowrap`}>{u.name}</td>
                  <td className={`${TD_CLASS} text-slate-600 whitespace-nowrap`}>{u.district}</td>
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
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/admin/users/${u.id}`)}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-xs transition hover:bg-slate-50"
                        title={t.viewDetails}
                      >
                        <Eye size={14} className="text-teal-700" />
                        <span>{t.viewDetails}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title={t.userDetailsTitle}
        maxWidth="lg"
      >
        {selectedUser && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div>
                <p className="text-xs font-bold text-slate-400">{t.regId}</p>
                <p className="font-extrabold text-teal-800">{selectedUser.regId}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400">{t.name}</p>
                <p className="font-extrabold text-slate-800">{selectedUser.name}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400">{t.fatherName}</p>
                <p className="font-semibold text-slate-700">{selectedUser.fatherName}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400">{t.gotra}</p>
                <p className="font-semibold text-slate-700">{selectedUser.gotra}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400">{t.cityDistrict}</p>
                <p className="font-semibold text-slate-700">{selectedUser.district}</p>
              </div>
              <div>
                <p className="text-xs font-bold text-slate-400">{t.mobile}</p>
                <p className="font-semibold text-slate-700">{selectedUser.mobile}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-sky-100 bg-sky-50 p-3 text-xs font-bold text-sky-800 text-center">
              {t.readOnlyNotice}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
