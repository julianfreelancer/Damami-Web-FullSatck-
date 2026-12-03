import type { Request, Response } from "../http/types";
import type { AuthRequest } from "../middleware/auth.middleware";
import { AppError } from "../utils/appError";
import { findUserByIdOrRegId } from "./communityUser.controller";

// 1. Check Certificate Eligibility
export const checkCertificateEligibility = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = String(req.params.id);
  const authReq = req as AuthRequest;
  const user = await findUserByIdOrRegId(id);

  if (!user) {
    throw new AppError(404, "User record not found");
  }

  const currentRole = authReq.user?.role?.toUpperCase();
  const isOwner =
    !authReq.user ||
    authReq.user?._id?.toString() === user._id.toString() ||
    authReq.user?.regId === user.regId;

  // Authorization check
  if (authReq.user && currentRole !== "SUPERADMIN" && currentRole !== "ADMIN" && !isOwner) {
    throw new AppError(403, "You are not authorized to access this certificate");
  }

  // Verification 1: Payment Verification Check
  if (user.paymentStatus !== "paid") {
    return void res.json({
      success: true,
      data: {
        eligible: false,
        reason:
          user.paymentStatus === "pending"
            ? "Your payment is under review. Please wait for Super Admin verification."
            : "Membership fee payment has not been completed or verified.",
        paymentStatus: user.paymentStatus,
      },
      message: "Certificate eligibility checked",
    });
  }

  // Verification 2: Required Information Completeness
  if (!user.name || !user.district) {
    return void res.json({
      success: true,
      data: {
        eligible: false,
        reason: "Required member registration information is incomplete.",
        paymentStatus: user.paymentStatus,
      },
      message: "Certificate eligibility checked",
    });
  }

  res.json({
    success: true,
    data: {
      eligible: true,
      certData: {
        id: user._id.toString(),
        name: user.name,
        father: user.fatherName || "",
        caste: user.caste || "दमामी",
        gotra: user.gotra || "",
        village: user.village || "",
        tehsil: user.tehsil || "",
        district: user.district || "",
        registration: user.regId || `MDS/2026/00125`,
        place: user.place || user.village || "इंदौर",
        date: user.registrationDate || new Date().toISOString().split("T")[0],
        downloadCount: user.certificateDownloadCount || 0,
      },
    },
    message: "User is eligible for certificate download",
  });
};

// 2. Authorize and Record Certificate Download
export const downloadCertificate = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = String(req.params.id);
  const authReq = req as AuthRequest;
  const user = await findUserByIdOrRegId(id);

  if (!user) {
    throw new AppError(404, "User record not found");
  }

  const currentRole = authReq.user?.role?.toUpperCase();
  const isOwner =
    !authReq.user ||
    authReq.user?._id?.toString() === user._id.toString() ||
    authReq.user?.regId === user.regId;

  if (authReq.user && currentRole !== "SUPERADMIN" && currentRole !== "ADMIN" && !isOwner) {
    throw new AppError(403, "You are not authorized to download this certificate");
  }

  // Strict backend payment check
  if (user.paymentStatus !== "paid") {
    throw new AppError(
      403,
      "Unauthorized: Certificate can only be downloaded after manual payment verification by Super Admin.",
    );
  }

  // Increment counter and mark as downloaded
  user.certificateDownloaded = true;
  user.certificateDownloadCount = (user.certificateDownloadCount || 0) + 1;
  await user.save();

  res.json({
    success: true,
    message: "Certificate download authorized",
    data: {
      id: user._id.toString(),
      name: user.name,
      father: user.fatherName || "",
      caste: user.caste || "दमामी",
      gotra: user.gotra || "",
      village: user.village || "",
      tehsil: user.tehsil || "",
      district: user.district || "",
      registration: user.regId || `MDS/2026/00125`,
      place: user.place || user.village || "इंदौर",
      date: user.registrationDate || new Date().toISOString().split("T")[0],
      downloadCount: user.certificateDownloadCount,
    },
  });
};
