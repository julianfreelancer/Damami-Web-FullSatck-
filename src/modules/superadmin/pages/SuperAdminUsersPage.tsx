import React, { useEffect, useState } from 'react';
import { Eye, Edit3, Trash2, Filter, RotateCcw, CheckCircle2, Download, XCircle, Home, MapPin, ListFilter, ShieldCheck, ChevronsUpDown } from 'lucide-react';
import { useNavigate } from '@/lib/router';
import { superAdminApi } from '../../../api/superAdmin.api';
import type { UserRecord } from '../../../types/user.types';
import { SearchBar } from '../../../components/common/SearchBar';
import { FilterDropdown } from '../../../components/common/FilterDropdown';
import { Pagination } from '../../../components/common/Pagination';
import { LoadingState } from '../../../components/common/LoadingState';
import { EmptyState } from '../../../components/common/EmptyState';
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
import { VerificationStageBadge } from '../../../components/common/VerificationStageBadge';
import { UserFormModal } from '../components/UserFormModal';
import { useLanguage } from '../../../contexts/LanguageContext';
import { showAlert } from '../../../utils/alert';
import { getDistricts, getTehsilsByDistrict, getVillagesByTehsil } from '../../../utils/locationData';
import {
  canActorRejectUser,
  canActorVerifyUser,
  promptAndExecuteVerification,
} from '../../../utils/verificationActions';

