import type { Request, Response } from "../http/types";
import AuditLog from "../models/auditLog.model";
import type { AuthRequest } from "../middleware/auth.middleware";
import type { VerificationStage } from "../types/auth.types";
import { AppError } from "../utils/appError";
import {
  assertUserInAreaScope,
  isAreaScopedAdmin,
  normalizeRole,
} from "../utils/areaScope";
import { resolveVerificationStage, toPublicUser } from "../utils/publicUser";
import { findUserByIdOrRegId } from "./communityUser.controller";

type VerificationAction = "VERIFY" | "REJECT" | "REOPEN";

export const verifyMemberApplication = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = String(req.params.id);
  const authReq = req as AuthRequest;
  const { action, remarks = "" } = req.body as {
    action: VerificationAction;
    remarks?: string;
  };

  if (!["VERIFY", "REJECT", "REOPEN"].includes(action)) {
    throw new AppError(400, "Invalid verification action. Use VERIFY, REJECT, or REOPEN.");
  }

  const callerRole = normalizeRole(authReq.user?.role);
  const user = await findUserByIdOrRegId(id);
  if (!user) {
    throw new AppError(404, "Member record not found");
  }

  if (normalizeRole(user.role) !== "USER") {
    throw new AppError(400, "Only community member applications can be verified");
  }

  if (isAreaScopedAdmin(callerRole)) {
    assertUserInAreaScope(authReq.user, user);
  }

  const previousStage: VerificationStage = resolveVerificationStage(user);
  const now = new Date();
  const cleanRemarks = String(remarks || "").trim();
  const stepRecord = {
    verifiedBy: authReq.user._id,
    verifiedByName: authReq.user.name,
    verifiedAt: now,
    remarks: cleanRemarks,
  };

  let auditAction = "APPLICATION_VERIFIED";

  if (callerRole === "TEHSIL_ADMIN") {
    if (action === "REOPEN") {
      throw new AppError(403, "Only Super Admin can reopen a rejected application.");
    }
    if (previousStage !== "TEHSIL_PENDING") {
      throw new AppError(
        400,
        "This application is no longer pending Tehsil verification.",
      );
    }

    if (action === "VERIFY") {
      user.tehsilVerification = { status: "VERIFIED", ...stepRecord };
      user.verificationStage = "DISTRICT_PENDING";
      auditAction = "APPLICATION_VERIFIED_TEHSIL";
    } else {
      user.tehsilVerification = { status: "REJECTED", ...stepRecord };
      user.verificationStage = "REJECTED";
      auditAction = "APPLICATION_REJECTED_TEHSIL";
    }
  } else if (callerRole === "DISTRICT_ADMIN") {
    if (action === "REOPEN") {
      throw new AppError(403, "Only Super Admin can reopen a rejected application.");
    }
    if (previousStage !== "DISTRICT_PENDING") {
      throw new AppError(
        400,
        previousStage === "TEHSIL_PENDING"
          ? "Tehsil Admin must verify this application before District Admin verification."
          : "This application is not awaiting District verification.",
      );
    }

    if (action === "VERIFY") {
      user.districtVerification = { status: "VERIFIED", ...stepRecord };
      user.verificationStage = "SUPERADMIN_PENDING";
      auditAction = "APPLICATION_VERIFIED_DISTRICT";
    } else {
      user.districtVerification = { status: "REJECTED", ...stepRecord };
      user.verificationStage = "REJECTED";
      auditAction = "APPLICATION_REJECTED_DISTRICT";
    }
  } else if (callerRole === "SUPERADMIN") {
    if (action === "REOPEN") {
      user.verificationStage = "TEHSIL_PENDING";
      user.tehsilVerification = { status: "PENDING", remarks: "" };
      user.districtVerification = { status: "PENDING", remarks: "" };
      user.superAdminVerification = { status: "PENDING", remarks: cleanRemarks };
      auditAction = "APPLICATION_VERIFICATION_REOPENED";
    } else if (action === "REJECT") {
      user.superAdminVerification = { status: "REJECTED", ...stepRecord };
      user.verificationStage = "REJECTED";
      auditAction = "APPLICATION_REJECTED_SUPERADMIN";
    } else {
      if (previousStage === "VERIFIED") {
        throw new AppError(400, "This application is already verified.");
      }
      if (previousStage === "REJECTED") {
        throw new AppError(400, "Rejected applications must be reopened before verifying.");
      }

      // Super Admin can directly verify even if Tehsil/District steps are still pending
      const directBypassRemarks =
        cleanRemarks || "Direct verification by Super Admin";
      if (user.tehsilVerification?.status !== "VERIFIED") {
        user.tehsilVerification = {
          status: "VERIFIED",
          ...stepRecord,
          remarks: directBypassRemarks,
        };
      }
      if (user.districtVerification?.status !== "VERIFIED") {
        user.districtVerification = {
          status: "VERIFIED",
          ...stepRecord,
          remarks: directBypassRemarks,
        };
      }

      user.superAdminVerification = { status: "VERIFIED", ...stepRecord };
      user.verificationStage = "VERIFIED";
      auditAction = "APPLICATION_VERIFIED_SUPERADMIN";
    }
  } else {
    throw new AppError(
      403,
      "Only Tehsil Admin, District Admin, or Super Admin can verify applications.",
    );
  }

  await user.save();

  await AuditLog.create({
    actorId: authReq.user._id,
    actorEmail: authReq.user.email,
    actorRole: callerRole,
    action: auditAction,
    targetEntity: "User",
    targetEntityId: user._id.toString(),
    previousValue: { verificationStage: previousStage },
    newValue: {
      verificationStage: user.verificationStage,
      remarks: cleanRemarks,
    },
    remarks: `${user.name} (${user.regId || user._id}): ${previousStage} -> ${user.verificationStage}${cleanRemarks ? ` (${cleanRemarks})` : ""}`,
    ip: req.ip || "",
    userAgent: req.get("user-agent") || "",
  });

  res.json({
    success: true,
    message:
      action === "VERIFY"
        ? "Application verified successfully"
        : action === "REJECT"
          ? "Application rejected"
          : "Application reopened for verification",
    data: toPublicUser(user),
  });
};
