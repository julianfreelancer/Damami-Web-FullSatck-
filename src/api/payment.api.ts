import axiosInstance from './axiosInstance';

export interface PaymentRecord {
  id?: any;
  userId?: string;
  regId?: string;
  userName?: string;
  mobile?: string;
  amount: number;
  paymentDate?: string;
  method?: string;
  transactionRef?: string;
  status?: 'SUCCESS' | 'PENDING' | 'FAILED' | string;
  paymentStatus?: 'paid' | 'unpaid' | 'pending' | string;
  verificationStatus?: 'PENDING' | 'VERIFIED' | 'REJECTED' | string;
  remarks?: string;
  remark?: string;
}

export type PaymentAuditRecord = PaymentRecord;

export const paymentApi = {
  getPayments: async (role?: string): Promise<PaymentRecord[]> => {
    try {
      const endpoint = role === 'ADMIN' ? '/payments/all' : '/superadmin/payments';
      const res = await axiosInstance.get(endpoint);
      if (res.data && res.data.data) {
        return res.data.data;
      }
      return [];
    } catch (err: any) {
      // Fallback try alternative endpoint
      try {
        const altEndpoint = role === 'ADMIN' ? '/superadmin/payments' : '/payments/all';
        const res = await axiosInstance.get(altEndpoint);
        if (res.data && res.data.data) {
          return res.data.data;
        }
      } catch {
        // ignore
      }
      console.error('Failed to fetch payments:', err);
      return [];
    }
  },

  submitPayment: async (data: {
    userId?: string;
    regId?: string;
    transactionRef?: string;
    amount?: number;
    method?: string;
  }): Promise<PaymentRecord> => {
    const res = await axiosInstance.post('/payments/submit', data);
    return res.data.data;
  },

  getMyPaymentStatus: async (params?: { userId?: string; regId?: string }): Promise<PaymentRecord | null> => {
    try {
      const res = await axiosInstance.get('/payments/my-status', { params });
      return res.data?.data || null;
    } catch (err: any) {
      console.error('Failed to fetch payment status:', err);
      return null;
    }
  },

  verifyPayment: async (
    paymentId: string,
    status: 'VERIFIED' | 'REJECTED',
    remarks?: string,
  ): Promise<PaymentRecord> => {
    const res = await axiosInstance.patch(`/superadmin/payments/${paymentId}/status`, {
      status,
      remarks,
    });
    return res.data.data;
  },
};
