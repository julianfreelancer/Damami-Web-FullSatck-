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
    role: { $in: ["ADMIN", "admin", "SUPERADMIN", "superadmin"] },
  })
    .sort({ createdAt: -1 })
    .lean();

  const formattedAdmins = admins.map((a) => ({
    id: a._id.toString(),
    _id: a._id,
    name: a.name,
    email: a.email,
    role: (a.role?.toUpperCase() || "ADMIN") as "ADMIN" | "SUPERADMIN",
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
      role: (admin.role?.toUpperCase() || "ADMIN") as "ADMIN" | "SUPERADMIN",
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
  const { role, permissions } = req.body as {
    role: "USER" | "ADMIN" | "SUPERADMIN" | "user" | "admin" | "superadmin";
    permissions?: AdminPermissions;
  };

  if (!role) {
    throw new AppError(400, "Role is required");
  }

  const targetUser = await findUserByIdOrRegId(id);
  if (!targetUser) {
    throw new AppError(404, "User not found");
  }

  const oldRole = targetUser.role?.toUpperCase() || "USER";
  const newRole = role.toUpperCase() as "USER" | "ADMIN" | "SUPERADMIN";

  // Prevent modifying another Super Admin unless you are one
  if (oldRole === "SUPERADMIN" && targetUser._id.toString() !== authReq.user._id.toString()) {
    throw new AppError(403, "Cannot demote or modify another Super Admin");
  }

  targetUser.role = newRole;

  if (newRole === "ADMIN") {
    targetUser.promotedBy = authReq.user._id;
    targetUser.promotedAt = new Date();
    targetUser.permissions = permissions || targetUser.permissions || { ...DEFAULT_ADMIN_PERMISSIONS };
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

  const newUser = await User.create({
    ...body,
    email,
    password: randomPassword,
    regId,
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
  const { email, password, mobile, name } = req.body;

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
