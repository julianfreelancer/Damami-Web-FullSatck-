import type { Request } from "../http/types";
import type { Types } from "mongoose";

export const USER_ROLES = [
  "user",
  "admin",
  "tehsil_admin",
  "district_admin",
  "superadmin",
  "USER",
  "ADMIN",
  "TEHSIL_ADMIN",
  "DISTRICT_ADMIN",
  "SUPERADMIN",
] as const;
export type UserRole = (typeof USER_ROLES)[number];
export type CanonicalRole = "USER" | "ADMIN" | "TEHSIL_ADMIN" | "DISTRICT_ADMIN" | "SUPERADMIN";

export type VerificationStage =
  | "TEHSIL_PENDING"
  | "DISTRICT_PENDING"
  | "SUPERADMIN_PENDING"
  | "VERIFIED"
  | "REJECTED";

export type VerificationStepStatus = "PENDING" | "VERIFIED" | "REJECTED";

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

export type PermissionKey = keyof AdminPermissions;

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

export const SUPERADMIN_PERMISSIONS: AdminPermissions = {
  dashboard: true,
  users: true,
  paidUsers: true,
  unpaidUsers: true,
  certificates: true,
  payments: true,
  reports: true,
  analytics: true,
  updateUser: true,
};

export interface AuthenticatedUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
  profilePic?: string;
  role: UserRole;
  emailVerified: boolean;
  status?: string;
  permissions?: AdminPermissions;
  regId?: string;
  assignedDistrict?: string;
  assignedTehsil?: string;
}

export interface AuthRequest extends Request {
  user: AuthenticatedUser;
}

export interface AccessTokenPayload {
  sub: string;
  role: UserRole;
  purpose: "access";
  iat?: number;
  exp?: number;
}

export interface RefreshTokenPayload {
  sub: string;
  sid: string;
  purpose: "refresh";
  iat?: number;
  exp?: number;
}