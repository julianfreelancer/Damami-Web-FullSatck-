import mongoose, {
  type HydratedDocument,
  type Model,
  Schema,
  type Types,
} from "mongoose";
import bcrypt from "bcryptjs";
import {
  DEFAULT_ADMIN_PERMISSIONS,
  USER_ROLES,
  type AdminPermissions,
  type UserRole,
  type VerificationStage,
  type VerificationStepStatus,
} from "../types/auth.types";

export interface IVerificationStep {
  status: VerificationStepStatus;
  verifiedBy?: Types.ObjectId;
  verifiedByName?: string;
  verifiedAt?: Date;
  remarks?: string;
}

export interface IFamilyMember {
  id?: string;
  nameAddressGotra: string;
  age: string;
  gender: string;
  education?: string;
  occupation?: string;
  income?: string;
  maritalStatus?: string;
  relationToHead?: string;
  mobile?: string;
  details?: string;
  photo?: string | null;
}

export interface IUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password?: string;
  profilePic?: string;
  role: UserRole;
  status: "active" | "pending" | "inactive" | "disabled";
  emailVerified: boolean;
  emailVerificationTokenHash?: string;
  emailVerificationExpiresAt?: Date;
  passwordResetTokenHash?: string;
  passwordResetExpiresAt?: Date;
  passwordResetOtpHash?: string;
  passwordResetOtpExpiresAt?: Date;
  passwordChangedAt?: Date;

  // Community Application & Member Fields
  regId?: string;
  fatherName?: string;
  caste?: string;
  gotra?: string;
  village?: string;
  tehsil?: string;
  district?: string;
  familyId?: string;
  feeAmount?: number;
  mobile?: string;
  place?: string;
  date?: string;
  signature?: string;
  paymentStatus: "unpaid" | "pending" | "paid";
  certificateDownloaded: boolean;
  certificateDownloadCount: number;
  registrationDate?: string;
  familyMembers: IFamilyMember[];

  // Admin Area Scope & Permission Fields
  assignedDistrict?: string;
  assignedTehsil?: string;
  permissions: AdminPermissions;
  promotedBy?: Types.ObjectId;
  promotedAt?: Date;

  // Multi-Tier Verification Pipeline (Tehsil -> District -> Super Admin)
  verificationStage?: VerificationStage;
  tehsilVerification?: IVerificationStep;
  districtVerification?: IVerificationStep;
  superAdminVerification?: IVerificationStep;

  createdAt: Date;
  updatedAt: Date;
  matchPassword(password: string): Promise<boolean>;
}

type UserModel = Model<IUser>;

const familyMemberSchema = new Schema<IFamilyMember>(
  {
    id: { type: String },
    nameAddressGotra: { type: String, required: true, trim: true },
    age: { type: String, required: true },
    gender: { type: String, required: true },
    education: { type: String, default: "" },
    occupation: { type: String, default: "" },
    income: { type: String, default: "" },
    maritalStatus: { type: String, default: "" },
    relationToHead: { type: String, default: "" },
    mobile: { type: String, default: "" },
    details: { type: String, default: "" },
    photo: { type: String, default: null },
  },
  { _id: true },
);

const adminPermissionsSchema = new Schema<AdminPermissions>(
  {
    dashboard: { type: Boolean, default: true },
    users: { type: Boolean, default: true },
    paidUsers: { type: Boolean, default: true },
    unpaidUsers: { type: Boolean, default: false },
    certificates: { type: Boolean, default: true },
    payments: { type: Boolean, default: false },
    reports: { type: Boolean, default: false },
    analytics: { type: Boolean, default: true },
    updateUser: { type: Boolean, default: false },
  },
  { _id: false },
);

const verificationStepSchema = new Schema<IVerificationStep>(
  {
    status: {
      type: String,
      enum: ["PENDING", "VERIFIED", "REJECTED"],
      default: "PENDING",
    },
    verifiedBy: { type: Schema.Types.ObjectId, ref: "User" },
    verifiedByName: { type: String, default: "" },
    verifiedAt: { type: Date },
    remarks: { type: String, default: "" },
  },
  { _id: false },
);

