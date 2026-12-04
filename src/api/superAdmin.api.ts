import axiosInstance from './axiosInstance';
import type { UserRecord, AdminUser, DashboardStats } from '../types/user.types';
import type { AdminPermissions } from '../permissions/permissions.constants';

export const superAdminApi = {
  getUsers: async (params?: {
    search?: string;
    status?: string;
    paymentStatus?: string;
    verificationStage?: string;
    district?: string;
    tehsil?: string;
    village?: string;
  }): Promise<UserRecord[]> => {
    try {
      const res = await axiosInstance.get('/superadmin/users', { params });
      if (res.data && res.data.data) {
        return res.data.data;
      }
      return [];
    } catch (err: any) {
      console.error('Failed to fetch superadmin users:', err);
      return [];
    }
  },

  getUserById: async (id: string): Promise<UserRecord | undefined> => {
    try {
      const res = await axiosInstance.get(`/users/${id}`);
      if (res.data && res.data.data) {
        return res.data.data;
      }
      return undefined;
    } catch (err: any) {
      console.error(`Failed to fetch user ${id}:`, err);
      return undefined;
    }
  },

  createUser: async (userData: Partial<UserRecord>): Promise<UserRecord> => {
    const res = await axiosInstance.post('/superadmin/users', userData);
    if (res.data && res.data.data) {
      return res.data.data;
    }
    throw new Error(res.data?.message || 'सदस्य बनाने में विफल');
  },

  updateUser: async (id: string, userData: Partial<UserRecord>): Promise<UserRecord> => {
    const res = await axiosInstance.put(`/users/${id}`, userData);
    if (res.data && res.data.data) {
      return res.data.data;
    }
    throw new Error(res.data?.message || 'सदस्य अपडेट करने में विफल');
  },

  deleteUser: async (id: string): Promise<boolean> => {
    const res = await axiosInstance.delete(`/superadmin/users/${id}`);
    return res.data?.success ?? true;
  },

  getAdmins: async (): Promise<AdminUser[]> => {
    try {
      const res = await axiosInstance.get('/superadmin/admins');
      if (res.data && res.data.data) {
        return res.data.data;
      }
      return [];
    } catch (err: any) {
      console.error('Failed to fetch admins:', err);
      return [];
    }
  },

  createAdmin: async (payload: {
    name: string;
    email: string;
    mobile?: string;
    password: string;
    role: 'TEHSIL_ADMIN' | 'DISTRICT_ADMIN' | 'ADMIN';
    assignedDistrict?: string;
    assignedTehsil?: string;
    permissions?: AdminPermissions;
  }): Promise<AdminUser> => {
    const res = await axiosInstance.post('/superadmin/admins', payload);
    if (res.data && res.data.data) {
      return res.data.data;
    }
    throw new Error(res.data?.message || 'एडमिन बनाने में विफल');
  },

  verifyMember: async (
    userId: string,
    action: 'VERIFY' | 'REJECT' | 'REOPEN',
    remarks?: string,
  ): Promise<UserRecord> => {
    const res = await axiosInstance.patch(`/superadmin/users/${userId}/verify`, {
      action,
      remarks,
    });
    if (res.data && res.data.data) {
      return res.data.data;
    }
    throw new Error(res.data?.message || 'सत्यापन करने में विफल');
  },

  updateAdminPermissions: async (adminId: string, permissions: AdminPermissions): Promise<AdminUser> => {
    const res = await axiosInstance.patch(`/superadmin/admins/${adminId}/permissions`, { permissions });
    if (res.data && res.data.data) {
      return res.data.data;
    }
    throw new Error(res.data?.message || 'अनुमतियाँ अपडेट करने में विफल');
  },

  setAdminCredentials: async (
    adminId: string,
    credentials: {
      email?: string;
      password?: string;
      mobile?: string;
      name?: string;
      role?: string;
      assignedDistrict?: string;
      assignedTehsil?: string;
    },
  ): Promise<any> => {
    const res = await axiosInstance.put(`/superadmin/admins/${adminId}/credentials`, credentials);
    if (res.data && res.data.data) {
      return res.data.data;
    }
    throw new Error(res.data?.message || 'क्रेडेंशियल अपडेट करने में विफल');
  },

  promoteUserToAdmin: async (userId: string, permissions?: AdminPermissions): Promise<UserRecord> => {
    const res = await axiosInstance.patch(`/superadmin/users/${userId}/role`, {
      role: 'ADMIN',
      permissions,
    });
    return res.data.data;
  },

  revokeAdminRole: async (userId: string): Promise<UserRecord> => {
    const res = await axiosInstance.patch(`/superadmin/users/${userId}/role`, {
      role: 'USER',
    });
    return res.data.data;
  },

  updateUserPaymentStatus: async (
    userId: string,
    paymentStatus: 'paid' | 'unpaid' | 'pending',
    remarks?: string,
  ): Promise<UserRecord> => {
    const res = await axiosInstance.patch(`/superadmin/users/${userId}/payment-status`, {
      paymentStatus,
      remarks,
    });
    return res.data.data;
  },

  getDashboardStats: async (): Promise<DashboardStats> => {
    try {
      const res = await axiosInstance.get('/superadmin/dashboard-stats');
      if (res.data && res.data.data) {
        return res.data.data;
      }
    } catch (err: any) {
      console.error('Failed to fetch superadmin dashboard stats:', err);
    }

    return {
      totalUsers: 0,
      paidUsers: 0,
      unpaidUsers: 0,
      certificatesDownloaded: 0,
      paymentRatio: 0,
      certificateRatio: 0,
    };
  },

  getAuditLogs: async (params?: { page?: number; limit?: number }): Promise<{
    logs: AuditLogRecord[];
    pagination?: { total: number; page: number; totalPages: number };
  }> => {
    try {
      const res = await axiosInstance.get('/superadmin/audit-logs', { params });
      return {
        logs: res.data?.data || [],
        pagination: res.data?.pagination,
      };
    } catch (err: any) {
      console.error('Failed to fetch audit logs:', err);
      return { logs: [] };
    }
  },
};

export interface AuditLogRecord {
  _id: string;
  actorId?: string;
  actorEmail?: string;
  actorRole?: string;
  action: string;
  targetEntity?: string;
  targetEntityId?: string;
  previousValue?: any;
  newValue?: any;
  remarks?: string;
  ip?: string;
  createdAt: string;
}
