export type PermissionKey =
  | 'dashboard'
  | 'users'
  | 'paidUsers'
  | 'unpaidUsers'
  | 'certificates'
  | 'payments'
  | 'reports'
  | 'analytics'
  | 'updateUser';

export type UserRole = 'USER' | 'ADMIN' | 'TEHSIL_ADMIN' | 'DISTRICT_ADMIN' | 'SUPERADMIN';

export const isSubAdminRole = (role?: string | null): boolean => {
  const upper = role?.toUpperCase();
  return upper === 'ADMIN' || upper === 'TEHSIL_ADMIN' || upper === 'DISTRICT_ADMIN';
};

export const isAnyAdminRole = (role?: string | null): boolean => {
  const upper = role?.toUpperCase();
  return upper === 'SUPERADMIN' || isSubAdminRole(upper);
};

export interface AdminPermissions {
  dashboard: boolean;
  users: boolean;
  paidUsers: boolean;
  unpaidUsers: boolean;
  certificates: boolean;
  payments: boolean;
  reports: boolean;
  analytics: boolean;
  updateUser: boolean;
}

export const DEFAULT_ADMIN_PERMISSIONS: AdminPermissions = {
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

export const PERMISSION_LABELS: Record<PermissionKey, { en: string; hi: string }> = {
  dashboard: { en: 'Dashboard Statistics', hi: 'डैशबोर्ड आंकड़े' },
  users: { en: 'All Users', hi: 'सभी उपयोगकर्ता' },
  paidUsers: { en: 'Paid Users', hi: 'भुगतानकर्ता उपयोगकर्ता' },
  unpaidUsers: { en: 'Unpaid Users', hi: 'बकाया उपयोगकर्ता' },
  certificates: { en: 'Certificates', hi: 'प्रमाण-पत्र' },
  payments: { en: 'Payment Records', hi: 'भुगतान रिकॉर्ड' },
  reports: { en: 'Reports', hi: 'रिपोर्ट्स' },
  analytics: { en: 'Analytics', hi: 'विश्लेषण' },
  updateUser: { en: 'Update User Details', hi: 'उपयोगकर्ता अद्यतन' },
};
