import type { Request, Response } from "../http/types";
import Payment, { type PaymentVerificationStatus } from "../models/payment.model";
import User from "../models/user.model";
import AuditLog from "../models/auditLog.model";
import type { AuthRequest } from "../middleware/auth.middleware";
import { AppError } from "../utils/appError";
import { findUserByIdOrRegId } from "./communityUser.controller";
import { buildAreaScopeFilter, isAreaScopedAdmin } from "../utils/areaScope";

// 1. Submit Payment Details (Applicant)
export const submitPayment = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const authReq = req as AuthRequest;
  let user = authReq.user?._id ? await User.findById(authReq.user._id) : null;

  if (!user && (req.body.userId || req.body.regId)) {
    user = await findUserByIdOrRegId(req.body.userId || req.body.regId);
  }

  if (!user) {
    throw new AppError(404, "User not found. Please provide a valid applicant reference.");
  }

  const {
    transactionRef = `UPI/${new Date().getFullYear()}${Date.now().toString().slice(-6)}`,
    amount = 500,
    method = "UPI / QR",
    paymentDate = new Date(),
  } = req.body;

  const payment = await Payment.create({
    user: user._id,
    regId: user.regId || "",
    userName: user.name,
    amount: Number(amount) || 500,
    method,
    transactionRef,
    status: "PENDING",
    paymentDate: new Date(paymentDate),
    auditHistory: [
      {
        action: "PAYMENT_SUBMITTED",
        changedBy: user._id,
        previousStatus: "PENDING",
        newStatus: "PENDING",
        timestamp: new Date(),
        remarks: "Payment submitted by applicant",
      },
    ],
  });

  // Mark user's paymentStatus as pending verification
  user.paymentStatus = "pending";
  await user.save();

  res.status(201).json({
    success: true,
    message: "Payment submitted successfully and is pending verification.",
    data: {
      id: payment._id.toString(),
      userId: user._id.toString(),
      userName: user.name,
      amount: payment.amount,
      paymentDate: payment.paymentDate.toISOString(),
      method: payment.method,
      transactionRef: payment.transactionRef,
      status: payment.status,
    },
  });
};

// 2. Get Current User's Payment Status
export const getMyPaymentStatus = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const authReq = req as AuthRequest;
  let userId = authReq.user?._id;

  if (!userId && (req.query.userId || req.query.regId)) {
    const found = await findUserByIdOrRegId(String(req.query.userId || req.query.regId));
    if (found) {
      userId = found._id;
    }
  }

  if (!userId) {
    return void res.json({
      success: true,
      message: "No payment record found",
      data: null,
    });
  }

  const payment = await Payment.findOne({ user: userId }).sort({
    createdAt: -1,
  });

  res.json({
    success: true,
    message: "Payment status fetched successfully",
    data: payment
      ? {
          id: payment._id.toString(),
          userId: payment.user.toString(),
          userName: payment.userName,
          amount: payment.amount,
          paymentDate: payment.paymentDate.toISOString(),
          method: payment.method,
          transactionRef: payment.transactionRef,
          status: payment.status,
        }
      : null,
  });
};

// 3. Get All Payments for Admin / Super Admin Audit (area-scoped for Tehsil/District Admins)
export const getAllPayments = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const authReq = req as AuthRequest;
  let paymentFilter: Record<string, unknown> = {};

  if (isAreaScopedAdmin(authReq.user?.role)) {
    const areaUsers = await User.find(buildAreaScopeFilter(authReq.user))
      .select("_id")
      .lean();
    const areaUserIds = areaUsers.map((u) => u._id);
    paymentFilter = { user: { $in: areaUserIds } };
  }

  const payments = await Payment.find(paymentFilter).sort({ createdAt: -1 }).lean();

  const formatted = payments.map((p) => ({
    id: p._id.toString(),
    userId: p.user.toString(),
    userName: p.userName,
    amount: p.amount,
    paymentDate: p.paymentDate
      ? new Date(p.paymentDate).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : new Date(p.createdAt).toLocaleString("en-IN"),
    method: p.method,
    transactionRef: p.transactionRef,
    status: (p.status === "VERIFIED" ? "SUCCESS" : p.status) as
      | "SUCCESS"
      | "PENDING"
      | "FAILED",
    verificationStatus: p.status,
    remarks: p.remarks,
  }));

  res.json({
    success: true,
    message: "Payments retrieved successfully",
    data: formatted,
  });
};

// 4. Update Payment Verification Status (Super Admin Only)
export const updatePaymentStatus = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = String(req.params.id);
  const authReq = req as AuthRequest;
  const { status, remarks = "" } = req.body as {
    status: PaymentVerificationStatus;
    remarks?: string;
  };

  if (!["PENDING", "VERIFIED", "REJECTED"].includes(status)) {
    throw new AppError(400, "Invalid payment status. Must be PENDING, VERIFIED, or REJECTED");
  }

  const payment = await Payment.findById(id);
  if (!payment) {
    throw new AppError(404, "Payment record not found");
  }

  const prevStatus = payment.status;
  payment.status = status;
  payment.verifiedBy = authReq.user._id;
  payment.verifiedAt = new Date();
  payment.remarks = remarks;

  payment.auditHistory.push({
    action: `STATUS_CHANGED_TO_${status}`,
    changedBy: authReq.user._id,
    previousStatus: prevStatus,
    newStatus: status,
    timestamp: new Date(),
    remarks,
  });

  await payment.save();

  // Synchronize User payment status
  const user = await User.findById(payment.user);
  if (user) {
    if (status === "VERIFIED") {
      user.paymentStatus = "paid";
    } else if (status === "REJECTED") {
      user.paymentStatus = "unpaid";
    } else {
      user.paymentStatus = "pending";
    }
    await user.save();
  }

  // Audit Log
  await AuditLog.create({
    actorId: authReq.user._id,
    actorEmail: authReq.user.email,
    actorRole: authReq.user.role?.toUpperCase(),
    action: `PAYMENT_${status}`,
    targetEntity: "Payment",
    targetEntityId: payment._id.toString(),
    previousValue: { status: prevStatus },
    newValue: { status },
    remarks: `Payment for ${payment.userName} (${payment.transactionRef}) marked as ${status}. Remarks: ${remarks}`,
    ip: req.ip || "",
    userAgent: req.get("user-agent") || "",
  });

  res.json({
    success: true,
    message: `Payment status successfully updated to ${status}`,
    data: {
      id: payment._id.toString(),
      userId: payment.user.toString(),
      userName: payment.userName,
      amount: payment.amount,
      status: payment.status,
      verifiedAt: payment.verifiedAt,
      remarks: payment.remarks,
    },
  });
};
