import React, { useEffect, useState } from 'react';
import { Eye, Edit3, Trash2, Filter, RotateCcw, CheckCircle2, Download, XCircle } from 'lucide-react';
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">{t.users}</h2>
          <p className="text-xs text-slate-500">{t.superAdminUsersSubtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-extrabold text-slate-700 shadow-xs hover:bg-slate-50 transition"
          >
            <Download size={16} className="text-teal-700" />
            {t.exportCsv}
          </button>
        </div>
      </div>

      {/* Filter Section */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="flex-1 w-full">
            <SearchBar value={search} onChange={(val) => { setSearch(val); setCurrentPage(1); }} placeholder={t.searchPlaceholder} />
          </div>
          <div className="w-full sm:w-auto flex flex-wrap gap-2">
            <FilterDropdown
              value={stageFilter}
              onChange={(val) => { setStageFilter(val); setCurrentPage(1); }}
              options={[
                { label: t.allVerificationStages, value: 'all' },
                { label: t.superAdminPending, value: 'SUPERADMIN_PENDING' },
                { label: t.districtPending, value: 'DISTRICT_PENDING' },
                { label: t.tehsilPending, value: 'TEHSIL_PENDING' },
                { label: t.stageVerified, value: 'VERIFIED' },
                { label: t.stageRejected, value: 'REJECTED' },
              ]}
            />
            <FilterDropdown
              value={statusFilter}
              onChange={(val) => { setStatusFilter(val); setCurrentPage(1); }}
              options={[
                { label: t.allStatuses, value: 'all' },
                { label: t.paid, value: 'paid' },
                { label: t.verificationPending, value: 'pending' },
                { label: t.unpaid, value: 'unpaid' },
              ]}
            />
          </div>
        </div>

        {/* Cascading District -> Tehsil -> Village Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          {/* District Dropdown */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1 flex items-center gap-1">
              <Filter size={12} />
              {t.cityDistrict}
            </label>
            <select
              value={districtFilter}
              onChange={(e) => handleDistrictChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-teal-600 focus:bg-white"
            >
              <option value="">{t.allDistricts}</option>
              {districts.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          {/* Tehsil Dropdown */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              {t.tehsilLabel}
            </label>
            <select
              value={tehsilFilter}
              disabled={!districtFilter}
              onChange={(e) => handleTehsilChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-teal-600 focus:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">{t.allTehsils}</option>
              {tehsils.map((teh) => (
                <option key={teh.id} value={teh.name}>
                  {teh.name}
                </option>
              ))}
            </select>
          </div>

          {/* Village Dropdown */}
          <div>
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              {t.villageLabel}
            </label>
            <select
              value={villageFilter}
              disabled={!tehsilFilter}
              onChange={(e) => handleVillageChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-teal-600 focus:bg-white disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">{t.allVillages}</option>
              {villages.map((v) => (
                <option key={v.id} value={v.name}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          {/* Reset Filters */}
          <div className="flex items-end">
            <button
              type="button"
              onClick={handleResetFilters}
              disabled={!hasActiveFilters}
              className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 py-2 px-3 text-xs font-bold text-slate-700 transition disabled:opacity-40 disabled:cursor-not-allowed"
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
                  <th className={TH_CLASS}>{t.regId}</th>
                  <th className={TH_CLASS}>{t.name}</th>
                  <th className={TH_CLASS}>{t.fatherName}</th>
                  <th className={TH_CLASS}>{t.cityDistrict}</th>
                  <th className={TH_CLASS}>{t.tehsilLabel}</th>
                  <th className={TH_CLASS}>{t.verificationStatus}</th>
                  <th className={TH_CLASS}>{t.paymentStatus}</th>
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
                        {u.paymentStatus !== 'paid' ? (
                          <button
                            type="button"
                            onClick={() => handleVerifyPayment(u)}
                            className="inline-flex items-center gap-1 whitespace-nowrap text-[11px] font-bold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-2 py-0.5 rounded-md transition shadow-2xs mt-0.5"
                            title={t.verifyPayment}
                          >
                            <CheckCircle2 size={12} />
                            {t.verifyPayment}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleMarkUnpaid(u)}
                            className="text-[10px] font-semibold text-slate-400 hover:text-rose-600 transition whitespace-nowrap"
                            title={t.unpaid}
                          >
                            {t.unpaid}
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
                                onSuccess: () => fetchUsers(),
                              })
                            }
                            title={t.rejectAction}
                            className="grid h-8 w-8 place-items-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                          >
                            <XCircle size={15} />
                          </button>
                        )}
                        <button
                          onClick={() => navigate(`/superadmin/users/${u.id}`)}
                          title={t.viewDetails}
                          className="grid h-8 w-8 place-items-center rounded-xl border border-slate-200 bg-white text-teal-700 hover:bg-teal-50"
                        >
                          <Eye size={15} />
                        </button>

                        <button
                          onClick={() => navigate(`/superadmin/users/${u.id}?edit=true`)}
                          title={t.edit}
                          className="grid h-8 w-8 place-items-center rounded-xl border border-slate-200 bg-white text-sky-600 hover:bg-sky-50 hover:border-sky-200"
                        >
                          <Edit3 size={15} />
                        </button>

                        <button
                          onClick={() => handleDeleteUser(u)}
                          title={t.delete}
                          className="grid h-8 w-8 place-items-center rounded-xl border border-slate-200 bg-white text-rose-600 hover:bg-rose-50 hover:border-rose-200"
                        >
                          <Trash2 size={15} />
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
