import React, { useEffect, useState } from 'react';
import { useNavigate } from '@/lib/router';
import {
  Users,
  CheckCircle2,
  XCircle,
  FileCheck,
  IndianRupee,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  Eye,
  Edit3,
  Trash2,
  Search,
  ShieldCheck,
  UserPlus,
  RotateCcw,
  BarChart3,
} from 'lucide-react';

import { adminApi } from '../../../api/admin.api';
import { superAdminApi } from '../../../api/superAdmin.api';
import type { UserRecord, DashboardStats } from '../../../types/user.types';
import { StatCard, type StatCardColor } from '../../../components/common/StatCard';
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
import { UserFormModal } from '../components/UserFormModal';
import { ConfirmDialog } from '../../../components/common/ConfirmDialog';
import { Modal } from '../../../components/common/Modal';
import { useLanguage } from '../../../contexts/LanguageContext';
import { showAlert } from '../../../utils/alert';
import {
  canActorRejectUser,
  canActorVerifyUser,
  promptAndExecuteVerification,
} from '../../../utils/verificationActions';

export const SuperAdminDashboardPage: React.FC = () => {
  const { language, t } = useLanguage();
  const isHi = language === 'hi';
  const navigate = useNavigate();

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const usersPerPage = 10;

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [deletingUser, setDeletingUser] = useState<UserRecord | null>(null);
  const [viewingUser, setViewingUser] = useState<UserRecord | null>(null);

  const loadData = () => {
    setLoading(true);

    Promise.all([
      adminApi.getDashboardStats(),
      superAdminApi.getUsers(),
    ]).then(([sData, uData]) => {
      setStats(sData);
      setUsers(uData);

      // Data reload hone par first page
      setCurrentPage(1);

      setLoading(false);
    });
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateOrUpdate = async (formData: Partial<UserRecord>) => {
    try {
      showAlert.loading('सहेजा जा रहा है...', 'कृपया प्रतीक्षा करें');
      if (editingUser) {
        await superAdminApi.updateUser(editingUser.id, formData);
        showAlert.close();
        await showAlert.success(
          'उपयोगकर्ता विवरण अपडेट हुआ (User Updated)',
          `सदस्य "${formData.name}" का विवरण सफलतापूर्वक सहेज लिया गया है।`
        );
      } else {
        await superAdminApi.createUser(formData);
        showAlert.close();
        await showAlert.success(
          'उपयोगकर्ता सफलतापूर्वक जोड़ा गया (User Created)',
          `नया सदस्य "${formData.name}" सफलतापूर्वक जोड़ दिया गया है।`
        );
      }

      setEditingUser(null);
      setIsFormOpen(false);
      loadData();
    } catch (err: any) {
      showAlert.close();
      await showAlert.error(
        'त्रुटि (Error)',
        err?.response?.data?.message || 'डेटा सहेजने में विफल।'
      );
    }
  };

  const handleDelete = async () => {
    if (deletingUser) {
      await superAdminApi.deleteUser(deletingUser.id);

      setDeletingUser(null);

      // Delete ke baad data reload hoga
      loadData();
    }
  };

  // =========================
  // Filtering & Pagination Calculations
  // =========================

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      !search ||
      u.name?.toLowerCase().includes(search.toLowerCase()) ||
      u.regId?.toLowerCase().includes(search.toLowerCase()) ||
      u.district?.toLowerCase().includes(search.toLowerCase()) ||
      u.mobile?.includes(search);

    const matchesStatus =
      statusFilter === 'all' ||
      u.paymentStatus === statusFilter;

    const matchesStage =
      stageFilter === 'all' ||
      (u.verificationStage || 'TEHSIL_PENDING') === stageFilter;

    return matchesSearch && matchesStatus && matchesStage;
  });

  const totalUsers = filteredUsers.length;
  const totalPages = Math.ceil(totalUsers / usersPerPage) || 1;
  const startIndex = (currentPage - 1) * usersPerPage;
  const endIndex = startIndex + usersPerPage;
  const currentUsers = filteredUsers.slice(startIndex, endIndex);
  const startUserNumber = totalUsers === 0 ? 0 : startIndex + 1;
  const endUserNumber = Math.min(endIndex, totalUsers);

  // Page change
  const goToPage = (page: number) => {
    if (page < 1 || page > totalPages) return;
    setCurrentPage(page);
  };

  const handleQuickVerifyPayment = async (u: UserRecord) => {
    const confirmed = await showAlert.confirm(
      'शुल्क सत्यापन (Verify Payment)',
      `क्या आप सदस्य "${u.name}" (पंजीयन: ${u.regId}) का ₹500 शुल्क भुगतान सत्यापित करना चाहते हैं?`,
      'हाँ, सत्यापित करें',
      'रद्द करें',
    );

    if (confirmed) {
      try {
        showAlert.loading('सत्यापित किया जा रहा है...', 'कृपया प्रतीक्षा करें');
        await superAdminApi.updateUserPaymentStatus(u.id, 'paid');
        showAlert.close();
        await showAlert.success(
          'सत्यापन सफल (Verified)',
          `सदस्य "${u.name}" का भुगतान सत्यापित हो गया है।`,
        );
        loadData();
      } catch (err: any) {
        showAlert.close();
        await showAlert.error('त्रुटि', err?.response?.data?.message || 'सत्यापन विफल');
      }
    }
  };

  // Delete ke baad agar current page empty ho jaye
  useEffect(() => {
    if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  if (loading) return <LoadingState />;

  const totalUsersCount = stats?.totalUsers || 0;
  const paidUsersCount = stats?.paidUsers || 0;
  const unpaidUsersCount = stats?.unpaidUsers || 0;
  const certCount = stats?.certificatesDownloaded || 0;
  const revenueAmount = stats?.totalRevenue ?? paidUsersCount * 500;

  const paidPercent = totalUsersCount > 0 ? Math.round((paidUsersCount / totalUsersCount) * 100) : 0;
  const unpaidPercent = totalUsersCount > 0 ? Math.round((unpaidUsersCount / totalUsersCount) * 100) : 0;
  const certPercent = paidUsersCount > 0 ? Math.round((certCount / paidUsersCount) * 100) : 0;

  const statCards: Array<{
    key: string;
    title: string;
    value: string | number;
    icon: React.ReactNode;
    color: StatCardColor;
    badge?: string;
    progress?: number;
    description: string;
    to: string;
  }> = [
    {
      key: 'total-users',
      title: t.totalUsers,
      value: totalUsersCount,
      icon: <Users size={20} />,
      color: 'primary',
      badge: `${totalUsersCount} ${t.familiesCount}`,
      description: t.totalRegisteredUsers,
      to: '/superadmin/users',
    },
    {
      key: 'paid-users',
      title: t.totalPaidUsers,
      value: paidUsersCount,
      icon: <CheckCircle2 size={20} />,
      color: 'emerald',
      badge: `${paidPercent}%`,
      progress: paidPercent,
      description: t.verifiedPaidMembers,
      to: '/superadmin/payments',
    },
    {
      key: 'unpaid-users',
      title: t.totalUnpaidUsers,
      value: unpaidUsersCount,
      icon: <XCircle size={20} />,
      color: 'amber',
      badge: `${unpaidPercent}%`,
      progress: unpaidPercent,
      description: t.pendingFeeDesc,
      to: '/superadmin/payments',
    },
    {
      key: 'certificates',
      title: t.totalCertificates,
      value: certCount,
      icon: <FileCheck size={20} />,
      color: 'cyan',
      badge: `${certPercent}%`,
      progress: certPercent,
      description: t.digitallyReceived,
      to: '/superadmin/certificates',
    },
    {
      key: 'revenue',
      title: t.totalRevenue,
      value: `₹ ${revenueAmount.toLocaleString('en-IN')}`,
      icon: <IndianRupee size={20} />,
      color: 'indigo',
      badge: t.paid,
      description: t.familiesCountByFee.replace('{count}', String(paidUsersCount)),
      to: '/superadmin/payments',
    },
    {
      key: 'active-admins',
      title: t.activeAdmins,
      value: stats?.activeAdmins || 0,
      icon: <UserCheck size={20} />,
      color: 'rose',
      badge: t.active,
      description: t.adminPortalAccess,
      to: '/superadmin/admins',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Overview Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0f4c5c] via-[#135b6d] to-[#264b5b] p-5 text-white shadow-md sm:p-6">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-cyan-300/10 blur-2xl" />

        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-teal-50 backdrop-blur-xs">
              <ShieldCheck size={13} />
              {t.overviewBadge} • {t.roleSuperAdmin}
            </span>
            <h2 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
              {t.dashboard}
            </h2>
            <p className="text-xs text-teal-100/90 sm:text-sm">
              {t.superAdminDashboardSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
            >
              <RotateCcw size={14} />
              {t.refreshData}
            </button>

            <button
              type="button"
              onClick={() => navigate('/superadmin/analytics')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
            >
              <BarChart3 size={14} />
              {t.analytics}
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingUser(null);
                setIsFormOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#0f4c5c] shadow-sm transition hover:bg-teal-50"
            >
              <UserPlus size={14} />
              {t.addUser}
            </button>
          </div>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((card) => (
          <StatCard
            key={card.key}
            title={card.title}
            value={card.value}
            icon={card.icon}
            color={card.color}
            badge={card.badge}
            progress={card.progress}
            description={card.description}
            onClick={() => navigate(card.to)}
          />
        ))}
      </div>

      {/* Users Table */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        {/* Table Header & Search/Filter */}
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-lg font-black text-slate-900">
              {t.userListManagement}
            </h3>
            <p className="text-xs text-slate-500">{t.userListManagementSub}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder={t.searchPlaceholderUsers}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs font-semibold text-slate-800 outline-none focus:border-teal-600 focus:bg-white"
              />
            </div>

            <select
              value={stageFilter}
              onChange={(e) => {
                setStageFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 outline-none focus:border-teal-600"
            >
              <option value="all">{t.allVerificationStages}</option>
              <option value="SUPERADMIN_PENDING">{t.superAdminPending}</option>
              <option value="DISTRICT_PENDING">{t.districtPending}</option>
              <option value="TEHSIL_PENDING">{t.tehsilPending}</option>
              <option value="VERIFIED">{t.stageVerified}</option>
              <option value="REJECTED">{t.stageRejected}</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700 outline-none focus:border-teal-600"
            >
              <option value="all">{t.allPaymentStatuses}</option>
              <option value="paid">{t.paid}</option>
              <option value="pending">{t.pending}</option>
              <option value="unpaid">{t.unpaid}</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className={TABLE_CLASS}>
            <thead className={THEAD_CLASS}>
              <tr>
                <th className={TH_CLASS}>{t.regId}</th>
                <th className={TH_CLASS}>{t.name}</th>
                <th className={TH_CLASS}>{t.cityDistrict}</th>
                <th className={TH_CLASS}>{t.verificationStatus}</th>
                <th className={TH_CLASS}>{t.paymentStatus}</th>
                <th className={`${TH_CLASS} text-right`}>{t.actions}</th>
              </tr>
            </thead>

            <tbody className={TBODY_CLASS}>
              {currentUsers.length > 0 ? (
                currentUsers.map((u) => {
                  const allowVerify = canActorVerifyUser('SUPERADMIN', u);
                  const allowReject = canActorRejectUser('SUPERADMIN', u);
                  return (
                  <tr
                    key={u.id}
                    className={TR_CLASS}
                  >
                    <td className={REG_ID_TD_CLASS}>
                      {u.regId}
                    </td>

                    <td className={TD_CLASS}>
                      <div>
                        <p className="font-bold text-slate-900 whitespace-nowrap">{u.name}</p>
                        <p className="text-[11px] text-slate-500 whitespace-nowrap">{u.fatherName ? `${t.fatherName}: ${u.fatherName}` : ''}</p>
                      </div>
                    </td>

                    <td className={`${TD_CLASS} text-slate-600 text-xs font-semibold whitespace-nowrap`}>
                      {[u.tehsil, u.district].filter(Boolean).join(', ') || '-'}
                    </td>

                    <td className={`${TD_CLASS} whitespace-nowrap`}>
                      <div className="flex flex-col items-start gap-1">
                        <VerificationStageBadge stage={u.verificationStage} />
                        {allowVerify && (
                          <button
                            type="button"
                            onClick={() =>
                              promptAndExecuteVerification({
                                user: u,
                                action: 'VERIFY',
                                actorRole: 'SUPERADMIN',
                                isHi,
                                onSuccess: () => loadData(),
                              })
                            }
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold text-white hover:bg-emerald-700 transition"
                          >
                            <CheckCircle2 size={11} />
                            {t.verifyAction}
                          </button>
                        )}
                      </div>
                    </td>

                    <td className={`${TD_CLASS} whitespace-nowrap`}>
                      <div className="flex flex-col gap-1 items-start">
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
                        {u.paymentStatus !== 'paid' && (
                          <button
                            type="button"
                            onClick={() => handleQuickVerifyPayment(u)}
                            className="text-[10px] font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-2 py-0.5 rounded transition whitespace-nowrap"
                          >
                            {t.verifyPayment}
                          </button>
                        )}
                      </div>
                    </td>

                    <td className={ACTIONS_TD_CLASS}>
                      <div className="inline-flex items-center gap-1.5">
                        {allowReject && (
                          <button
                            type="button"
                            onClick={() =>
                              promptAndExecuteVerification({
                                user: u,
                                action: 'REJECT',
                                actorRole: 'SUPERADMIN',
                                isHi,
                                onSuccess: () => loadData(),
                              })
                            }
                            title={t.rejectAction}
                            className="grid h-8 w-8 place-items-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 shadow-2xs transition"
                          >
                            <XCircle size={15} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => navigate(`/superadmin/users/${u.id}`)}
                          title={t.viewDetails}
                          className="grid h-8 w-8 place-items-center rounded-xl border border-slate-200 bg-white text-teal-700 hover:bg-teal-50 shadow-2xs transition"
                        >
                          <Eye size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingUser(u);
                            setIsFormOpen(true);
                          }}
                          title={t.edit}
                          className="grid h-8 w-8 place-items-center rounded-xl border border-slate-200 bg-white text-sky-600 hover:bg-sky-50 shadow-2xs transition"
                        >
                          <Edit3 size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeletingUser(u)}
                          title={t.delete}
                          className="grid h-8 w-8 place-items-center rounded-xl border border-slate-200 bg-white text-rose-600 hover:bg-rose-50 shadow-2xs transition"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
                })
              ) : (
                <tr>
                  <td
                    colSpan={6}
                    className="p-10 text-center text-sm font-semibold text-slate-500"
                  >
                    {t.noData}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalUsers > 0 && (
          <div className="flex flex-col gap-4 border-t border-slate-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            {/* Showing Text */}
            <p className="text-sm font-medium text-slate-500">
              Showing{' '}
              <span className="font-bold text-slate-800">
                {startUserNumber}
              </span>{' '}
              to{' '}
              <span className="font-bold text-slate-800">
                {endUserNumber}
              </span>{' '}
              of{' '}
              <span className="font-bold text-slate-800">
                {totalUsers}
              </span>{' '}
              users
            </p>

            {/* Pagination Controls */}
            <div className="flex items-center justify-center gap-1.5">
              {/* Previous */}
              <button
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft size={17} />
              </button>

              {/* Page Numbers */}
              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (page) => (
                  <button
                    key={page}
                    onClick={() => goToPage(page)}
                    className={`grid h-9 min-w-9 place-items-center rounded-xl border px-2 text-sm font-bold transition ${
                      currentPage === page
                        ? 'border-teal-700 bg-teal-700 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {page}
                  </button>
                )
              )}

              {/* Next */}
              <button
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="grid h-9 w-9 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* User Form */}
      <UserFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingUser(null);
        }}
        onSubmit={handleCreateOrUpdate}
        initialData={editingUser}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deletingUser)}
        onClose={() => setDeletingUser(null)}
        onConfirm={handleDelete}
        title={t.deleteConfirmTitle}
        message={t.deleteConfirmMessage.replace(
          '{name}',
          deletingUser?.name || ''
        )}
        confirmText={t.delete}
      />

      {/* View User */}
      <Modal
        isOpen={Boolean(viewingUser)}
        onClose={() => setViewingUser(null)}
        title={t.userDetailsTitle}
        maxWidth="lg"
      >
        {viewingUser && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div>
                <p className="text-xs font-bold text-slate-400">
                  {t.regId}
                </p>
                <p className="font-extrabold text-teal-800">
                  {viewingUser.regId}
                </p>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-400">
                  {t.name}
                </p>
                <p className="font-extrabold text-slate-800">
                  {viewingUser.name}
                </p>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-400">
                  {t.fatherName}
                </p>
                <p className="font-semibold text-slate-700">
                  {viewingUser.fatherName}
                </p>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-400">
                  {t.gotra}
                </p>
                <p className="font-semibold text-slate-700">
                  {viewingUser.gotra}
                </p>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-400">
                  {t.cityDistrict}
                </p>
                <p className="font-semibold text-slate-700">
                  {viewingUser.district}
                </p>
              </div>

              <div>
                <p className="text-xs font-bold text-slate-400">
                  {t.mobile}
                </p>
                <p className="font-semibold text-slate-700">
                  {viewingUser.mobile}
                </p>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};