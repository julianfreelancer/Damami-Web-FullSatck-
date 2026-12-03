import React, { useEffect, useState } from 'react';
import { Eye, Edit3, ShieldCheck, ShieldAlert, RotateCcw, Filter, Download } from 'lucide-react';
import { adminApi } from '../../../api/admin.api';
import type { UserRecord } from '../../../types/user.types';
import { SearchBar } from '../../../components/common/SearchBar';
import { FilterDropdown } from '../../../components/common/FilterDropdown';
import { Pagination } from '../../../components/common/Pagination';
import { LoadingState } from '../../../components/common/LoadingState';
import { EmptyState } from '../../../components/common/EmptyState';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useAuth } from '../../../contexts/AuthContext';
import { hasPermission } from '../../../permissions/permission.utils';
import { useNavigate } from '@/lib/router';
import { getDistricts, getTehsilsByDistrict, getVillagesByTehsil } from '../../../utils/locationData';
import { showAlert } from '../../../utils/alert';

export const AdminUsersPage: React.FC = () => {
  const { t } = useLanguage();
  const { role, permissions } = useAuth();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [districtFilter, setDistrictFilter] = useState('');
  const [tehsilFilter, setTehsilFilter] = useState('');
  const [villageFilter, setVillageFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const navigate = useNavigate();

  const canUpdate = role === 'SUPERADMIN' || hasPermission(role, permissions, 'updateUser');

  const districts = getDistricts();
  const tehsils = getTehsilsByDistrict(districtFilter);
  const villages = getVillagesByTehsil(districtFilter, tehsilFilter);

  const fetchUsers = () => {
    setLoading(true);
    adminApi
      .getUsers({
        search,
        paymentStatus: statusFilter,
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
  }, [search, statusFilter, districtFilter, tehsilFilter, villageFilter]);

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
    setDistrictFilter('');
    setTehsilFilter('');
    setVillageFilter('');
    setCurrentPage(1);
  };

  const hasActiveFilters = Boolean(
    search || statusFilter !== 'all' || districtFilter || tehsilFilter || villageFilter,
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">{t.users}</h2>
          <p className="text-xs text-slate-500">{t.adminUsersSubtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs hover:bg-slate-50 transition"
          >
            <Download size={14} className="text-teal-700" />
            {t.exportCsv}
          </button>
          <div className="flex items-center gap-2 rounded-xl bg-teal-50 border border-teal-200 px-3 py-2 text-xs font-bold text-teal-800">
            {canUpdate ? <ShieldCheck size={16} className="text-teal-700" /> : <ShieldAlert size={16} className="text-amber-700" />}
            <span>{canUpdate ? t.adminUpdateAccess : t.readOnlyAdmin}</span>
          </div>
        </div>
      </div>

      {/* Filter Section */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <div className="flex-1 w-full">
            <SearchBar value={search} onChange={(val) => { setSearch(val); setCurrentPage(1); }} placeholder={t.searchPlaceholder} />
          </div>
          <div className="w-full sm:w-auto">
            <FilterDropdown
              value={statusFilter}
              onChange={(val) => { setStatusFilter(val); setCurrentPage(1); }}
              options={[
                { label: t.allStatuses, value: 'all' },
                { label: t.paid, value: 'paid' },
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
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-xs font-extrabold uppercase text-slate-800 border-b border-slate-300">
                <tr>
                  <th className="p-4">{t.regId}</th>
                  <th className="p-4">{t.name}</th>
                  <th className="p-4">{t.fatherName}</th>
                  <th className="p-4">{t.cityDistrict}</th>
                  <th className="p-4">{t.tehsilLabel}</th>
                  <th className="p-4">{t.paymentStatus}</th>
                  <th className="p-4 text-right">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {paginatedUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 transition">
                    <td className="p-4 font-bold text-teal-800">{u.regId}</td>
                    <td className="p-4 font-bold text-slate-800">{u.name}</td>
                    <td className="p-4 text-slate-600">{u.fatherName}</td>
                    <td className="p-4 text-slate-600">{u.district}</td>
                    <td className="p-4 text-slate-600 text-xs">{u.tehsil || '-'}</td>
                    <td className="p-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          u.paymentStatus === 'paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {u.paymentStatus === 'paid' ? t.paid : t.unpaid}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => navigate(`/admin/users/${u.id}`)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-extrabold text-slate-700 shadow-xs hover:bg-slate-100 transition"
                          title={t.viewDetails}
                        >
                          <Eye size={14} className="text-teal-700" />
                          <span>{t.viewDetails}</span>
                        </button>

                        {canUpdate && (
                          <button
                            onClick={() => navigate(`/admin/users/${u.id}?edit=true`)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-extrabold text-teal-800 shadow-xs hover:bg-teal-100 transition"
                            title={t.editUser}
                          >
                            <Edit3 size={14} />
                            <span>{t.edit}</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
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
