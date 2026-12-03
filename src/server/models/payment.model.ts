import mongoose, { Schema, type Model, type Types } from "mongoose";

export type PaymentVerificationStatus = "PENDING" | "VERIFIED" | "REJECTED";

export interface IPaymentAuditEntry {
  action: string;
  changedBy: Types.ObjectId;
  previousStatus: PaymentVerificationStatus;
  newStatus: PaymentVerificationStatus;
  timestamp: Date;
  remarks?: string;
}

export interface IPayment {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  regId: string;
  userName: string;
  amount: number;
  method: string;
  transactionRef: string;
  status: PaymentVerificationStatus;
  paymentDate: Date;
  verifiedBy?: Types.ObjectId;
  verifiedAt?: Date;
  remarks?: string;
  auditHistory: IPaymentAuditEntry[];
  createdAt: Date;
  updatedAt: Date;
}

type PaymentModel = Model<IPayment>;

const paymentAuditEntrySchema = new Schema<IPaymentAuditEntry>(
  {
    action: { type: String, required: true },
    changedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    previousStatus: {
      type: String,
      enum: ["PENDING", "VERIFIED", "REJECTED"],
      required: true,
    },
    newStatus: {
      type: String,
      enum: ["PENDING", "VERIFIED", "REJECTED"],
      required: true,
    },
    timestamp: { type: Date, default: Date.now },
    remarks: { type: String, default: "" },
  },
  { _id: false },
);

const paymentSchema = new Schema<IPayment, PaymentModel>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    regId: { type: String, default: "", index: true },
    userName: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, default: 500 },
    method: { type: String, default: "UPI / QR" },
    transactionRef: { type: String, required: true, trim: true, index: true },
    status: {
      type: String,
      enum: ["PENDING", "VERIFIED", "REJECTED"],
      default: "PENDING",
      index: true,
    },
    paymentDate: { type: Date, default: Date.now },
    verifiedBy: { type: Schema.Types.ObjectId, ref: "User" },
    verifiedAt: { type: Date },
    remarks: { type: String, default: "" },
    auditHistory: { type: [paymentAuditEntrySchema], default: [] },
  },
  { timestamps: true },
);

paymentSchema.index({ user: 1, status: 1 });

const Payment =
  (mongoose.models.Payment as PaymentModel | undefined) ??
  mongoose.model<IPayment, PaymentModel>("Payment", paymentSchema);

export default Payment;
