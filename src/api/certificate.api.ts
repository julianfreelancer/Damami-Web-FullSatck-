import axiosInstance from './axiosInstance';

export interface CertificateRecord {
  id: string;
  regId: string;
  userName: string;
  fatherName?: string;
  caste?: string;
  gotra?: string;
  village?: string;
  tehsil?: string;
  district: string;
  place?: string;
  registrationDate?: string;
  issuedDate: string;
  downloadCount: number;
}

export const certificateApi = {
  getCertificates: async (): Promise<CertificateRecord[]> => {
    try {
      const res = await axiosInstance.get('/admin/certificates');
      if (res.data && res.data.data) {
        return res.data.data;
      }
      return [];
    } catch (err: any) {
      console.error('Failed to fetch certificates:', err);
      return [];
    }
  },

  checkEligibility: async (
    userId: string,
  ): Promise<{ eligible: boolean; reason?: string; certData?: unknown }> => {
    const res = await axiosInstance.get(`/certificates/${encodeURIComponent(userId)}/eligibility`);
    return res.data.data;
  },

  downloadCertificate: async (userId: string): Promise<unknown> => {
    const res = await axiosInstance.post(`/certificates/${encodeURIComponent(userId)}/download`);
    return res.data.data;
  },
};
