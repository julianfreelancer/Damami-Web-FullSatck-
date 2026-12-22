import React, { useEffect, useState } from 'react';
import { Eye, Edit3, ShieldCheck, ShieldAlert, RotateCcw, Filter, Download, CheckCircle2, XCircle, MapPin, Home, ListFilter, ChevronsUpDown } from 'lucide-react';
import { adminApi } from '../../../api/admin.api';
import type { UserRecord } from '../../../types/user.types';
import { SearchBar } from '../../../components/common/SearchBar';
import { FilterDropdown } from '../../../components/common/FilterDropdown';
import { Pagination } from '../../../components/common/Pagination';
import { LoadingState } from '../../../components/common/LoadingState';
import { EmptyState } from '../../../components/common/EmptyState';
import { VerificationStageBadge } from '../../../components/common/VerificationStageBadge';
import {
  ACTIONS_TD_CLASS,
  REG_ID_TD_CLASS,
  StatusPill,
  TABLE_CARD_CLASS,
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
import { getDistricts, getTehsilsByDistrict, getVillagesByTehsil } from '../../../utils/locationData';
import { showAlert } from '../../../utils/alert';
import { canActorRejectUser, canActorVerifyUser, promptAndExecuteVerification } from '../../../utils/verificationActions';

export const AdminUsersPage: React.FC = () => {
  const { language, t } = useLanguage();
  const isHi = language === 'hi';
  const { role, permissions, user: authUser } = useAuth();
  const isTehsilAdmin = role === 'TEHSIL_ADMIN';
  const isDistrictAdmin = role === 'DISTRICT_ADMIN';
  const isAreaAdmin = isTehsilAdmin || isDistrictAdmin;
  const userDetailBasePath = isTehsilAdmin
    ? '/tehsil-admin/users'
    : isDistrictAdmin
      ? '/district-admin/users'
      : '/admin/users';

  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState('all');
  const [districtFilter, setDistrictFilter] = useState(
    isAreaAdmin ? authUser?.assignedDistrict || '' : '',
  );
  const [tehsilFilter, setTehsilFilter] = useState(
    isTehsilAdmin ? authUser?.assignedTehsil || '' : '',
  );
  const [villageFilter, setVillageFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const navigate = useNavigate();

  const canUpdate = role === 'SUPERADMIN' || hasPermission(role, permissions, 'updateUser');

  const effectiveDistrict = isAreaAdmin ? authUser?.assignedDistrict || '' : districtFilter;
  const effectiveTehsil = isTehsilAdmin ? authUser?.assignedTehsil || '' : tehsilFilter;

  const districts = getDistricts();
  const tehsils = getTehsilsByDistrict(effectiveDistrict);
  const villages = getVillagesByTehsil(effectiveDistrict, effectiveTehsil);

  const fetchUsers = () => {
    setLoading(true);
    adminApi
      .getUsers({
        search,
        paymentStatus: statusFilter,
        verificationStage: stageFilter,
        district: effectiveDistrict,
        tehsil: effectiveTehsil,
        village: villageFilter,
      })
      .then((res) => {
        setUsers(res);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchUsers();
  }, [search, statusFilter, stageFilter, effectiveDistrict, effectiveTehsil, villageFilter]);

  const handleDistrictChange = (dist: string) => {
    if (isAreaAdmin) return;
    setDistrictFilter(dist);
    setTehsilFilter('');
    setVillageFilter('');
    setCurrentPage(1);
  };

  const handleTehsilChange = (teh: string) => {
    if (isTehsilAdmin) return;
    setTehsilFilter(teh);
    setVillageFilter('');
    setCurrentPage(1);
  };

  const handleVillageChange = (vil: string) => {
    setVillageFilter(vil);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setStageFilter('all');
    if (!isAreaAdmin) setDistrictFilter('');
    if (!isTehsilAdmin) setTehsilFilter('');
    setVillageFilter('');
    setCurrentPage(1);
  };

  const hasActiveFilters = Boolean(
    search ||
      statusFilter !== 'all' ||
      stageFilter !== 'all' ||
      (!isAreaAdmin && districtFilter) ||
      (!isTehsilAdmin && tehsilFilter) ||
      villageFilter,
  );

  const itemsPerPage = 8;
  const totalPages = Math.ceil(users.length / itemsPerPage);
  const paginatedUsers = users.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleExportCSV = () => {
    if (users.length === 0) {
      showAlert.warning(t.noData, t.noData);
      return;
    }
    const headers = [t.regId, t.name, t.fatherName, t.cityDistrict, t.tehsilLabel, t.villageLabel, t.mobile, t.paymentStatus, t.registeredDate];
    const rows = users.map((u) => [
      u.regId,
      `"${u.name}"`,
      `"${u.fatherName || ''}"`,
      `"${u.district || ''}"`,
      `"${u.tehsil || ''}"`,
      `"${u.village || ''}"`,
      `"${u.mobile || ''}"`,
      u.paymentStatus === 'paid' ? t.paid : u.paymentStatus === 'pending' ? t.pending : t.unpaid,
      u.registrationDate || '',
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `damami_samaj_members_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-lg font-black text-slate-900 shrink-0">{t.users}</h2>
          <Home size={14} className="text-slate-400 shrink-0 hidden sm:inline" />
          <span className="text-slate-300 hidden sm:inline">/</span>
          <span className="text-xs text-slate-500 truncate hidden sm:inline">{t.adminUsersSubtitle}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 transition"
          >
            <Download size={14} className="text-teal-700" />
            {t.exportCsv}
          </button>
          <div className="flex items-center gap-1.5 rounded-full bg-teal-50 border border-teal-200 px-3 py-1.5 text-xs font-bold text-teal-800">
            {canUpdate ? <ShieldCheck size={14} className="text-teal-700" /> : <ShieldAlert size={14} className="text-amber-700" />}
            <span>{canUpdate ? t.adminUpdateAccess : t.readOnlyAdmin}</span>
          </div>
        </div>
      </div>

      {/* Filter Card */}
      <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50/80 via-white to-cyan-50/40 p-3 shadow-xs">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
            <SearchBar value={search} onChange={(val) => { setSearch(val); setCurrentPage(1); }} placeholder={t.searchPlaceholder} />

            {isAreaAdmin ? (
              <div className="flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-1.5 text-xs font-extrabold text-teal-900">
                <MapPin size={13} className="text-teal-700 shrink-0" />
                <span className="truncate">{effectiveDistrict || '-'}</span>
              </div>
            ) : (
              <div className="relative flex items-center">
                <MapPin size={14} className="pointer-events-none absolute left-3 text-teal-700/70" />
                <select
                  value={districtFilter}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  aria-label={t.cityDistrict}
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-7 text-xs font-semibold text-slate-700 shadow-2xs outline-none focus:border-teal-600 cursor-pointer"
                >
                  <option value="">{t.allDistricts}</option>
                  {districts.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {isTehsilAdmin ? (
              <div className="flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-1.5 text-xs font-extrabold text-teal-900">
                <MapPin size={13} className="text-teal-700 shrink-0" />
                <span className="truncate">{effectiveTehsil || '-'}</span>
              </div>
            ) : (
              <div className="relative flex items-center">
                <ListFilter size={14} className="pointer-events-none absolute left-3 text-teal-700/70" />
                <select
                  value={tehsilFilter}
                  disabled={!effectiveDistrict}
                  onChange={(e) => handleTehsilChange(e.target.value)}
                  aria-label={t.tehsilLabel}
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-7 text-xs font-semibold text-slate-700 shadow-2xs outline-none focus:border-teal-600 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <option value="">{t.allTehsils}</option>
                  {tehsils.map((teh) => (
                    <option key={teh.id} value={teh.name}>
                      {teh.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="relative flex items-center">
              <MapPin size={14} className="pointer-events-none absolute left-3 text-slate-400" />
              <select
                value={villageFilter}
                disabled={!effectiveTehsil}
                onChange={(e) => handleVillageChange(e.target.value)}
                aria-label={t.villageLabel}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-7 text-xs font-semibold text-slate-700 shadow-2xs outline-none focus:border-teal-600 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                <option value="">{t.allVillages}</option>
                {villages.map((v) => (
                  <option key={v.id} value={v.name}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative flex items-center">
              <ShieldCheck size={14} className="pointer-events-none absolute left-3 text-teal-700/70" />
              <select
                value={stageFilter}
                onChange={(e) => { setStageFilter(e.target.value); setCurrentPage(1); }}
                aria-label={t.verificationStatus}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-7 text-xs font-semibold text-slate-700 shadow-2xs outline-none focus:border-teal-600 cursor-pointer"
              >
                {[
                  { label: t.allVerificationStages, value: 'all' },
                  { label: t.tehsilPending, value: 'TEHSIL_PENDING' },
                  { label: t.districtPending, value: 'DISTRICT_PENDING' },
                  { label: t.superAdminPending, value: 'SUPERADMIN_PENDING' },
                  { label: t.stageVerified, value: 'VERIFIED' },
                  { label: t.stageRejected, value: 'REJECTED' },
                ].map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative flex items-center">
              <Filter size={14} className="pointer-events-none absolute left-3 text-teal-700/70" />
              <select
                value={statusFilter}
                onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
                aria-label={t.paymentStatus}
                className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-7 text-xs font-semibold text-slate-700 shadow-2xs outline-none focus:border-teal-600 cursor-pointer"
              >
                {[
                  { label: t.allStatuses, value: 'all' },
                  { label: t.paid, value: 'paid' },
                  { label: t.unpaid, value: 'unpaid' },
                ].map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex lg:flex-col justify-end gap-2 lg:w-36 shrink-0">
            <button
              type="button"
              onClick={handleResetFilters}
              disabled={!hasActiveFilters}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 py-2 px-3 text-xs font-bold text-slate-700 shadow-2xs transition disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <RotateCcw size={13} />
              {t.resetFilters}
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : users.length === 0 ? (
        <EmptyState />
      ) : (
        <div className={TABLE_CARD_CLASS}>
          <div className="overflow-x-auto">
            <table className={TABLE_CLASS}>
              <thead className={THEAD_CLASS}>
                <tr>
                  <th className={TH_CLASS}>
                    <span className="inline-flex items-center gap-1">{t.regId} <ChevronsUpDown size={11} className="opacity-70" /></span>
                  </th>
                  <th className={TH_CLASS}>{t.name}</th>
                  <th className={TH_CLASS}>{t.fatherName}</th>
                  <th className={TH_CLASS}>
                    <span className="inline-flex items-center gap-1">{t.cityDistrict} <ChevronsUpDown size={11} className="opacity-70" /></span>
                  </th>
                  <th className={TH_CLASS}>{t.tehsilLabel}</th>
                  <th className={TH_CLASS}>
                    <span className="inline-flex items-center gap-1">{t.verificationStatus} <ChevronsUpDown size={11} className="opacity-70" /></span>
                  </th>
                  <th className={TH_CLASS}>
                    <span className="inline-flex items-center gap-1">{t.paymentStatus} <ChevronsUpDown size={11} className="opacity-70" /></span>
                  </th>
                  <th className={`${TH_CLASS} text-right`}>{t.actions}</th>
                </tr>
              </thead>
              <tbody className={TBODY_CLASS}>
                {paginatedUsers.map((u) => {
                  const allowVerify = canActorVerifyUser(role, u);
                  const allowReject = canActorRejectUser(role, u);
                  return (
                  <tr key={u.id} className={TR_CLASS}>
                    <td className={REG_ID_TD_CLASS}>{u.regId}</td>
                    <td className={`${TD_CLASS} font-bold text-slate-900 whitespace-nowrap`}>{u.name}</td>
                    <td className={`${TD_CLASS} text-slate-600 whitespace-nowrap`}>{u.fatherName || '-'}</td>
                    <td className={`${TD_CLASS} text-slate-600 whitespace-nowrap`}>{u.district || '-'}</td>
                    <td className={`${TD_CLASS} text-slate-600 text-xs whitespace-nowrap`}>{u.tehsil || '-'}</td>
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
                      <div className="inline-flex items-center justify-end gap-1">
                        {allowVerify && (
                          <button
                            type="button"
                            onClick={() =>
                              promptAndExecuteVerification({
                                user: u,
                                action: 'VERIFY',
                                actorRole: role,
                                isHi,
                                onSuccess: () => fetchUsers(),
                              })
                            }
                            title={t.verifyAction}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white shadow-2xs hover:bg-emerald-700 transition"
                          >
                            <CheckCircle2 size={12} />
                            <span>{t.verifyAction}</span>
                          </button>
                        )}
                        {allowReject && (
                          <button
                            type="button"
                            onClick={() =>
                              promptAndExecuteVerification({
                                user: u,
                                action: 'REJECT',
                                actorRole: role,
                                isHi,
                                onSuccess: () => fetchUsers(),
                              })
                            }
                            title={t.rejectAction}
                            className="grid h-7 w-7 place-items-center rounded-full border border-rose-200 bg-rose-50/70 text-rose-600 hover:bg-rose-100 transition"
                          >
                            <XCircle size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => navigate(`${userDetailBasePath}/${u.id}`)}
                          className="grid h-7 w-7 place-items-center rounded-full border border-teal-200 bg-teal-50/50 text-teal-700 hover:bg-teal-100 transition"
                          title={t.viewDetails}
                        >
                          <Eye size={14} />
                        </button>

                        {canUpdate && (
                          <button
                            type="button"
                            onClick={() => navigate(`${userDetailBasePath}/${u.id}?edit=true`)}
                            className="grid h-7 w-7 place-items-center rounded-full border border-sky-200 bg-sky-50/50 text-sky-600 hover:bg-sky-100 transition"
                            title={t.editUser}
                          >
                            <Edit3 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
                })}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            totalItems={users.length}
            itemsPerPage={itemsPerPage}
          />
        </div>
      )}
    </div>
  );
};
