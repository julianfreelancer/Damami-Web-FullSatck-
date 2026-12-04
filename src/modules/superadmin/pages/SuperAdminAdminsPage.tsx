import React, { useEffect, useState } from 'react';
import { ShieldCheck, Settings, KeyRound, UserPlus, MapPin } from 'lucide-react';
import { superAdminApi } from '../../../api/superAdmin.api';
import type { AdminUser } from '../../../types/user.types';
import type { AdminPermissions } from '../../../permissions/permissions.constants';
import { LoadingState } from '../../../components/common/LoadingState';
import {
  ACTIONS_TD_CLASS,
  StatusPill,
  TABLE_CARD_CLASS,
  TABLE_CLASS,
  TBODY_CLASS,
  TD_CLASS,
  THEAD_CLASS,
  TH_CLASS,
  TR_CLASS,
  type PillTone,
} from '../../../components/common/TablePrimitives';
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

      <div className={TABLE_CARD_CLASS}>
        <div className="overflow-x-auto">
          <table className={TABLE_CLASS}>
            <thead className={THEAD_CLASS}>
              <tr>
                <th className={TH_CLASS}>{t.adminName}</th>
                <th className={TH_CLASS}>{t.role}</th>
                <th className={TH_CLASS}>{t.assignedArea}</th>
                <th className={TH_CLASS}>{t.status}</th>
                <th className={`${TH_CLASS} text-right`}>{t.actions}</th>
              </tr>
            </thead>
            <tbody className={TBODY_CLASS}>
              {admins.map((adm) => {
                const roleLabel =
                  adm.role === 'SUPERADMIN'
                    ? t.roleSuperAdmin
                    : adm.role === 'TEHSIL_ADMIN'
                      ? t.roleTehsilAdmin
                      : adm.role === 'DISTRICT_ADMIN'
                        ? t.roleDistrictAdmin
                        : t.roleAdmin;

                const roleTone: PillTone =
                  adm.role === 'SUPERADMIN'
                    ? 'rose'
                    : adm.role === 'DISTRICT_ADMIN'
                      ? 'indigo'
                      : adm.role === 'TEHSIL_ADMIN'
                        ? 'teal'
                        : 'sky';

                const avatarClass =
                  adm.role === 'SUPERADMIN'
                    ? 'bg-rose-600'
                    : adm.role === 'DISTRICT_ADMIN'
                      ? 'bg-indigo-600'
                      : adm.role === 'TEHSIL_ADMIN'
                        ? 'bg-teal-700'
                        : 'bg-sky-600';

                const areaText =
                  adm.role === 'TEHSIL_ADMIN'
                    ? [adm.assignedTehsil, adm.assignedDistrict].filter(Boolean).join(', ')
                    : adm.role === 'DISTRICT_ADMIN'
                      ? adm.assignedDistrict || '-'
                      : adm.role === 'SUPERADMIN'
                        ? 'All Areas'
                        : '-';

                return (
                <tr key={adm.id} className={TR_CLASS}>
                  <td className={TD_CLASS}>
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl text-xs font-black text-white shadow-2xs ${avatarClass}`}>
                        {(adm.name || 'A').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 whitespace-nowrap truncate">{adm.name}</p>
                        <p className="text-xs text-slate-500 truncate">{adm.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className={`${TD_CLASS} whitespace-nowrap`}>
                    <StatusPill tone={roleTone}>{roleLabel}</StatusPill>
                  </td>
                  <td className={`${TD_CLASS} whitespace-nowrap`}>
                    {areaText && areaText !== '-' ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <MapPin size={13} className="text-teal-700 shrink-0" />
                        <span>{areaText}</span>
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">-</span>
                    )}
                  </td>
                  <td className={`${TD_CLASS} whitespace-nowrap`}>
                    <StatusPill tone="emerald" showDot>
                      {t.active}
                    </StatusPill>
                  </td>
                  <td className={ACTIONS_TD_CLASS}>
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setCredModalAdmin(adm)}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 transition"
                        title={t.setCredentials}
                      >
                        <KeyRound size={13} className="text-amber-700 shrink-0" />
                        <span>{t.setCredentials}</span>
                      </button>

                      {adm.role !== 'SUPERADMIN' ? (
                        <button
                          type="button"
                          onClick={() => setManagingAdmin(adm)}
                          className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-800 hover:bg-teal-100 transition"
                        >
                          <Settings size={13} className="shrink-0" />
                          <span>{t.managePermissions}</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700">
                          <ShieldCheck size={13} className="text-rose-600 shrink-0" />
                          <span>{t.superAdminBadge}</span>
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
