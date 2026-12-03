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

export const Sidebar: React.FC = () => {
  const { role, permissions } = useAuth();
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

  const items = role === 'ADMIN'
    ? rawList.filter((item) => !item.permissionKey || hasPermission('ADMIN', permissions, item.permissionKey))
    : rawList;

  return (
    <aside className="w-full lg:w-64 bg-white text-slate-700 p-4 shrink-0 rounded-3xl border border-slate-200/80 shadow-sm">
      <div className="mb-4 px-3 py-2.5 text-xs font-black uppercase tracking-wider text-primary bg-primary/10 rounded-2xl border border-primary/20 flex items-center justify-between">
        <span>
          {role === 'SUPERADMIN'
            ? t.roleSuperAdmin
            : role === 'ADMIN'
            ? t.roleAdmin
            : t.roleUser}
        </span>
        {role === 'ADMIN' && (
          <span className="text-[10px] bg-primary/15 text-primary px-2 py-0.5 rounded-md font-extrabold">{t.readOnlyBadge}</span>
        )}
      </div>

      <nav className="space-y-1">
        {items.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                isActive
                  ? 'bg-primary text-white shadow-md shadow-primary/20 font-bold'
                  : 'text-text-body hover:bg-parchment hover:text-primary'
              }`
            }
          >
            {item.icon}
            <span>{item.labelKey}</span>
          </NavLink>
        ))}
      </nav>

      {role === 'ADMIN' && (
        <div className="mt-8 p-3 rounded-2xl bg-parchment border border-primary/20 text-[11px] text-text-body">
          <p className="font-bold text-primary mb-1">{t.permissionNoticeTitle}</p>
          <p>{t.permissionNoticeDesc}</p>
        </div>
      )}
    </aside>
  );
};