const userSchema = new Schema<IUser, UserModel>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    password: { type: String, required: true, select: false },
    profilePic: {
      type: String,
      default:
        "https://icon-library.com/images/anonymous-avatar-icon/anonymous-avatar-icon-25.jpg",
    },
    role: { type: String, enum: USER_ROLES, default: "user", index: true },
    status: {
      type: String,
      enum: ["active", "pending", "inactive", "disabled"],
      default: "active",
      index: true,
    },
    emailVerified: { type: Boolean, default: false },
    emailVerificationTokenHash: { type: String, select: false },
    emailVerificationExpiresAt: { type: Date, select: false },
    passwordResetTokenHash: { type: String, select: false },
    passwordResetExpiresAt: { type: Date, select: false },
    passwordResetOtpHash: { type: String, select: false },
    passwordResetOtpExpiresAt: { type: Date, select: false },
    passwordChangedAt: { type: Date, select: false },

    // Community Registration Fields
    regId: { type: String, unique: true, sparse: true, index: true },
    fatherName: { type: String, trim: true, default: "" },
    caste: { type: String, trim: true, default: "दमामी" },
    gotra: { type: String, trim: true, default: "" },
    village: { type: String, trim: true, default: "", index: true },
    tehsil: { type: String, trim: true, default: "", index: true },
    district: { type: String, trim: true, default: "", index: true },
    familyId: { type: String, trim: true, default: "", index: true },
    feeAmount: { type: Number, default: 500 },
    mobile: { type: String, trim: true, default: "", index: true },
    place: { type: String, default: "" },
    date: { type: String, default: "" },
    signature: { type: String, default: null },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "pending", "paid"],
      default: "unpaid",
      index: true,
    },
    certificateDownloaded: { type: Boolean, default: false },
    certificateDownloadCount: { type: Number, default: 0 },
    registrationDate: { type: String, default: () => new Date().toISOString().split("T")[0] },
    familyMembers: { type: [familyMemberSchema], default: [] },

    // Admin Area Scope & Permissions
    assignedDistrict: { type: String, trim: true, default: "", index: true },
    assignedTehsil: { type: String, trim: true, default: "", index: true },
    permissions: {
      type: adminPermissionsSchema,
      default: () => ({ ...DEFAULT_ADMIN_PERMISSIONS }),
    },
    promotedBy: { type: Schema.Types.ObjectId, ref: "User" },
    promotedAt: { type: Date },

    // Multi-Tier Verification Pipeline (set to TEHSIL_PENDING on application submission)
    verificationStage: {
      type: String,
      enum: [
        "TEHSIL_PENDING",
        "DISTRICT_PENDING",
        "SUPERADMIN_PENDING",
        "VERIFIED",
        "REJECTED",
      ],
      index: true,
    },
    tehsilVerification: {
      type: verificationStepSchema,
      default: () => ({ status: "PENDING" }),
    },
    districtVerification: {
      type: verificationStepSchema,
      default: () => ({ status: "PENDING" }),
    },
    superAdminVerification: {
      type: verificationStepSchema,
      default: () => ({ status: "PENDING" }),
    },
  },
  { timestamps: true },
);

// Compound indexes for fast location filtering and status queries
userSchema.index({ district: 1, tehsil: 1, village: 1 });
userSchema.index({ status: 1, paymentStatus: 1 });

userSchema.methods.matchPassword = async function (
  enteredPassword: string,
): Promise<boolean> {
  if (!this.password) return false;
  return bcrypt.compare(enteredPassword, this.password);
};

userSchema.pre("save", async function (this: HydratedDocument<IUser>) {
  if (!this.isModified("password") || !this.password) {
    return;
  }
  this.password = await bcrypt.hash(this.password, 12);
});

// In Next.js dev mode, HMR re-evaluates modules while mongoose.models caches old schemas.
// Refresh the User model if cached schema lacks newly added enum values or fields.
if (process.env.NODE_ENV !== "production" && mongoose.models.User) {
  const cachedRolePath = mongoose.models.User.schema.path("role") as
    | { enumValues?: string[] }
    | undefined;
  if (
    !cachedRolePath?.enumValues?.includes("TEHSIL_ADMIN") ||
    !mongoose.models.User.schema.path("verificationStage")
  ) {
    mongoose.deleteModel("User");
  }
}

const User =
  (mongoose.models.User as UserModel | undefined) ??
  mongoose.model<IUser, UserModel>("User", userSchema);

export default User;
