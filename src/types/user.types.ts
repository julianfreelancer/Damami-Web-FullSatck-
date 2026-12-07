import type { AdminPermissions, UserRole } from '../permissions/permissions.constants';

export type VerificationStage =
  | 'TEHSIL_PENDING'
  | 'DISTRICT_PENDING'
  | 'SUPERADMIN_PENDING'
  | 'VERIFIED'
  | 'REJECTED';

export type VerificationStepStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface VerificationStepInfo {
  status: VerificationStepStatus;
  verifiedByName?: string;
  verifiedAt?: string;
  remarks?: string;
}

export interface FamilyMember {
  id?: string;
  nameAddressGotra: string;
  age: string;
  gender: string;
  education?: string;
  occupation?: string;
  income?: string;
  maritalStatus?: string;
  relationToHead?: string;
  mobile?: string;
  details?: string;
  photo?: string | null;
}

export interface UserRecord {
  id: string;
  regId: string;
  name: string;
  fatherName?: string;
  caste?: string;
  gotra?: string;
  village?: string;
  tehsil?: string;
  district?: string;
  familyId?: string;
  feeAmount?: number;
  mobile?: string;
  email?: string;
  status: 'active' | 'pending' | 'inactive';
  paymentStatus: 'paid' | 'unpaid' | 'pending';
  certificateDownloaded: boolean;
  certificateDownloadCount?: number;
  registrationDate: string;
  familyMembers: FamilyMember[];
  place?: string;
  date?: string;
  signature?: string | null;
  fee?: string;
  remarks?: string;
  verificationStage?: VerificationStage;
  tehsilVerification?: VerificationStepInfo;
  districtVerification?: VerificationStepInfo;
  superAdminVerification?: VerificationStepInfo;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  mobile?: string;
  role: UserRole;
  assignedDistrict?: string;
  assignedTehsil?: string;
  status: 'active' | 'inactive';
  permissions: AdminPermissions;
  createdAt: string;
}

export interface DashboardStats {
  totalUsers: number;
  paidUsers: number;
  unpaidUsers: number;
  certificatesDownloaded: number;
  paymentRatio?: number;
  certificateRatio?: number;
  totalRevenue?: number;
  activeAdmins?: number;
  recentRegistrationsCount?: number;
  tehsilPendingCount?: number;
  districtPendingCount?: number;
  superAdminPendingCount?: number;
  verifiedCount?: number;
  rejectedCount?: number;
}

export interface PaymentAuditRecord {
  id?: string;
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

