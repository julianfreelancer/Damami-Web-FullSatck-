import type { Request, Response } from "../http/types";
import crypto from "node:crypto";
import User from "../models/user.model";
import Payment from "../models/payment.model";
import AuditLog from "../models/auditLog.model";
import RefreshSession from "../models/refreshSession.model";
import type { AuthRequest } from "../middleware/auth.middleware";
import { DEFAULT_ADMIN_PERMISSIONS, type AdminPermissions } from "../types/auth.types";
import { AppError } from "../utils/appError";
import { generateNextRegId } from "../utils/generateRegId";
import { toPublicUser } from "../utils/publicUser";
import { findUserByIdOrRegId } from "./communityUser.controller";

// 1. Get All Admins
export const getAdmins = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const admins = await User.find({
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
  })
    .sort({ createdAt: -1 })
    .lean();

  const formattedAdmins = admins.map((a) => ({
    id: a._id.toString(),
    _id: a._id,
    name: a.name,
    email: a.email,
    mobile: a.mobile || "",
    role: (a.role?.toUpperCase() || "ADMIN") as
      | "ADMIN"
      | "TEHSIL_ADMIN"
      | "DISTRICT_ADMIN"
      | "SUPERADMIN",
    assignedDistrict: a.assignedDistrict || "",
    assignedTehsil: a.assignedTehsil || "",
    status: (a.status === "disabled" ? "inactive" : "active") as "active" | "inactive",
    permissions: a.permissions || { ...DEFAULT_ADMIN_PERMISSIONS },
    createdAt: a.createdAt
      ? new Date(a.createdAt).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0],
  }));

  res.json({
    success: true,
    message: "Admins retrieved successfully",
    data: formattedAdmins,
  });
};

