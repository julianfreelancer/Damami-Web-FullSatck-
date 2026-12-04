import type { NextFunction, Request, Response } from "../http/types";
import type { AuthRequest } from "./auth.middleware";
import type { PermissionKey } from "../types/auth.types";
import { AppError } from "../utils/appError";

export const requirePermission = (permissionKey: PermissionKey) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const user = (req as AuthRequest).user;
    if (!user) {
      return next(new AppError(401, "Authentication required"));
    }

    const role = user.role?.toUpperCase();

    // Super Admin has unrestricted access to all endpoints
    if (role === "SUPERADMIN") {
      return next();
    }

    // Sub-admins (ADMIN, TEHSIL_ADMIN, DISTRICT_ADMIN) must have explicit permission
    if (
      role === "ADMIN" ||
      role === "TEHSIL_ADMIN" ||
      role === "DISTRICT_ADMIN"
    ) {
      const hasPerm = user.permissions && Boolean(user.permissions[permissionKey]);
      if (hasPerm) {
        return next();
      }
      return next(
        new AppError(
          403,
          `Permission Denied: You do not have '${permissionKey}' permission to perform this action.`,
        ),
      );
    }

    return next(
      new AppError(403, "You do not have permission to perform this action"),
    );
  };
};
