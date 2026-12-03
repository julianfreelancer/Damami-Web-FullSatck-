import type { Request, Response } from "../http/types";
import User from "../models/user.model";
import type { AuthRequest } from "../middleware/auth.middleware";
import { toPublicUser } from "../utils/publicUser";
import { AppError } from "../utils/appError";

export const getAdminUsers = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const authReq = req as AuthRequest;
  const {
    search,
    status,
    paymentStatus,
    district,
    tehsil,
    village,
    page = 1,
    limit = 50,
  } = req.query;

  const currentRole = authReq.user?.role?.toUpperCase();
  const permissions = authReq.user?.permissions;

  // Granular Admin permission check for viewing unpaid users
  if (currentRole === "ADMIN" && paymentStatus === "unpaid") {
    if (!permissions?.unpaidUsers) {
      throw new AppError(
        403,
        "Permission Denied: You do not have permission to view unpaid users.",
      );
    }
  }

  // Build MongoDB query filter
  const filter: Record<string, unknown> = {};

  if (district) {
    filter.district = { $regex: new RegExp(`^${district}$`, "i") };
  }
  if (tehsil) {
    filter.tehsil = { $regex: new RegExp(`^${tehsil}$`, "i") };
  }
  if (village) {
    filter.village = { $regex: new RegExp(`^${village}$`, "i") };
  }

  if (status && status !== "all") {
    filter.status = status;
  }

  if (paymentStatus && paymentStatus !== "all") {
    filter.paymentStatus = paymentStatus;
  }

  if (search) {
    const q = String(search).trim();
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { name: { $regex: escaped, $options: "i" } },
      { email: { $regex: escaped, $options: "i" } },
      { regId: { $regex: escaped, $options: "i" } },
      { district: { $regex: escaped, $options: "i" } },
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
  _req: Request,
  res: Response,
): Promise<void> => {
  const [totalUsers, paidUsers, unpaidUsers, downloadedUsers, activeAdmins] =
    await Promise.all([
      User.countDocuments({ status: { $ne: "disabled" } }),
      User.countDocuments({ paymentStatus: "paid" }),
      User.countDocuments({ paymentStatus: "unpaid" }),
      User.countDocuments({ certificateDownloaded: true }),
      User.countDocuments({ role: { $in: ["ADMIN", "admin", "SUPERADMIN", "superadmin"] }, status: { $ne: "disabled" } }),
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
    },
    message: "Dashboard statistics retrieved successfully",
  });
};

export const getAdminCertificates = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const paidUsers = await User.find({ paymentStatus: "paid" })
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
