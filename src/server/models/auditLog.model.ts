import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IAuditLog {
  _id: Types.ObjectId;
  actorId?: Types.ObjectId;
  actorEmail?: string;
  actorRole?: string;
  action: string;
  targetEntity: string;
  targetEntityId: string;
  previousValue?: unknown;
  newValue?: unknown;
  remarks?: string;
  ip?: string;
  userAgent?: string;
  createdAt: Date;
}

type AuditLogModel = Model<IAuditLog>;

const auditLogSchema = new Schema<IAuditLog, AuditLogModel>(
  {
    actorId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    actorEmail: { type: String, default: "" },
    actorRole: { type: String, default: "" },
    action: { type: String, required: true, index: true },
    targetEntity: { type: String, required: true, index: true },
    targetEntityId: { type: String, required: true, index: true },
    previousValue: { type: Schema.Types.Mixed },
    newValue: { type: Schema.Types.Mixed },
    remarks: { type: String, default: "" },
    ip: { type: String, default: "" },
    userAgent: { type: String, default: "" },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

auditLogSchema.index({ targetEntity: 1, targetEntityId: 1, createdAt: -1 });

const AuditLog =
  (mongoose.models.AuditLog as AuditLogModel | undefined) ??
  mongoose.model<IAuditLog, AuditLogModel>("AuditLog", auditLogSchema);

export default AuditLog;