// 1b. Create New Tehsil / District / General Admin (Super Admin Only)
export const createAdmin = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const authReq = req as AuthRequest;
  const {
    name,
    email,
    mobile = "",
    password,
    role,
    assignedDistrict = "",
    assignedTehsil = "",
    permissions,
  } = req.body as {
    name: string;
    email: string;
    mobile?: string;
    password: string;
    role: "TEHSIL_ADMIN" | "DISTRICT_ADMIN" | "ADMIN";
    assignedDistrict?: string;
    assignedTehsil?: string;
    permissions?: AdminPermissions;
  };

  const cleanName = String(name || "").trim();
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanPassword = String(password || "").trim();
  const cleanRole = String(role || "").trim().toUpperCase();
  const cleanDistrict = String(assignedDistrict || "").trim();
  const cleanTehsil = String(assignedTehsil || "").trim();
  const cleanMobile = String(mobile || "").trim();

  if (!cleanName || cleanName.length < 2) {
    throw new AppError(400, "Admin name must be at least 2 characters long");
  }
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new AppError(400, "A valid email address is required");
  }
  if (!cleanPassword || cleanPassword.length < 6) {
    throw new AppError(400, "Password must be at least 6 characters long");
  }
  if (!["TEHSIL_ADMIN", "DISTRICT_ADMIN", "ADMIN"].includes(cleanRole)) {
    throw new AppError(400, "Role must be TEHSIL_ADMIN, DISTRICT_ADMIN, or ADMIN");
  }
  if ((cleanRole === "DISTRICT_ADMIN" || cleanRole === "TEHSIL_ADMIN") && !cleanDistrict) {
    throw new AppError(400, "Assigned District is required for District and Tehsil Admins");
  }
  if (cleanRole === "TEHSIL_ADMIN" && !cleanTehsil) {
    throw new AppError(400, "Assigned Tehsil is required for Tehsil Admin");
  }

  const existingEmail = await User.findOne({ email: cleanEmail });
  if (existingEmail) {
    throw new AppError(409, "An account with this email already exists");
  }

  if (cleanMobile) {
    const existingMobile = await User.findOne({ mobile: cleanMobile });
    if (existingMobile) {
      throw new AppError(409, "An account with this mobile number already exists");
    }
  }

  const newAdmin = await User.create({
    name: cleanName,
    email: cleanEmail,
    mobile: cleanMobile,
    password: cleanPassword,
    role: cleanRole as "TEHSIL_ADMIN" | "DISTRICT_ADMIN" | "ADMIN",
    assignedDistrict: cleanRole === "ADMIN" ? "" : cleanDistrict,
    assignedTehsil: cleanRole === "TEHSIL_ADMIN" ? cleanTehsil : "",
    district: cleanDistrict,
    tehsil: cleanRole === "TEHSIL_ADMIN" ? cleanTehsil : "",
    status: "active",
    emailVerified: true,
    paymentStatus: "paid",
    permissions: permissions
      ? { ...DEFAULT_ADMIN_PERMISSIONS, ...permissions }
      : { ...DEFAULT_ADMIN_PERMISSIONS },
    promotedBy: authReq.user._id,
    promotedAt: new Date(),
  });

  await AuditLog.create({
    actorId: authReq.user._id,
    actorEmail: authReq.user.email,
    actorRole: authReq.user.role?.toUpperCase(),
    action: "ADMIN_CREATED",
    targetEntity: "User",
    targetEntityId: newAdmin._id.toString(),
    previousValue: null,
    newValue: {
      role: cleanRole,
      assignedDistrict: newAdmin.assignedDistrict,
      assignedTehsil: newAdmin.assignedTehsil,
    },
    remarks: `Created ${cleanRole} (${newAdmin.name} - ${newAdmin.email}) for ${cleanTehsil ? `${cleanTehsil}, ` : ""}${cleanDistrict}`,
    ip: req.ip || "",
    userAgent: req.get("user-agent") || "",
  });

  res.status(201).json({
    success: true,
    message: "Admin account created successfully",
    data: {
      id: newAdmin._id.toString(),
      _id: newAdmin._id,
      name: newAdmin.name,
      email: newAdmin.email,
      mobile: newAdmin.mobile || "",
      role: cleanRole,
      assignedDistrict: newAdmin.assignedDistrict || "",
      assignedTehsil: newAdmin.assignedTehsil || "",
      status: "active",
      permissions: newAdmin.permissions,
      createdAt: newAdmin.createdAt
        ? new Date(newAdmin.createdAt).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0],
    },
  });
};

// 2. Update Admin Permissions
export const updateAdminPermissions = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = String(req.params.id);
  const authReq = req as AuthRequest;
  const { permissions } = req.body as { permissions: AdminPermissions };

  const admin = await findUserByIdOrRegId(id);
  if (!admin) {
    throw new AppError(404, "Admin not found");
  }

  const previousPermissions = admin.permissions;
  admin.permissions = { ...admin.permissions, ...permissions };
  await admin.save();

  // Log Audit
  await AuditLog.create({
    actorId: authReq.user._id,
    actorEmail: authReq.user.email,
    actorRole: authReq.user.role?.toUpperCase(),
    action: "PERMISSIONS_UPDATED",
    targetEntity: "User",
    targetEntityId: admin._id.toString(),
    previousValue: previousPermissions,
    newValue: admin.permissions,
    remarks: `Permissions updated for admin ${admin.name} (${admin.email})`,
    ip: req.ip || "",
    userAgent: req.get("user-agent") || "",
  });

  res.json({
    success: true,
    message: "Admin permissions updated successfully",
    data: {
      id: admin._id.toString(),
      _id: admin._id,
      name: admin.name,
      email: admin.email,
      role: (admin.role?.toUpperCase() || "ADMIN") as
        | "ADMIN"
        | "TEHSIL_ADMIN"
        | "DISTRICT_ADMIN"
        | "SUPERADMIN",
      assignedDistrict: admin.assignedDistrict || "",
      assignedTehsil: admin.assignedTehsil || "",
      status: (admin.status === "disabled" ? "inactive" : "active") as "active" | "inactive",
      permissions: admin.permissions,
      createdAt: admin.createdAt
        ? new Date(admin.createdAt).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0],
    },
  });
};

