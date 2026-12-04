import React, { useEffect, useState } from 'react';
import { ShieldCheck, Settings, KeyRound, UserPlus, MapPin } from 'lucide-react';
import { superAdminApi } from '../../../api/superAdmin.api';
import type { AdminUser } from '../../../types/user.types';
import type { AdminPermissions } from '../../../permissions/permissions.constants';
import { LoadingState } from '../../../components/common/LoadingState';
import { AdminPermissionModal } from '../components/AdminPermissionModal';
import { SetAdminCredentialsModal } from '../components/SetAdminCredentialsModal';
import { AddAdminModal } from '../components/AddAdminModal';
import { useLanguage } from '../../../contexts/LanguageContext';
import { useAuth } from '../../../contexts/AuthContext';
import { showAlert } from '../../../utils/alert';

export const SuperAdminAdminsPage: React.FC = () => {
  const { t } = useLanguage();
  const { updateAdminPermissions: updateAuthSessionPerms } = useAuth();
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [managingAdmin, setManagingAdmin] = useState<AdminUser | null>(null);
  const [credModalAdmin, setCredModalAdmin] = useState<AdminUser | null>(null);
  const [isAddAdminOpen, setIsAddAdminOpen] = useState(false);

  const fetchAdmins = () => {
    setLoading(true);
    superAdminApi.getAdmins().then((res) => {
      setAdmins(res);
      setLoading(false);
    });
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleSavePermissions = async (adminId: string, permissions: AdminPermissions) => {
    try {
      showAlert.loading(t.saving, t.loading);
      await superAdminApi.updateAdminPermissions(adminId, permissions);
      updateAuthSessionPerms(permissions);
      showAlert.close();
      await showAlert.success(
        t.saveChanges,
        'एडमिन के एक्सेस अधिकार सफलतापूर्वक अपडेट कर दिए गए हैं।'
      );
      fetchAdmins();
    } catch (err: any) {
      showAlert.close();
      await showAlert.error(
        t.errorOccurred,
        err?.response?.data?.message || 'अनुमतियाँ अपडेट करने में समस्या आई।'
      );
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900">{t.adminManagement}</h2>
          <p className="text-xs text-slate-500">{t.adminAdminsSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddAdminOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-primary-hover transition"
        >
          <UserPlus size={16} />
          {t.addAreaAdmin}
        </button>
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-xs font-extrabold uppercase text-slate-800 border-b border-slate-300">
              <tr>
                <th className="p-4">{t.adminName}</th>
                <th className="p-4">{t.email}</th>
                <th className="p-4">{t.role}</th>
                <th className="p-4">{t.assignedArea}</th>
                <th className="p-4">{t.allStatuses}</th>
                <th className="p-4 text-right">{t.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {admins.map((adm) => {
                const roleLabel =
                  adm.role === 'SUPERADMIN'
                    ? t.roleSuperAdmin
                    : adm.role === 'TEHSIL_ADMIN'
                      ? t.roleTehsilAdmin
                      : adm.role === 'DISTRICT_ADMIN'
                        ? t.roleDistrictAdmin
                        : t.roleAdmin;

                const roleBadgeClass =
                  adm.role === 'SUPERADMIN'
                    ? 'bg-rose-100 text-rose-800'
                    : adm.role === 'DISTRICT_ADMIN'
                      ? 'bg-indigo-100 text-indigo-800'
                      : adm.role === 'TEHSIL_ADMIN'
                        ? 'bg-teal-100 text-teal-800'
                        : 'bg-sky-100 text-sky-800';

                const areaText =
                  adm.role === 'TEHSIL_ADMIN'
                    ? [adm.assignedTehsil, adm.assignedDistrict].filter(Boolean).join(', ')
                    : adm.role === 'DISTRICT_ADMIN'
                      ? adm.assignedDistrict || '-'
                      : adm.role === 'SUPERADMIN'
                        ? 'All Areas'
                        : '-';

                return (
                <tr key={adm.id} className="hover:bg-slate-50/70 transition">
                  <td className="p-4 font-bold text-slate-900">{adm.name}</td>
                  <td className="p-4 text-slate-600">{adm.email}</td>
                  <td className="p-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${roleBadgeClass}`}
                    >
                      {roleLabel}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
                      <MapPin size={12} className="text-teal-700 shrink-0" />
                      {areaText || '-'}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                      {t.active}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setCredModalAdmin(adm)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-extrabold text-amber-800 shadow-xs hover:bg-amber-100 transition"
                        title={t.setCredentials}
                      >
                        <KeyRound size={14} className="text-amber-700" />
                        {t.setCredentials}
                      </button>

                      {adm.role !== 'SUPERADMIN' ? (
                        <button
                          onClick={() => setManagingAdmin(adm)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-extrabold text-teal-800 shadow-xs hover:bg-teal-100 transition"
                        >
                          <Settings size={14} />
                          {t.managePermissions}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 font-bold flex items-center gap-1">
                          <ShieldCheck size={14} className="text-rose-500" /> {t.superAdminBadge}
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <AddAdminModal
        isOpen={isAddAdminOpen}
        onClose={() => setIsAddAdminOpen(false)}
        onSuccess={fetchAdmins}
      />

      <AdminPermissionModal
        isOpen={Boolean(managingAdmin)}
        onClose={() => setManagingAdmin(null)}
        admin={managingAdmin}
        onSavePermissions={handleSavePermissions}
      />

      <SetAdminCredentialsModal
        isOpen={Boolean(credModalAdmin)}
        onClose={() => setCredModalAdmin(null)}
        targetUser={credModalAdmin}
        onSuccess={fetchAdmins}
      />
    </div>
  );
};