export const SuperAdminUsersPage: React.FC = () => {
  const { language, t } = useLanguage();
  const isHi = language === 'hi';
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState('all');
  const [districtFilter, setDistrictFilter] = useState('');
  const [tehsilFilter, setTehsilFilter] = useState('');
  const [villageFilter, setVillageFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);

  const districts = getDistricts();
  const tehsils = getTehsilsByDistrict(districtFilter);
  const villages = getVillagesByTehsil(districtFilter, tehsilFilter);

  const fetchUsers = () => {
    setLoading(true);
    superAdminApi
      .getUsers({
        search,
        paymentStatus: statusFilter,
        verificationStage: stageFilter,
        district: districtFilter,
        tehsil: tehsilFilter,
        village: villageFilter,
      })
      .then((res) => {
        setUsers(res);
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchUsers();
  }, [search, statusFilter, stageFilter, districtFilter, tehsilFilter, villageFilter]);

  const handleDistrictChange = (dist: string) => {
    setDistrictFilter(dist);
    setTehsilFilter('');
    setVillageFilter('');
    setCurrentPage(1);
  };

  const handleTehsilChange = (teh: string) => {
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
    setDistrictFilter('');
    setTehsilFilter('');
    setVillageFilter('');
    setCurrentPage(1);
  };

  const hasActiveFilters = Boolean(
    search || statusFilter !== 'all' || stageFilter !== 'all' || districtFilter || tehsilFilter || villageFilter,
  );

  const handleVerifyPayment = async (u: UserRecord) => {
    const confirmed = await showAlert.confirm(
      'शुल्क सत्यापन (Verify Payment)',
      `क्या आपने बैंक खाता स्टेटमेंट (Bank Statement) चेक कर लिया है और सदस्य "${u.name}" (पंजीयन: ${u.regId}) का ₹500 शुल्क प्राप्त हो गया है?`,
      'हाँ, सत्यापित करें (Mark Paid)',
      'रद्द करें',
    );

    if (confirmed) {
      try {
        showAlert.loading('सत्यापित किया जा रहा है...', 'कृपया प्रतीक्षा करें');
        await superAdminApi.updateUserPaymentStatus(u.id, 'paid');
        showAlert.close();
        await showAlert.success(
          'सत्यापन सफल (Payment Verified)',
          `सदस्य "${u.name}" का भुगतान स्थिति सफलतापूर्वक "भुगतान संपन्न (Paid)" में अपडेट कर दी गई है। अब सदस्य अपना प्रमाण-पत्र डाउनलोड कर सकते हैं।`,
        );
        fetchUsers();
      } catch (err: any) {
        showAlert.close();
        await showAlert.error(
          'त्रुटि (Error)',
          err?.response?.data?.message || 'भुगतान स्थिति अपडेट करने में विफल।',
        );
      }
    }
  };

  const handleMarkUnpaid = async (u: UserRecord) => {
    const confirmed = await showAlert.confirm(
      'भुगतान स्थिति बदलें',
      `क्या आप सदस्य "${u.name}" का भुगतान स्थिति "अदत्त (Unpaid)" करना चाहते हैं?`,
      'हाँ, अदत्त करें',
      'रद्द करें',
    );

    if (confirmed) {
      try {
        showAlert.loading('अपडेट किया जा रहा है...', 'कृपया प्रतीक्षा करें');
        await superAdminApi.updateUserPaymentStatus(u.id, 'unpaid');
        showAlert.close();
        await showAlert.success('अपडेट हुआ', 'स्थिति अदत्त में बदल दी गई है।');
        fetchUsers();
      } catch (err: any) {
        showAlert.close();
        await showAlert.error('त्रुटि', 'अपडेट करने में विफल।');
      }
    }
  };

  const handleCreateOrUpdateUser = async (formData: Partial<UserRecord>) => {
    try {
      showAlert.loading('सहेजा जा रहा है...', 'कृपया प्रतीक्षा करें');
      if (editingUser) {
        await superAdminApi.updateUser(editingUser.id, formData);
        showAlert.close();
        await showAlert.success(
          'उपयोगकर्ता विवरण अपडेट हुआ (User Updated)',
          `सदस्य "${formData.name}" का विवरण सफलतापूर्वक सहेज लिया गया है।`,
        );
      } else {
        await superAdminApi.createUser(formData);
        showAlert.close();
        await showAlert.success(
          'उपयोगकर्ता सफलतापूर्वक जोड़ा गया (User Created)',
          `नया सदस्य "${formData.name}" सफलतापूर्वक जोड़ दिया गया है।`,
        );
      }
      setIsFormOpen(false);
      setEditingUser(null);
      fetchUsers();
    } catch (err: any) {
      showAlert.close();
      await showAlert.error(
        'त्रुटि (Error)',
        err?.response?.data?.message || 'उपयोगकर्ता डेटा सहेजने में विफल।',
      );
    }
  };

  const handleDeleteUser = async (u: UserRecord) => {
    const confirmed = await showAlert.confirm(
      t.deleteConfirmTitle,
      t.deleteConfirmMessage.replace('{name}', u.name),
      t.delete,
      t.cancel,
    );

    if (confirmed) {
      try {
        showAlert.loading('हटाया जा रहा है...', 'कृपया प्रतीक्षा करें');
        await superAdminApi.deleteUser(u.id);
        showAlert.close();
        await showAlert.success(
          'उपयोगकर्ता हटाया गया (User Deleted)',
          `सदस्य "${u.name}" को सफलतापूर्वक सूची से हटा दिया गया है।`,
        );
        fetchUsers();
      } catch (err: any) {
        showAlert.close();
        await showAlert.error(
          'त्रुटि (Error)',
          err?.response?.data?.message || 'उपयोगकर्ता हटाने में समस्या आई।',
        );
      }
    }
  };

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
          <span className="text-xs text-slate-500 truncate hidden sm:inline">{t.superAdminUsersSubtitle}</span>
        </div>

        <button
          type="button"
          onClick={handleExportCSV}
          className="inline-flex items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50 transition"
        >
          <Download size={14} className="text-teal-700" />
          {t.exportCsv}
        </button>
      </div>

      {/* Filter Card */}
      <div className="rounded-2xl border border-teal-100 bg-gradient-to-br from-teal-50/80 via-white to-cyan-50/40 p-3 shadow-xs">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2">
            <SearchBar value={search} onChange={(val) => { setSearch(val); setCurrentPage(1); }} placeholder={t.searchPlaceholder} />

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

            <div className="relative flex items-center">
              <ListFilter size={14} className="pointer-events-none absolute left-3 text-teal-700/70" />
              <select
                value={tehsilFilter}
                disabled={!districtFilter}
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

            <div className="relative flex items-center">
              <MapPin size={14} className="pointer-events-none absolute left-3 text-slate-400" />
              <select
                value={villageFilter}
                disabled={!tehsilFilter}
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
                  { label: t.superAdminPending, value: 'SUPERADMIN_PENDING' },
                  { label: t.districtPending, value: 'DISTRICT_PENDING' },
                  { label: t.tehsilPending, value: 'TEHSIL_PENDING' },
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
                  { label: t.verificationPending, value: 'pending' },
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
                  const allowVerify = canActorVerifyUser('SUPERADMIN', u);
                  const allowReject = canActorRejectUser('SUPERADMIN', u);
                  return (
                  <tr key={u.id} className={TR_CLASS}>
                    <td className={REG_ID_TD_CLASS}>{u.regId}</td>
                    <td className={`${TD_CLASS} font-bold text-slate-900 whitespace-nowrap`}>{u.name}</td>
                    <td className={`${TD_CLASS} text-slate-600 whitespace-nowrap`}>{u.fatherName || '-'}</td>
                    <td className={`${TD_CLASS} text-slate-600 whitespace-nowrap`}>{u.district || '-'}</td>
                    <td className={`${TD_CLASS} text-slate-600 text-xs whitespace-nowrap`}>{u.tehsil || '-'}</td>
                    <td className={`${TD_CLASS} whitespace-nowrap`}>
                      <div className="flex items-center gap-1.5">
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
                                onSuccess: () => fetchUsers(),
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
                      <div className="flex items-center gap-1.5">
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
                        {u.paymentStatus !== 'paid' ? (
                          <button
                            type="button"
                            onClick={() => handleVerifyPayment(u)}
                            className="inline-flex items-center gap-1 whitespace-nowrap text-[10px] font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-1.5 py-0.5 rounded-md transition"
                            title={t.verifyPayment}
                          >
                            <CheckCircle2 size={11} />
                            {t.verifyAction}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleMarkUnpaid(u)}
                            className="text-[10px] font-medium text-slate-400 hover:text-rose-600 transition whitespace-nowrap"
                            title={t.unpaid}
                          >
                            ×
                          </button>
                        )}
                      </div>
                    </td>
                    <td className={ACTIONS_TD_CLASS}>
                      <div className="inline-flex items-center gap-1">
                        {allowReject && (
                          <button
                            type="button"
                            onClick={() =>
                              promptAndExecuteVerification({
                                user: u,
                                action: 'REJECT',
                                actorRole: 'SUPERADMIN',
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
                          onClick={() => navigate(`/superadmin/users/${u.id}`)}
                          title={t.viewDetails}
                          className="grid h-7 w-7 place-items-center rounded-full border border-teal-200 bg-teal-50/50 text-teal-700 hover:bg-teal-100 transition"
                        >
                          <Eye size={14} />
                        </button>

                        <button
                          onClick={() => navigate(`/superadmin/users/${u.id}?edit=true`)}
                          title={t.edit}
                          className="grid h-7 w-7 place-items-center rounded-full border border-sky-200 bg-sky-50/50 text-sky-600 hover:bg-sky-100 transition"
                        >
                          <Edit3 size={14} />
                        </button>

                        <button
                          onClick={() => handleDeleteUser(u)}
                          title={t.delete}
                          className="grid h-7 w-7 place-items-center rounded-full border border-rose-200 bg-rose-50/50 text-rose-600 hover:bg-rose-100 transition"
                        >
                          <Trash2 size={14} />
                        </button>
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

      <UserFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingUser(null);
        }}
        onSubmit={handleCreateOrUpdateUser}
        initialData={editingUser}
      />
    </div>
  );
};