// 3. Admin Creation / Promotion Flow (Super Admin changes user role)
export const changeUserRole = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = String(req.params.id);
  const authReq = req as AuthRequest;
  const { role, permissions, assignedDistrict, assignedTehsil } = req.body as {
    role:
      | "USER"
      | "ADMIN"
      | "TEHSIL_ADMIN"
      | "DISTRICT_ADMIN"
      | "SUPERADMIN"
      | "user"
      | "admin"
      | "tehsil_admin"
      | "district_admin"
      | "superadmin";
    permissions?: AdminPermissions;
    assignedDistrict?: string;
    assignedTehsil?: string;
  };

  if (!role) {
    throw new AppError(400, "Role is required");
  }

  const targetUser = await findUserByIdOrRegId(id);
  if (!targetUser) {
    throw new AppError(404, "User not found");
  }

  const oldRole = targetUser.role?.toUpperCase() || "USER";
  const newRole = role.toUpperCase() as
    | "USER"
    | "ADMIN"
    | "TEHSIL_ADMIN"
    | "DISTRICT_ADMIN"
    | "SUPERADMIN";

  // Prevent modifying another Super Admin unless you are one
  if (oldRole === "SUPERADMIN" && targetUser._id.toString() !== authReq.user._id.toString()) {
    throw new AppError(403, "Cannot demote or modify another Super Admin");
  }

  if (
    (newRole === "DISTRICT_ADMIN" || newRole === "TEHSIL_ADMIN") &&
    !String(assignedDistrict ?? targetUser.assignedDistrict ?? "").trim()
  ) {
    throw new AppError(400, "Assigned District is required for District/Tehsil Admin");
  }
  if (
    newRole === "TEHSIL_ADMIN" &&
    !String(assignedTehsil ?? targetUser.assignedTehsil ?? "").trim()
  ) {
    throw new AppError(400, "Assigned Tehsil is required for Tehsil Admin");
  }

  targetUser.role = newRole;

  if (
    newRole === "ADMIN" ||
    newRole === "TEHSIL_ADMIN" ||
    newRole === "DISTRICT_ADMIN"
  ) {
    targetUser.promotedBy = authReq.user._id;
    targetUser.promotedAt = new Date();
    targetUser.permissions = permissions || targetUser.permissions || { ...DEFAULT_ADMIN_PERMISSIONS };
    if (newRole === "DISTRICT_ADMIN") {
      targetUser.assignedDistrict = String(assignedDistrict ?? targetUser.assignedDistrict ?? "").trim();
      targetUser.assignedTehsil = "";
    } else if (newRole === "TEHSIL_ADMIN") {
      targetUser.assignedDistrict = String(assignedDistrict ?? targetUser.assignedDistrict ?? "").trim();
      targetUser.assignedTehsil = String(assignedTehsil ?? targetUser.assignedTehsil ?? "").trim();
    }
  }

  await targetUser.save();

  // Log Audit
  await AuditLog.create({
    actorId: authReq.user._id,
    actorEmail: authReq.user.email,
    actorRole: authReq.user.role?.toUpperCase(),
    action: newRole === "ADMIN" ? "USER_PROMOTED_TO_ADMIN" : "ADMIN_ROLE_REVOKED",
    targetEntity: "User",
    targetEntityId: targetUser._id.toString(),
    previousValue: { role: oldRole },
    newValue: { role: newRole, permissions: targetUser.permissions },
    remarks: `User ${targetUser.name} role changed from ${oldRole} to ${newRole}`,
    ip: req.ip || "",
    userAgent: req.get("user-agent") || "",
  });

  res.json({
    success: true,
    message: `User role successfully changed to ${newRole}`,
    data: toPublicUser(targetUser),
  });
};

