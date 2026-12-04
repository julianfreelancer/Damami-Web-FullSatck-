import type { AuthenticatedUser } from "../types/auth.types";
import { AppError } from "./appError";

const escapeRegex = (val: string) =>
  val.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const exactCaseInsensitive = (val: string) => ({
  $regex: new RegExp(`^${escapeRegex(val)}$`, "i"),
});

export const normalizeRole = (role?: string | null): string =>
  (role || "USER").toUpperCase();

export const isAreaScopedAdmin = (role?: string | null): boolean => {
  const upper = normalizeRole(role);
  return upper === "TEHSIL_ADMIN" || upper === "DISTRICT_ADMIN";
};

export const isAdminOrSubAdmin = (role?: string | null): boolean => {
  const upper = normalizeRole(role);
  return (
    upper === "SUPERADMIN" ||
    upper === "ADMIN" ||
    upper === "TEHSIL_ADMIN" ||
    upper === "DISTRICT_ADMIN"
  );
};

/**
 * Builds a MongoDB filter restricting queries to the admin's assigned area
 * (and excluding admin accounts from member lists for area admins).
 */
export const buildAreaScopeFilter = (
  authUser?: Partial<AuthenticatedUser> | null,
): Record<string, unknown> => {
  if (!authUser) return {};
  const roleUpper = normalizeRole(authUser.role);

  if (roleUpper === "TEHSIL_ADMIN") {
    const dist = authUser.assignedDistrict?.trim();
    const teh = authUser.assignedTehsil?.trim();
    if (!dist || !teh) {
      return { _id: null };
    }
    return {
      role: { $in: ["USER", "user"] },
      district: exactCaseInsensitive(dist),
      tehsil: exactCaseInsensitive(teh),
    };
  }

  if (roleUpper === "DISTRICT_ADMIN") {
    const dist = authUser.assignedDistrict?.trim();
    if (!dist) {
      return { _id: null };
    }
    return {
      role: { $in: ["USER", "user"] },
      district: exactCaseInsensitive(dist),
    };
  }

  return {};
};

/**
 * Checks whether an authenticated user has area access to a target member record.
 */
export const isUserInAreaScope = (
  authUser: Partial<AuthenticatedUser> | undefined | null,
  targetUser: { district?: string; tehsil?: string; role?: string },
): boolean => {
  if (!authUser) return false;
  const roleUpper = normalizeRole(authUser.role);

  if (roleUpper === "SUPERADMIN" || roleUpper === "ADMIN") {
    return true;
  }

  if (roleUpper === "TEHSIL_ADMIN") {
    const adminDist = authUser.assignedDistrict?.trim().toLowerCase();
    const adminTeh = authUser.assignedTehsil?.trim().toLowerCase();
    const userDist = targetUser.district?.trim().toLowerCase();
    const userTeh = targetUser.tehsil?.trim().toLowerCase();
    return Boolean(
      adminDist &&
        adminTeh &&
        userDist === adminDist &&
        userTeh === adminTeh &&
        normalizeRole(targetUser.role) === "USER",
    );
  }

  if (roleUpper === "DISTRICT_ADMIN") {
    const adminDist = authUser.assignedDistrict?.trim().toLowerCase();
    const userDist = targetUser.district?.trim().toLowerCase();
    return Boolean(
      adminDist &&
        userDist === adminDist &&
        normalizeRole(targetUser.role) === "USER",
    );
  }

  return false;
};

export const assertUserInAreaScope = (
  authUser: Partial<AuthenticatedUser> | undefined | null,
  targetUser: { district?: string; tehsil?: string; role?: string },
): void => {
  if (!isUserInAreaScope(authUser, targetUser)) {
    throw new AppError(
      403,
      "Access Denied: This member belongs outside your assigned Tehsil/District.",
    );
  }
};
