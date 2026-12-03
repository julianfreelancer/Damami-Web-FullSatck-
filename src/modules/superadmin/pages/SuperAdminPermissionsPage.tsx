import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  Check,
  X,
  RotateCcw,
  Save,
  Search,
  Sliders,
  Sparkles,
  KeyRound,
} from 'lucide-react';
import { superAdminApi } from '../../../api/superAdmin.api';
import type { AdminUser } from '../../../types/user.types';
import {
  type AdminPermissions,
  type PermissionKey,
  PERMISSION_LABELS,
  DEFAULT_ADMIN_PERMISSIONS,
} from '../../../permissions/permissions.constants';
import { LoadingState } from '../../../components/common/LoadingState';
import { showAlert } from '../../../utils/alert';
import { useAuth } from '../../../contexts/AuthContext';
import { SetAdminCredentialsModal } from '../components/SetAdminCredentialsModal';
import { useLanguage } from '../../../contexts/LanguageContext';

const ALL_PERMISSION_KEYS: PermissionKey[] = [
  'dashboard',
  'users',
  'paidUsers',
  'unpaidUsers',
  'certificates',
  'payments',
  'reports',
  'analytics',
  'updateUser',
];

export const SuperAdminPermissionsPage: React.FC = () => {
  const { language, t } = useLanguage();
  const { updateAdminPermissions: updateAuthSessionPerms } = useAuth();
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [localPermissions, setLocalPermissions] = useState<Record<string, AdminPermissions>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [credModalAdmin, setCredModalAdmin] = useState<AdminUser | null>(null);

  const fetchAdmins = async () => {
    setLoading(true);
    const list = await superAdminApi.getAdmins();
    setAdmins(list);
    const map: Record<string, AdminPermissions> = {};
    list.forEach((adm) => {
      map[adm.id] = { ...DEFAULT_ADMIN_PERMISSIONS, ...(adm.permissions || {}) };
    });
    setLocalPermissions(map);
    setLoading(false);
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleToggle = (adminId: string, key: PermissionKey) => {
    setLocalPermissions((prev) => {
      const current = prev[adminId] || { ...DEFAULT_ADMIN_PERMISSIONS };
      return {
        ...prev,
        [adminId]: {
          ...current,
          [key]: !current[key],
        },
      };
    });
  };

  const applyPreset = (adminId: string, preset: 'FULL' | 'READONLY' | 'DEFAULT') => {
    setLocalPermissions((prev) => {
      let nextPerms: AdminPermissions;
      if (preset === 'FULL') {
        nextPerms = {
          dashboard: true,
          users: true,
          paidUsers: true,
          unpaidUsers: true,
          certificates: true,
          payments: true,
          reports: true,
          analytics: true,
          updateUser: true,
        };
      } else if (preset === 'READONLY') {
        nextPerms = {
          dashboard: true,
          users: true,
          paidUsers: true,
          unpaidUsers: false,
          certificates: true,
          payments: false,
          reports: false,
          analytics: true,
          updateUser: false,
        };
      } else {
        nextPerms = { ...DEFAULT_ADMIN_PERMISSIONS };
      }

      return {
        ...prev,
        [adminId]: nextPerms,
      };
    });
  };

  const handleSaveAdminPermissions = async (admin: AdminUser) => {
    const perms = localPermissions[admin.id];
    if (!perms) return;

    setSavingId(admin.id);
    try {
      showAlert.loading(language === 'hi' ? 'अनुमतियाँ अद्यतन की जा रही हैं...' : 'Updating permissions...', language === 'hi' ? 'कृपया प्रतीक्षा करें' : 'Please wait');
      await superAdminApi.updateAdminPermissions(admin.id, perms);
      updateAuthSessionPerms(perms);
      showAlert.close();
      await showAlert.success(
        language === 'hi' ? 'अनुमतियाँ सुरक्षित की गईं!' : 'Permissions Saved!',
        language === 'hi' ? `एडमिन "${admin.name}" के अधिकार सफलतापूर्वक अपडेट कर दिए गए हैं।` : `Admin "${admin.name}" permissions updated successfully.`,
      );
      fetchAdmins();
    } catch (err: any) {
      showAlert.close();
      await showAlert.error(
        language === 'hi' ? 'त्रुटि' : 'Error',
        err?.response?.data?.message || (language === 'hi' ? 'अनुमतियाँ सहेजने में विफल।' : 'Failed to save permissions.'),
      );
    } finally {
      setSavingId(null);
    }
  };

  const filteredAdmins = admins.filter(
    (a) =>
      a.name.toLowerCase().includes(search.toLowerCase()) ||
      a.email.toLowerCase().includes(search.toLowerCase()),
  );

  if (loading) return <LoadingState />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Sliders className="text-teal-700" size={24} />
            {language === 'hi' ? 'एडमिन अधिकार प्रबंधन' : 'Admin Permissions Matrix'}
          </h2>
          <p className="text-xs text-slate-500">
            {language === 'hi' ? 'प्रत्येक एडमिन के लिए मॉड्यूल स्तर पर बारीक अधिकार निर्धारित करें' : 'Configure granular module permissions and access control for each admin'}
          </p>
        </div>
        <button
          onClick={fetchAdmins}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition shadow-2xs"
        >
          <RotateCcw size={14} /> {t.reset}
        </button>
      </div>

      {/* Search & Info Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={language === 'hi' ? 'एडमिन का नाम अथवा ईमेल खोजें...' : 'Search admin by name or email...'}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-xs font-semibold text-slate-800 outline-none focus:border-teal-600 focus:bg-white"
          />
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-1 rounded-lg">
            <Check size={13} /> {language === 'hi' ? 'सक्रिय' : 'Allowed'}
          </span>
          <span className="inline-flex items-center gap-1 bg-rose-50 text-rose-800 border border-rose-200 px-2 py-1 rounded-lg">
            <X size={13} /> {language === 'hi' ? 'प्रतिबंधित' : 'Denied'}
          </span>
        </div>
      </div>

      {/* Permissions Matrix Cards per Admin */}
      <div className="space-y-3">
        {filteredAdmins.map((adm) => {
          const isSuper = adm.role === "SUPERADMIN";
          const perms =
            localPermissions[adm.id] || { ...DEFAULT_ADMIN_PERMISSIONS };
          const isSaving = savingId === adm.id;

          return (
            <div
              key={adm.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
            >
              {/* ================= HEADER ================= */}
              <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-3">

                {/* Admin Info */}
                <div className="flex min-w-[210px] flex-1 items-center gap-2.5">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-teal-700 text-sm font-black text-white">
                    {adm.name.charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h3 className="truncate text-sm font-extrabold text-slate-900">
                        {adm.name}
                      </h3>

                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-black uppercase ${isSuper
                            ? "bg-rose-100 text-rose-700"
                            : "bg-sky-100 text-sky-700"
                          }`}
                      >
                        {isSuper ? (language === 'hi' ? 'सुपर एडमिन' : 'Super Admin') : (language === 'hi' ? 'एडमिन' : 'Admin')}
                      </span>
                    </div>

                    <p className="truncate text-[10px] font-medium text-slate-500">
                      {adm.email}
                    </p>
                  </div>
                </div>

                {/* Actions */}
                {!isSuper ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="mr-1 flex items-center gap-1 text-[10px] font-bold text-slate-400">
                      <Sparkles size={12} className="text-teal-600" />
                      {language === 'hi' ? 'प्रीसेट' : 'Presets'}
                    </span>

                    <button
                      type="button"
                      onClick={() => applyPreset(adm.id, "DEFAULT")}
                      className="whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-bold text-slate-600 transition hover:bg-slate-100"
                    >
                      {language === 'hi' ? 'डिफ़ॉल्ट' : 'Default'}
                    </button>

                    <button
                      type="button"
                      onClick={() => applyPreset(adm.id, "READONLY")}
                      className="whitespace-nowrap rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[10px] font-bold text-sky-700 transition hover:bg-sky-100"
                    >
                      {language === 'hi' ? 'केवल देखने हेतु' : 'Read-Only'}
                    </button>

                    <button
                      type="button"
                      onClick={() => applyPreset(adm.id, "FULL")}
                      className="whitespace-nowrap rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-[10px] font-bold text-teal-700 transition hover:bg-teal-100"
                    >
                      {language === 'hi' ? 'पूर्ण एडमिन' : 'Full Admin'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setCredModalAdmin(adm)}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-amber-900 shadow-sm transition hover:bg-amber-100"
                      title={language === 'hi' ? 'पासवर्ड व लॉगिन विवरण सेट करें' : 'Set credentials'}
                    >
                      <KeyRound size={12} className="text-amber-700" />
                      {language === 'hi' ? 'लॉगिन/पासवर्ड' : 'Credentials'}
                    </button>

                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSaveAdminPermissions(adm)}
                      className="ml-1 inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-teal-700 px-3 py-1.5 text-[10px] font-black text-white shadow-sm transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Save size={12} />
                      {isSaving ? (language === 'hi' ? 'सहेजा जा रहा है...' : 'Saving...') : (language === 'hi' ? 'सहेजें' : 'Save')}
                    </button>
                  </div>
                ) : (
                  <div className="ml-auto flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCredModalAdmin(adm)}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-amber-900 shadow-sm transition hover:bg-amber-100"
                      title={language === 'hi' ? 'पासवर्ड व लॉगिन विवरण सेट करें' : 'Set credentials'}
                    >
                      <KeyRound size={12} className="text-amber-700" />
                      {language === 'hi' ? 'लॉगिन/पासवर्ड' : 'Credentials'}
                    </button>
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[10px] font-black text-rose-700">
                      <ShieldCheck size={13} />
                      {language === 'hi' ? 'पूर्ण सुपर एडमिन' : 'Full Super Admin'}
                    </span>
                  </div>
                )}
              </div>

              {/* ================= PERMISSIONS ================= */}
              <div className="p-3">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {ALL_PERMISSION_KEYS.map((key) => {
                    const isGranted = isSuper ? true : Boolean(perms[key]);
                    const labelObj = PERMISSION_LABELS[key];

                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={isSuper}
                        onClick={() => handleToggle(adm.id, key)}
                        className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition ${isSuper
                            ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-80"
                            : isGranted
                              ? "border-teal-200 bg-teal-50/40 hover:bg-teal-50"
                              : "border-slate-200 bg-white hover:bg-slate-50"
                          }`}
                      >
                        {/* Label */}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold leading-tight text-slate-800">
                            {language === 'hi' ? labelObj.hi : labelObj.en}
                          </p>
                        </div>

                        {/* Status */}
                        <span
                          className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg transition ${isGranted
                              ? "bg-teal-700 text-white shadow-sm"
                              : "bg-slate-100 text-slate-400"
                            }`}
                        >
                          {isGranted ? (
                            <Check size={13} strokeWidth={3} />
                          ) : (
                            <X size={12} />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <SetAdminCredentialsModal
        isOpen={Boolean(credModalAdmin)}
        onClose={() => setCredModalAdmin(null)}
        targetUser={credModalAdmin}
        onSuccess={fetchAdmins}
      />
    </div>
  );
};