// 4. Create User (Super Admin direct creation)
export const createSuperAdminUser = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const body = req.body;
  const email =
    body.email?.trim().toLowerCase() ||
    `user_${Date.now()}@damamisamaj.org`;

  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError(409, "User with this email already exists");
  }

  const regId = body.regId || (await generateNextRegId());
  const randomPassword = crypto.randomBytes(16).toString("hex") + "A1!";
  const familyMembers = Array.isArray(body.familyMembers)
    ? body.familyMembers.map((fm: Record<string, unknown>, idx: number) => ({
        ...fm,
        id: (typeof fm.id === "string" && fm.id.trim()) || `fm-${idx + 1}`,
      }))
    : [];

  const newUser = await User.create({
    ...body,
    email,
    password: randomPassword,
    regId,
    familyMembers,
    status: body.status || "active",
    paymentStatus: body.paymentStatus || "unpaid",
    certificateDownloaded: false,
    role: body.role?.toUpperCase() || "USER",
    permissions: body.role === "ADMIN" ? (body.permissions || DEFAULT_ADMIN_PERMISSIONS) : undefined,
  });

  res.status(201).json({
    success: true,
    message: "User created successfully by Super Admin",
    data: toPublicUser(newUser),
  });
};

// 5. Delete User (Super Admin only)
export const deleteSuperAdminUser = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = String(req.params.id);
  const authReq = req as AuthRequest;
  const user = await findUserByIdOrRegId(id);

  if (!user) throw new AppError(404, "User not found");

  if (user.role?.toUpperCase() === "SUPERADMIN") {
    throw new AppError(403, "Cannot delete a Super Admin account");
  }

  const deletedInfo = { id: user._id, email: user.email, name: user.name, role: user.role };
  await User.findByIdAndDelete(user._id);

  await AuditLog.create({
    actorId: authReq.user._id,
    actorEmail: authReq.user.email,
    actorRole: authReq.user.role?.toUpperCase(),
    action: "USER_DELETED",
    targetEntity: "User",
    targetEntityId: user._id.toString(),
    previousValue: deletedInfo,
    newValue: null,
    remarks: `User ${deletedInfo.name} (${deletedInfo.email}) deleted`,
    ip: req.ip || "",
    userAgent: req.get("user-agent") || "",
  });

  res.json({
    success: true,
    message: "User deleted successfully",
    data: true,
  });
};

// 6. Get Audit Logs
export const getAuditLogs = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const { page = 1, limit = 50 } = req.query;
  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.max(1, Math.min(100, Number(limit)));

  const [logs, total] = await Promise.all([
    AuditLog.find()
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    AuditLog.countDocuments(),
  ]);

  res.json({
    success: true,
    message: "Audit logs retrieved successfully",
    data: logs,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
};

// 7. Manual User Payment Status Update (Super Admin Bank Statement Verification)
export const updateUserPaymentStatus = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = String(req.params.id);
  const authReq = req as AuthRequest;
  const { paymentStatus, remarks = "Manual bank statement verification by Super Admin" } = req.body;

  if (!["paid", "unpaid", "pending"].includes(paymentStatus)) {
    throw new AppError(400, "Invalid payment status. Must be paid, unpaid, or pending");
  }

  const user = await findUserByIdOrRegId(id);
  if (!user) throw new AppError(404, "User not found");

  const oldPaymentStatus = user.paymentStatus;
  user.paymentStatus = paymentStatus;
  await user.save();

  let payment = await Payment.findOne({ user: user._id }).sort({ createdAt: -1 });
  if (!payment && paymentStatus === "paid") {
    payment = await Payment.create({
      user: user._id,
      regId: user.regId || "",
      userName: user.name,
      amount: 500,
      method: "Bank Transfer / QR",
      transactionRef: `BANK-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`,
      status: "VERIFIED",
      verifiedBy: authReq.user._id,
      verifiedAt: new Date(),
      remarks,
    });
  } else if (payment) {
    payment.status = paymentStatus === "paid" ? "VERIFIED" : paymentStatus === "pending" ? "PENDING" : "REJECTED";
    payment.verifiedBy = authReq.user._id;
    payment.verifiedAt = new Date();
    payment.remarks = remarks;
    await payment.save();
  }

  await AuditLog.create({
    actorId: authReq.user._id,
    actorEmail: authReq.user.email,
    actorRole: authReq.user.role?.toUpperCase(),
    action: "USER_PAYMENT_STATUS_UPDATED",
    targetEntity: "User",
    targetEntityId: user._id.toString(),
    previousValue: { paymentStatus: oldPaymentStatus },
    newValue: { paymentStatus },
    remarks: `User ${user.name} paymentStatus changed from ${oldPaymentStatus} to ${paymentStatus}: ${remarks}`,
    ip: req.ip || "",
    userAgent: req.get("user-agent") || "",
  });

  res.json({
    success: true,
    message: `Payment status successfully updated to ${paymentStatus}`,
    data: toPublicUser(user),
  });
};

