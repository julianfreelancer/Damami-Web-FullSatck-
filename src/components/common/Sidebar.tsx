import React from 'react';
import { NavLink } from '@/lib/router';
import {
  LayoutDashboard,
  Users,
  CheckCircle2,
  FileCheck,
  CreditCard,
  BarChart3,
  ShieldCheck,
  UserCheck,
  FileText,
  FileSpreadsheet,
  Activity,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { hasPermission } from '../../permissions/permission.utils';
import type { PermissionKey } from '../../permissions/permissions.constants';

interface MenuItem {
  path: string;
  labelKey: string;
  icon: React.ReactNode;
  permissionKey?: PermissionKey;
}

interface SidebarProps {
  onNavigate?: () => void;
  showCloseButton?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  onNavigate,
  showCloseButton = false,
  onClose,
}) => {
  const { role, permissions, user } = useAuth();
  const { t } = useLanguage();

  const superAdminMenuItems: MenuItem[] = [
    { path: '/superadmin/dashboard', labelKey: t.dashboard, icon: <LayoutDashboard size={18} /> },
    { path: '/superadmin/users', labelKey: t.users, icon: <Users size={18} /> },
    { path: '/superadmin/certificates', labelKey: t.certificates, icon: <FileCheck size={18} /> },
    { path: '/superadmin/payments', labelKey: t.payments, icon: <CreditCard size={18} /> },
    { path: '/superadmin/admins', labelKey: t.adminManagement, icon: <UserCheck size={18} /> },
    { path: '/superadmin/permissions', labelKey: t.adminPermissions, icon: <ShieldCheck size={18} /> },
    { path: '/superadmin/analytics', labelKey: t.analytics, icon: <BarChart3 size={18} /> },
    { path: '/superadmin/audit-logs', labelKey: t.auditLogs, icon: <Activity size={18} /> },
  ];

  const adminMenuItems: MenuItem[] = [
    { path: '/admin/dashboard', labelKey: t.dashboard, icon: <LayoutDashboard size={18} />, permissionKey: 'dashboard' },
    { path: '/admin/users', labelKey: t.users, icon: <Users size={18} />, permissionKey: 'users' },
    { path: '/admin/paid-users', labelKey: t.paidUsers, icon: <CheckCircle2 size={18} />, permissionKey: 'paidUsers' },
    { path: '/admin/certificates', labelKey: t.certificates, icon: <FileCheck size={18} />, permissionKey: 'certificates' },
    { path: '/admin/payments', labelKey: t.payments, icon: <CreditCard size={18} />, permissionKey: 'payments' },
    { path: '/admin/analytics', labelKey: t.analytics, icon: <BarChart3 size={18} />, permissionKey: 'analytics' },
  ];

  const userMenuItems: MenuItem[] = [
    { path: '/user/dashboard', labelKey: t.dashboard, icon: <LayoutDashboard size={18} /> },
    { path: '/information', labelKey: t.navInfo, icon: <FileText size={18} /> },
    { path: '/form', labelKey: t.navForm, icon: <FileSpreadsheet size={18} /> },
    { path: '/payment', labelKey: t.navPayment, icon: <FileCheck size={18} /> },
  ];

  let rawList: MenuItem[] = [];
  if (role === 'SUPERADMIN') rawList = superAdminMenuItems;
  else if (role === 'ADMIN') rawList = adminMenuItems;
  else rawList = userMenuItems;

  const items =
    role === 'ADMIN'
      ? rawList.filter((item) => !item.permissionKey || hasPermission('ADMIN', permissions, item.permissionKey))
      : rawList;

  return (
    <div className="flex h-full flex-col bg-white text-slate-700">
      {/* Sidebar Role Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <ShieldCheck size={17} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-black uppercase tracking-wider text-primary truncate">
              {role === 'SUPERADMIN'
                ? t.roleSuperAdmin
                : role === 'ADMIN'
                ? t.roleAdmin
                : t.roleUser}
            </p>
            {user?.name && (
              <p className="text-[11px] font-semibold text-slate-500 truncate">{user.name}</p>
            )}
          </div>
        </div>

        {showCloseButton && onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-xl bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-800 transition"
            aria-label="Close Menu"
          >
            <X size={16} />
          </button>
        ) : (
          role === 'ADMIN' && (
            <span className="shrink-0 rounded-md bg-primary/10 px-2 py-0.5 text-[10px] font-extrabold text-primary">
              {t.readOnlyBadge}
            </span>
          )
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="px-3 pb-2 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
          Navigation
        </p>
        {items.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={onNavigate}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition ${
                isActive
                  ? 'bg-primary text-white font-bold shadow-sm shadow-primary/20'
                  : 'font-semibold text-slate-600 hover:bg-slate-100/80 hover:text-primary'
              }`
            }
          >
            <span className="shrink-0">{item.icon}</span>
            <span className="truncate">{item.labelKey}</span>
          </NavLink>
        ))}
      </nav>

      {/* Bottom Notice / Footer */}
      <div className="mt-auto border-t border-slate-100 p-3">
        {role === 'ADMIN' ? (
          <div className="rounded-2xl border border-primary/15 bg-parchment p-3 text-[11px] text-text-body">
            <p className="font-bold text-primary mb-0.5">{t.permissionNoticeTitle}</p>
            <p className="leading-relaxed text-slate-600">{t.permissionNoticeDesc}</p>
          </div>
        ) : (
          <div className="rounded-2xl bg-slate-50 px-3 py-2.5 text-[11px] text-slate-500">
            <p className="font-bold text-slate-700">MP Damami Samaj</p>
            <p className="text-[10px] text-slate-400">Administrative Control Panel</p>
          </div>
        )}
      </div>
    </div>
  );
};
