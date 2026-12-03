import React, { useEffect, useState } from 'react';
import { ShieldCheck, Settings, KeyRound } from 'lucide-react';
import { superAdminApi } from '../../../api/superAdmin.api';
import type { AdminUser } from '../../../types/user.types';
import type { AdminPermissions } from '../../../permissions/permissions.constants';
import { LoadingState } from '../../../components/common/LoadingState';
import { AdminPermissionModal } from '../components/AdminPermissionModal';
import { SetAdminCredentialsModal } from '../components/SetAdminCredentialsModal';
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
      <div>
        <h2 className="text-2xl font-black text-slate-900">{t.adminManagement}</h2>
        <p className="text-xs text-slate-500">{t.adminAdminsSubtitle}</p>
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100 text-xs font-extrabold uppercase text-slate-800 border-b border-slate-300">
              <tr>
                <th className="p-4">{t.adminName}</th>
                <th className="p-4">{t.email}</th>
                <th className="p-4">{t.role}</th>
                <th className="p-4">{t.allStatuses}</th>
                <th className="p-4 text-right">{t.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {admins.map((adm) => (
                <tr key={adm.id} className="hover:bg-slate-50/70 transition">
                  <td className="p-4 font-bold text-slate-900">{adm.name}</td>
                  <td className="p-4 text-slate-600">{adm.email}</td>
                  <td className="p-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        adm.role === 'SUPERADMIN'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-sky-100 text-sky-800'
                      }`}
                    >
                      {adm.role === 'SUPERADMIN' ? t.roleSuperAdmin : t.roleAdmin}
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

                      {adm.role === 'ADMIN' ? (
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
              ))}
            </tbody>
          </table>
        </div>
      </div>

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