// 8. Set Admin Credentials / Direct Password Reset by Super Admin
export const setAdminCredentials = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = String(req.params.id);
  const authReq = req as AuthRequest;
  const { email, password, mobile, name, assignedDistrict, assignedTehsil, role } = req.body;

  const targetUser = await findUserByIdOrRegId(id);
  if (!targetUser) {
    throw new AppError(404, "Admin or user not found");
  }

  // Prevent modifying another Super Admin unless you are one
  if (
    targetUser.role?.toUpperCase() === "SUPERADMIN" &&
    targetUser._id.toString() !== authReq.user._id.toString()
  ) {
    throw new AppError(403, "Cannot modify credentials of another Super Admin");
  }

  const oldValues = {
    email: targetUser.email,
    mobile: targetUser.mobile,
  };

  // If changing email, check uniqueness
  if (email && email.trim().toLowerCase() !== targetUser.email) {
    const existing = await User.findOne({
      email: email.trim().toLowerCase(),
      _id: { $ne: targetUser._id },
    });
    if (existing) {
      throw new AppError(409, "Email is already in use by another account");
    }
    targetUser.email = email.trim().toLowerCase();
  }

  if (mobile !== undefined) {
    targetUser.mobile = mobile.trim();
  }

  if (name !== undefined && name.trim()) {
    targetUser.name = name.trim();
  }

  if (role && ["ADMIN", "TEHSIL_ADMIN", "DISTRICT_ADMIN"].includes(String(role).toUpperCase()) && targetUser.role?.toUpperCase() !== "SUPERADMIN") {
    targetUser.role = String(role).toUpperCase() as "ADMIN" | "TEHSIL_ADMIN" | "DISTRICT_ADMIN";
  }

  if (assignedDistrict !== undefined) {
    targetUser.assignedDistrict = String(assignedDistrict).trim();
  }

  if (assignedTehsil !== undefined) {
    targetUser.assignedTehsil = String(assignedTehsil).trim();
  }

  if (password && password.trim()) {
    if (password.trim().length < 6) {
      throw new AppError(400, "Password must be at least 6 characters long");
    }
    targetUser.password = password.trim();
    targetUser.passwordChangedAt = new Date();
  }

  await targetUser.save();
  await RefreshSession.deleteMany({ user: targetUser._id });

  // Log Audit
  await AuditLog.create({
    actorId: authReq.user._id,
    actorEmail: authReq.user.email,
    actorRole: authReq.user.role?.toUpperCase(),
    action: "ADMIN_CREDENTIALS_UPDATED",
    targetEntity: "User",
    targetEntityId: targetUser._id.toString(),
    previousValue: oldValues,
    newValue: {
      email: targetUser.email,
      mobile: targetUser.mobile,
      passwordUpdated: !!password,
    },
    remarks: `Credentials updated for admin/user ${targetUser.name} (${targetUser.email})`,
    ip: req.ip || "",
    userAgent: req.get("user-agent") || "",
  });

  res.json({
    success: true,
    message: "Admin credentials / password updated successfully",
    data: toPublicUser(targetUser),
  });
};
