import axiosInstance from './axiosInstance';
import type { UserRecord, DashboardStats } from '../types/user.types';
import type { AdminPermissions, UserRole } from '../permissions/permissions.constants';
import type { PaymentRecord } from './payment.api';

export const adminApi = {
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
      const res = await axiosInstance.get('/admin/users', { params });
      if (res.data && res.data.data) {
        return res.data.data;
      }
      return [];
    } catch (err: any) {
      console.error('Failed to fetch admin users:', err);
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

  updateUser: async (
    id: string,
    userData: Partial<UserRecord>,
    role: UserRole = 'ADMIN',
    permissions?: AdminPermissions
  ): Promise<UserRecord> => {
    if (role === 'ADMIN' && permissions && !permissions.updateUser) {
      throw new Error('Permission Denied: You do not have permission to update user details.');
    }

    const res = await axiosInstance.put(`/users/${id}`, userData);
    if (res.data && res.data.data) {
      return res.data.data;
    }
    throw new Error(res.data?.message || 'सदस्य जानकारी अपडेट करने में विफल');
  },

  verifyMember: async (
    userId: string,
    action: 'VERIFY' | 'REJECT',
    remarks?: string,
  ): Promise<UserRecord> => {
    const res = await axiosInstance.patch(`/admin/users/${userId}/verify`, {
      action,
      remarks,
    });
    if (res.data && res.data.data) {
      return res.data.data;
    }
    throw new Error(res.data?.message || 'सत्यापन करने में विफल');
  },

  getDashboardStats: async (): Promise<DashboardStats> => {
    try {
      const res = await axiosInstance.get('/admin/dashboard-stats');
      if (res.data && res.data.data) {
        return res.data.data;
      }
    } catch (err: any) {
      console.error('Failed to fetch admin dashboard stats:', err);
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
  
  getPayments: async (params?: {
    search?: string;
    status?: string;
    paymentStatus?: string;
    district?: string;
    tehsil?: string;
    village?: string;
  }): Promise<PaymentRecord[]> => {
    try {
      const res = await axiosInstance.get('/payments/all', { params });
      if (res.data && res.data.data) {
        return res.data.data;
      }
      return [];
    } catch (err: any) {
      try {
        const alt = await axiosInstance.get('/superadmin/payments', { params });
        if (alt.data && alt.data.data) {
          return alt.data.data;
        }
      } catch {
        // ignore
      }
      console.error('Failed to fetch admin payments:', err);
      return [];
    }
  },
};
