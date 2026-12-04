import type { Request, Response, NextFunction } from "../http/types";
import User from "../models/user.model";
import type { AuthRequest, UserRole } from "../types/auth.types";
import { AppError } from "../utils/appError";
import { verifyAccessToken } from "../utils/token";

export type { AuthRequest } from "../types/auth.types";

export const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const [scheme, token] = req.get("authorization")?.split(" ") ?? [];
    if (scheme !== "Bearer" || !token)
      throw new AppError(401, "Authentication required");
    const payload = verifyAccessToken(token);
    if (payload.purpose !== "access" || !payload.sub)
      throw new AppError(401, "Invalid access token");
    const user = await User.findById(payload.sub)
      .select("name email profilePic role emailVerified status permissions regId assignedDistrict assignedTehsil")
      .lean();
    if (!user || user.status === "disabled" || user.status === "inactive")
      throw new AppError(401, "Authentication required");
    (req as AuthRequest).user = user as unknown as AuthRequest["user"];
    next();
  } catch (error) {
    next(error);
  }
};

export const authenticateOptional = async (
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const [scheme, token] = req.get("authorization")?.split(" ") ?? [];
    if (scheme === "Bearer" && token) {
      const payload = verifyAccessToken(token);
      if (payload.purpose === "access" && payload.sub) {
        const user = await User.findById(payload.sub)
          .select("name email profilePic role emailVerified status permissions regId assignedDistrict assignedTehsil")
          .lean();
        if (user && user.status !== "disabled" && user.status !== "inactive") {
          (req as AuthRequest).user = user as unknown as AuthRequest["user"];
        }
      }
    }
    next();
  } catch {
    next();
  }
};

export const authorize =
  (...roles: (UserRole | string)[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const user = (req as AuthRequest).user;
    if (!user) {
      return next(new AppError(401, "Authentication required"));
    }
    const userRoleUpper = user.role.toUpperCase();
    const allowedUpper = roles.map((r) => r.toUpperCase());
    // SUPERADMIN always inherits permissions; ADMIN matches TEHSIL_ADMIN and DISTRICT_ADMIN
    const isAdminAliasMatch =
      allowedUpper.includes("ADMIN") &&
      (userRoleUpper === "TEHSIL_ADMIN" || userRoleUpper === "DISTRICT_ADMIN");
    if (
      userRoleUpper === "SUPERADMIN" ||
      allowedUpper.includes(userRoleUpper) ||
      isAdminAliasMatch
    ) {
      return next();
    }
    return next(
      new AppError(403, "You do not have permission to perform this action"),
    );
  };

export const protect = authenticate;
