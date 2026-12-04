import type { Types } from "mongoose";
import type { AdminPermissions, UserRole, VerificationStage } from "../types/auth.types";
import type { IFamilyMember, IVerificationStep } from "../models/user.model";

interface PublicUserSource {
  _id: Types.ObjectId | string;
  name: string;
  email: string;
  profilePic?: string;
  role: UserRole;
  emailVerified: boolean;
  status?: string;
  regId?: string;
  fatherName?: string;
  caste?: string;
  gotra?: string;
  village?: string;
  tehsil?: string;
  district?: string;
  familyId?: string;
  feeAmount?: number;
  mobile?: string;
  place?: string;
  date?: string;
  signature?: string;
  paymentStatus?: "unpaid" | "pending" | "paid";
  certificateDownloaded?: boolean;
  certificateDownloadCount?: number;
  registrationDate?: string;
  familyMembers?: IFamilyMember[];
  assignedDistrict?: string;
  assignedTehsil?: string;
  permissions?: AdminPermissions;
  verificationStage?: VerificationStage;
  tehsilVerification?: IVerificationStep;
  districtVerification?: IVerificationStep;
  superAdminVerification?: IVerificationStep;
  promotedBy?: Types.ObjectId;
  promotedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

const formatStep = (step?: IVerificationStep, fallbackStatus: "PENDING" | "VERIFIED" = "PENDING") => ({
  status: step?.status || fallbackStatus,
  verifiedByName: step?.verifiedByName || "",
  verifiedAt: step?.verifiedAt ? new Date(step.verifiedAt).toISOString() : undefined,
  remarks: step?.remarks || "",
});

export const resolveVerificationStage = (user: {
  verificationStage?: VerificationStage;
  paymentStatus?: string;
}): VerificationStage => {
  if (user.verificationStage) return user.verificationStage;
  // Backwards compatibility for legacy records created before multi-tier verification
  return user.paymentStatus === "paid" ? "VERIFIED" : "TEHSIL_PENDING";
};

export const toPublicUser = (user: PublicUserSource) => {
  const idStr = user._id ? user._id.toString() : "";
  const effectiveStage = resolveVerificationStage(user);
  const legacyVerified = !user.verificationStage && user.paymentStatus === "paid";

  return {
    _id: user._id,
    id: idStr,
    name: user.name,
    email: user.email,
    profilePic: user.profilePic || "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg",
    role: user.role,
    status: user.status || "active",
    emailVerified: Boolean(user.emailVerified),
    regId: user.regId || "",
    fatherName: user.fatherName || "",
    caste: user.caste || "दमामी",
    gotra: user.gotra || "",
    village: user.village || "",
    tehsil: user.tehsil || "",
    district: user.district || "",
    familyId: user.familyId || "",
    feeAmount: user.feeAmount ?? 500,
    mobile: user.mobile || "",
    place: user.place || "",
    date: user.date || "",
    signature: user.signature || null,
    paymentStatus: user.paymentStatus || "unpaid",
    certificateDownloaded: Boolean(user.certificateDownloaded),
    certificateDownloadCount: user.certificateDownloadCount || 0,
    registrationDate: user.registrationDate || (user.createdAt ? new Date(user.createdAt).toISOString().split("T")[0] : new Date().toISOString().split("T")[0]),
    familyMembers: user.familyMembers || [],
    assignedDistrict: user.assignedDistrict || "",
    assignedTehsil: user.assignedTehsil || "",
    permissions: user.permissions,
    verificationStage: effectiveStage,
    tehsilVerification: formatStep(user.tehsilVerification, legacyVerified ? "VERIFIED" : "PENDING"),
    districtVerification: formatStep(user.districtVerification, legacyVerified ? "VERIFIED" : "PENDING"),
    superAdminVerification: formatStep(user.superAdminVerification, legacyVerified ? "VERIFIED" : "PENDING"),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};