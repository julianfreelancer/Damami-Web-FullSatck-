import axiosInstance from './axiosInstance';
import type { FamilyMember, UserRecord } from '../types/user.types';

export const userApi = {
  getCurrentUser: async (id?: string): Promise<UserRecord | null> => {
    try {
      const endpoint = id ? `/users/${encodeURIComponent(id)}` : '/users/me';
      const res = await axiosInstance.get(endpoint);
      if (res.data && res.data.data) {
        return res.data.data;
      }
      return null;
    } catch {
      return null;
    }
  },

  submitApplicationForm: async (formData: Partial<UserRecord>): Promise<UserRecord & { accessToken?: string }> => {
    const res = await axiosInstance.post('/users/application', formData);
    if (res.data && res.data.data) {
      if (res.data.data.accessToken) {
        localStorage.setItem('auth_token', res.data.data.accessToken);
        localStorage.setItem('app_user_role', 'USER');
      }
      return res.data.data;
    }
    throw new Error(res.data?.message || 'आवेदन सबमिट करने में विफल');
  },

  updatePaymentStatus: async (userId: string, paid: boolean, transactionRef?: string): Promise<UserRecord> => {
    if (paid) {
      await axiosInstance.post('/payments/submit', {
        userId,
        amount: 500,
        method: 'UPI / QR',
        transactionRef: transactionRef?.trim() || `UPI/${new Date().getFullYear()}${Date.now().toString().slice(-6)}`,
      });
    }

    const res = await axiosInstance.get(`/users/${userId}`);
    return res.data.data;
  },

  submitPaymentProof: async (data: {
    transactionRef?: string;
    userId?: string;
    regId?: string;
    amount?: number;
    method?: string;
  } | string): Promise<any> => {
    const payload = typeof data === 'string'
      ? {
          amount: 500,
          method: 'UPI / QR',
          transactionRef: data.trim() || `UPI/${new Date().getFullYear()}${Date.now().toString().slice(-6)}`,
        }
      : {
          amount: data.amount || 500,
          method: data.method || 'UPI / QR',
          transactionRef: data.transactionRef?.trim() || `UPI/${new Date().getFullYear()}${Date.now().toString().slice(-6)}`,
          userId: data.userId,
          regId: data.regId,
        };

    const res = await axiosInstance.post('/payments/submit', payload);
    return res.data;
  },

  lookupMember: async (query: string): Promise<any[]> => {
    try {
      const res = await axiosInstance.get('/users/lookup', {
        params: { q: query.trim() },
      });
      return res.data?.data || [];
    } catch (err) {
      console.error('Lookup member failed:', err);
      return [];
    }
  },

  addFamilyMember: async (userId: string, member: FamilyMember): Promise<FamilyMember[]> => {
    const res = await axiosInstance.post(`/users/${encodeURIComponent(userId)}/family`, member);
    if (res.data && Array.isArray(res.data.data)) {
      return res.data.data;
    }
    throw new Error(res.data?.message || 'परिवार सदस्य जोड़ने में विफल');
  },

  updateFamilyMember: async (
    userId: string,
    memberId: string,
    member: Partial<FamilyMember>,
  ): Promise<FamilyMember[]> => {
    const res = await axiosInstance.put(
      `/users/${encodeURIComponent(userId)}/family/${encodeURIComponent(memberId)}`,
      member,
    );
    if (res.data && Array.isArray(res.data.data)) {
      return res.data.data;
    }
    throw new Error(res.data?.message || 'परिवार सदस्य अपडेट करने में विफल');
  },

  deleteFamilyMember: async (userId: string, memberId: string): Promise<FamilyMember[]> => {
    const res = await axiosInstance.delete(
      `/users/${encodeURIComponent(userId)}/family/${encodeURIComponent(memberId)}`,
    );
    if (res.data && Array.isArray(res.data.data)) {
      return res.data.data;
    }
    throw new Error(res.data?.message || 'परिवार सदस्य हटाने में विफल');
  },
};
