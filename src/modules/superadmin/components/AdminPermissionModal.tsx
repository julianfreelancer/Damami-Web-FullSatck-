import React, { useState, useEffect } from 'react';
import { ShieldCheck, Check, Lock } from 'lucide-react';
import { Modal } from '../../../components/common/Modal';
import type { AdminUser } from '../../../types/user.types';
import { PERMISSION_LABELS, type AdminPermissions, type PermissionKey } from '../../../permissions/permissions.constants';
import { useLanguage } from '../../../contexts/LanguageContext';

interface AdminPermissionModalProps {
  isOpen: boolean;
  onClose: () => void;
  admin: AdminUser | null;
  onSavePermissions: (adminId: string, permissions: AdminPermissions) => void;
}

export const AdminPermissionModal: React.FC<AdminPermissionModalProps> = ({
  isOpen,
  onClose,
  admin,
  onSavePermissions,
}) => {
  const { language, t } = useLanguage();
  const [permissions, setPermissions] = useState<AdminPermissions | null>(null);

  useEffect(() => {
    if (admin) {
      setPermissions({ ...admin.permissions });
    }
  }, [admin]);

  if (!admin || !permissions) return null;

  const togglePermission = (key: PermissionKey) => {
    setPermissions((prev) => (prev ? { ...prev, [key]: !prev[key] } : prev));
  };

  const handleSave = () => {
    if (admin && permissions) {
      onSavePermissions(admin.id, permissions);
      onClose();
    }
  };

  const keys: PermissionKey[] = [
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

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`${t.adminPermissionTitle}: ${admin.name}`}
      maxWidth="lg"
    >
      <div className="space-y-6">
        <div className="flex items-center gap-3 rounded-2xl border border-teal-100 bg-teal-50/70 p-4">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-teal-700 text-white shrink-0">
            <ShieldCheck size={20} />
          </div>
          <div>
            <p className="text-sm font-extrabold text-teal-950">{admin.name}</p>
            <p className="text-xs text-teal-700">{admin.email} • {t.roleAdmin}</p>
          </div>
        </div>

        <div>
          <h4 className="text-xs font-black text-slate-500 uppercase tracking-wider mb-3">
            {t.permissionMatrixTitle}
          </h4>

          <div className="grid gap-3 sm:grid-cols-2">
            {keys.map((key) => {
              const active = permissions[key];
              const labelObj = PERMISSION_LABELS[key];
              const label = language === 'hi' ? labelObj.hi : labelObj.en;

              return (
                <label
                  key={key}
                  onClick={() => togglePermission(key)}
                  className={`flex cursor-pointer items-center justify-between p-3.5 rounded-2xl border transition ${
                    active
                      ? 'border-teal-600 bg-teal-50/60 shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`grid h-6 w-6 place-items-center rounded-lg border transition ${
                        active
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-300 bg-white text-slate-300'
                      }`}
                    >
                      {active ? <Check size={14} strokeWidth={3} /> : <Lock size={12} />}
                    </div>
                    <span className={`text-sm font-bold ${active ? 'text-slate-900' : 'text-slate-500'}`}>
                      {label}
                    </span>
                  </div>

                  <span
                    className={`text-[11px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      active ? 'bg-teal-200/80 text-teal-900' : 'bg-slate-200/70 text-slate-500'
                    }`}
                  >
                    {active ? (language === 'hi' ? 'सक्रिय' : 'Allowed') : (language === 'hi' ? 'अवरुद्ध' : 'Blocked')}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            {t.cancel}
          </button>
          <button
            onClick={handleSave}
            className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-extrabold text-white shadow-md shadow-teal-700/20 hover:bg-teal-800"
          >
            {t.saveChanges}
          </button>
        </div>
      </div>
    </Modal>
  );
};
