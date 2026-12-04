import type { Request, Response } from "../http/types";
import User from "../models/user.model";
import type { AuthRequest } from "../middleware/auth.middleware";
import { toPublicUser } from "../utils/publicUser";
import { AppError } from "../utils/appError";
import { buildAreaScopeFilter, isAreaScopedAdmin, normalizeRole } from "../utils/areaScope";

export const getAdminUsers = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const authReq = req as AuthRequest;
  const {
    search,
    status,
    paymentStatus,
    verificationStage,
    district,
    tehsil,
    village,
    page = 1,
    limit = 50,
  } = req.query;

  const currentRole = normalizeRole(authReq.user?.role);
  const permissions = authReq.user?.permissions;

  // Granular Admin permission check for viewing unpaid users
  if (
    (currentRole === "ADMIN" || isAreaScopedAdmin(currentRole)) &&
    paymentStatus === "unpaid"
  ) {
    if (!permissions?.unpaidUsers) {
      throw new AppError(
        403,
        "Permission Denied: You do not have permission to view unpaid users.",
      );
    }
  }

  // Enforce strict server-side area scoping for Tehsil & District Admins
  const areaScope = buildAreaScopeFilter(authReq.user);
  const filter: Record<string, unknown> = { ...areaScope };

  if (currentRole !== "TEHSIL_ADMIN" && currentRole !== "DISTRICT_ADMIN" && district) {
    filter.district = { $regex: new RegExp(`^${String(district).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") };
  }
  if (currentRole !== "TEHSIL_ADMIN" && tehsil) {
    filter.tehsil = { $regex: new RegExp(`^${String(tehsil).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") };
  }
  if (village) {
    filter.village = { $regex: new RegExp(`^${String(village).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") };
  }

  if (status && status !== "all") {
    filter.status = status;
  }

  if (paymentStatus && paymentStatus !== "all") {
    filter.paymentStatus = paymentStatus;
  }

  if (verificationStage && verificationStage !== "all") {
    filter.verificationStage = verificationStage;
  }

  if (search) {
    const q = String(search).trim();
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { name: { $regex: escaped, $options: "i" } },
      { email: { $regex: escaped, $options: "i" } },
      { regId: { $regex: escaped, $options: "i" } },
      { district: { $regex: escaped, $options: "i" } },
      { tehsil: { $regex: escaped, $options: "i" } },
      { mobile: { $regex: escaped, $options: "i" } },
      { fatherName: { $regex: escaped, $options: "i" } },
    ];
  }

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.max(1, Math.min(100, Number(limit)));
  const skip = (pageNum - 1) * limitNum;

  const [users, totalCount] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    message: "Users retrieved successfully",
    data: users.map(toPublicUser),
    pagination: {
      total: totalCount,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(totalCount / limitNum),
    },
  });
};

export const getDashboardStats = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const authReq = req as AuthRequest;
  const areaScope = buildAreaScopeFilter(authReq.user);

  const [
    totalUsers,
    paidUsers,
    unpaidUsers,
    downloadedUsers,
    activeAdmins,
    tehsilPendingCount,
    districtPendingCount,
    superAdminPendingCount,
    verifiedCount,
    rejectedCount,
  ] = await Promise.all([
    User.countDocuments({ ...areaScope, status: { $ne: "disabled" } }),
    User.countDocuments({ ...areaScope, paymentStatus: "paid" }),
    User.countDocuments({ ...areaScope, paymentStatus: "unpaid" }),
    User.countDocuments({ ...areaScope, certificateDownloaded: true }),
    User.countDocuments({
      role: {
        $in: [
          "ADMIN",
          "admin",
          "TEHSIL_ADMIN",
          "tehsil_admin",
          "DISTRICT_ADMIN",
          "district_admin",
          "SUPERADMIN",
          "superadmin",
        ],
      },
      status: { $ne: "disabled" },
    }),
    User.countDocuments({ ...areaScope, verificationStage: "TEHSIL_PENDING" }),
    User.countDocuments({ ...areaScope, verificationStage: "DISTRICT_PENDING" }),
    User.countDocuments({ ...areaScope, verificationStage: "SUPERADMIN_PENDING" }),
    User.countDocuments({ ...areaScope, verificationStage: "VERIFIED" }),
    User.countDocuments({ ...areaScope, verificationStage: "REJECTED" }),
  ]);

  const paymentRatio = totalUsers > 0 ? (paidUsers / totalUsers) * 100 : 0;
  const certificateRatio = paidUsers > 0 ? (downloadedUsers / paidUsers) * 100 : 0;
  const totalRevenue = paidUsers * 500;

  res.json({
    success: true,
    data: {
      totalUsers,
      paidUsers,
      unpaidUsers,
      certificatesDownloaded: downloadedUsers,
      activeAdmins,
      totalRevenue,
      paymentRatio: Math.round(paymentRatio * 10) / 10,
      certificateRatio: Math.round(certificateRatio * 10) / 10,
      tehsilPendingCount,
      districtPendingCount,
      superAdminPendingCount,
      verifiedCount,
      rejectedCount,
    },
    message: "Dashboard statistics retrieved successfully",
  });
};

export const getAdminCertificates = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const authReq = req as AuthRequest;
  const areaScope = buildAreaScopeFilter(authReq.user);

  const paidUsers = await User.find({ ...areaScope, paymentStatus: "paid" })
    .sort({ updatedAt: -1 })
    .select(
      "regId name fatherName caste gotra village tehsil district place registrationDate updatedAt certificateDownloadCount",
    )
    .lean();

  const certificates = paidUsers.map((u) => ({
    id: u._id.toString(),
    regId: u.regId || `MDS/2026/00100`,
    userName: u.name,
    fatherName: u.fatherName || "",
    caste: u.caste || "दमामी",
    gotra: u.gotra || "",
    village: u.village || "",
    tehsil: u.tehsil || "",
    district: u.district || "म.प्र.",
    place: u.place || u.village || "",
    registrationDate: u.registrationDate || "",
    issuedDate: u.updatedAt
      ? new Date(u.updatedAt).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0],
    downloadCount: u.certificateDownloadCount || 0,
  }));

  res.json({
    success: true,
    message: "Certificates retrieved successfully",
    data: certificates,
  });
};
