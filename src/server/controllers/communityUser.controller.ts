import type { Request, Response } from "../http/types";
import crypto from "node:crypto";
import { isValidObjectId } from "mongoose";
import User, { type IFamilyMember } from "../models/user.model";
import type { AuthRequest } from "../middleware/auth.middleware";
import { AppError } from "../utils/appError";
import { generateNextRegId } from "../utils/generateRegId";
import { toPublicUser, resolveVerificationStage } from "../utils/publicUser";
import { issueTokens } from "../services/auth.service";
import {
  assertUserInAreaScope,
  isAdminOrSubAdmin,
  isAreaScopedAdmin,
  normalizeRole,
} from "../utils/areaScope";

// Helper to find user by MongoDB _id or regId
export const findUserByIdOrRegId = async (idOrRegId: string) => {
  if (isValidObjectId(idOrRegId)) {
    const user = await User.findById(idOrRegId);
    if (user) return user;
  }
  return User.findOne({ regId: idOrRegId });
};

// 1. Submit Application Form (Public / Applicant)
export const submitApplication = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const body = req.body;

  // Use provided email or generate unique community placeholder email
  const email =
    body.email?.trim().toLowerCase() ||
    `applicant_${Date.now()}_${Math.floor(Math.random() * 1000)}@damamisamaj.org`;

  // Generate unique RegId
  const regId = await generateNextRegId();

  // If user already exists with this email, prevent collision
  const existing = await User.findOne({ email });
  if (existing) {
    throw new AppError(409, "An account with this email already exists");
  }

  // Create temporary random password for public form submission
  const randomPassword = crypto.randomBytes(16).toString("hex") + "A1!";

  // Format family members with IDs if not provided
  const familyMembers: IFamilyMember[] = (body.familyMembers || []).map(
    (fm: IFamilyMember, idx: number) => ({
      ...fm,
      id: fm.id || `fm-${idx + 1}`,
    }),
  );

  // Resolve applicant mobile from top-level field or first family member mobile
  const resolvedMobile =
    body.mobile?.trim() ||
    familyMembers.find((fm) => fm.mobile?.trim())?.mobile?.trim() ||
    "";

  const newUser = await User.create({
    name: body.name,
    email,
    password: randomPassword,
    regId,
    fatherName: body.fatherName || "",
    caste: body.caste || "दमामी",
    gotra: body.gotra || "",
    village: body.village || "",
    tehsil: body.tehsil || "",
    district: body.district || "",
    familyId: body.familyId || `FAM-${Math.floor(10000 + Math.random() * 90000)}`,
    feeAmount: body.feeAmount || 500,
    mobile: resolvedMobile,
    place: body.place || "",
    date: body.date || new Date().toISOString().split("T")[0],
    signature: body.signature || null,
    status: "active",
    paymentStatus: "unpaid",
    certificateDownloaded: false,
    certificateDownloadCount: 0,
    registrationDate: new Date().toISOString().split("T")[0],
    familyMembers,
    role: "USER",
    emailVerified: false,
    verificationStage: "TEHSIL_PENDING",
    tehsilVerification: { status: "PENDING" },
    districtVerification: { status: "PENDING" },
    superAdminVerification: { status: "PENDING" },
  });

  const { accessToken } = await issueTokens(newUser, {
    ip: req.ip,
    userAgent: req.get("user-agent"),
  });

  res.status(201).json({
    success: true,
    message: "Application submitted successfully",
    data: {
      ...toPublicUser(newUser),
      accessToken,
    },
  });
};

// 2. Get Current User Details
export const getCurrentUser = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const authReq = req as AuthRequest;
  const user = await User.findById(authReq.user._id);
  if (!user) {
    throw new AppError(404, "User not found");
  }
  res.json({
    success: true,
    message: "User retrieved successfully",
    data: toPublicUser(user),
  });
};

// 3. Get User By ID or RegId
export const getUserById = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = String(req.params.id);
  const authReq = req as AuthRequest;
  const user = await findUserByIdOrRegId(id);

  if (!user) {
    throw new AppError(404, "User not found");
  }

  // Authorization check: User can only view themselves unless Admin/AreaAdmin/SuperAdmin
  const currentRole = normalizeRole(authReq.user?.role);
  const isOwner =
    authReq.user?._id?.toString() === user._id.toString() ||
    authReq.user?.regId === user.regId;

  if (!isAdminOrSubAdmin(currentRole) && !isOwner) {
    throw new AppError(403, "You do not have permission to view this user");
  }

  if (isAreaScopedAdmin(currentRole) && !isOwner) {
    assertUserInAreaScope(authReq.user, user);
  }

  res.json({
    success: true,
    message: "User fetched successfully",
    data: toPublicUser(user),
  });
};

// 4. Update User Details
export const updateUserDetails = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = String(req.params.id);
  const authReq = req as AuthRequest;
  const user = await findUserByIdOrRegId(id);

  if (!user) {
    throw new AppError(404, "User not found");
  }

  const currentRole = normalizeRole(authReq.user?.role);
  const isOwner = authReq.user?._id?.toString() === user._id.toString();

  // Permission Guard
  if (
    currentRole === "ADMIN" ||
    currentRole === "TEHSIL_ADMIN" ||
    currentRole === "DISTRICT_ADMIN"
  ) {
    if (isAreaScopedAdmin(currentRole)) {
      assertUserInAreaScope(authReq.user, user);
    }
    const canUpdate = authReq.user.permissions?.updateUser === true;
    if (!canUpdate) {
      throw new AppError(
        403,
        "Permission Denied: You do not have permission to update user details.",
      );
    }
  } else if (currentRole !== "SUPERADMIN" && !isOwner) {
    throw new AppError(
      403,
      "You do not have permission to update this user.",
    );
  }

  // Prevent mass-assignment of sensitive security fields
  const allowedFields = [
    "name",
    "fatherName",
    "caste",
    "gotra",
    "village",
    "tehsil",
    "district",
    "familyId",
    "mobile",
    "place",
    "date",
    "signature",
    "familyMembers",
  ];

  if (currentRole === "SUPERADMIN") {
    allowedFields.push("status", "paymentStatus");
  }

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      (user as unknown as Record<string, unknown>)[field] = req.body[field];
    }
  }

  await user.save();

  res.json({
    success: true,
    message: "User details updated successfully",
    data: toPublicUser(user),
  });
};

// 5. Family Members CRUD
export const addFamilyMember = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = String(req.params.id);
  const authReq = req as AuthRequest;
  const user = await findUserByIdOrRegId(id);

  if (!user) throw new AppError(404, "User not found");

  const currentRole = normalizeRole(authReq.user?.role);
  const isOwner = authReq.user?._id?.toString() === user._id.toString();

  if (!isAdminOrSubAdmin(currentRole) && !isOwner) {
    throw new AppError(403, "Permission denied");
  }
  if (isAreaScopedAdmin(currentRole) && !isOwner) {
    assertUserInAreaScope(authReq.user, user);
  }

  const newMember: IFamilyMember = {
    ...req.body,
    id: req.body.id || `fm-${user.familyMembers.length + 1}`,
  };

  user.familyMembers.push(newMember);
  await user.save();

  res.status(201).json({
    success: true,
    message: "Family member added successfully",
    data: user.familyMembers,
  });
};

export const updateFamilyMember = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = String(req.params.id);
  const memberId = String(req.params.memberId);
  const authReq = req as AuthRequest;
  const user = await findUserByIdOrRegId(id);

  if (!user) throw new AppError(404, "User not found");

  const currentRole = normalizeRole(authReq.user?.role);
  const isOwner = authReq.user?._id?.toString() === user._id.toString();

  if (!isAdminOrSubAdmin(currentRole) && !isOwner) {
    throw new AppError(403, "Permission denied");
  }
  if (isAreaScopedAdmin(currentRole) && !isOwner) {
    assertUserInAreaScope(authReq.user, user);
  }

  const member = user.familyMembers.find(
    (m) =>
      m.id === memberId ||
      ((m as unknown as { _id?: { toString(): string } })._id?.toString() === memberId),
  );

  if (!member) throw new AppError(404, "Family member not found");

  Object.assign(member, req.body);
  await user.save();

  res.json({
    success: true,
    message: "Family member updated successfully",
    data: user.familyMembers,
  });
};

export const deleteFamilyMember = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = String(req.params.id);
  const memberId = String(req.params.memberId);
  const authReq = req as AuthRequest;
  const user = await findUserByIdOrRegId(id);

  if (!user) throw new AppError(404, "User not found");

  const currentRole = normalizeRole(authReq.user?.role);
  const isOwner = authReq.user?._id?.toString() === user._id.toString();

  if (!isAdminOrSubAdmin(currentRole) && !isOwner) {
    throw new AppError(403, "Permission denied");
  }
  if (isAreaScopedAdmin(currentRole) && !isOwner) {
    assertUserInAreaScope(authReq.user, user);
  }

  user.familyMembers = user.familyMembers.filter(
    (m) =>
      m.id !== memberId &&
      ((m as unknown as { _id?: { toString(): string } })._id?.toString() !== memberId),
  );

  await user.save();

  res.json({
    success: true,
    message: "Family member deleted successfully",
    data: user.familyMembers,
  });
};

// 7. Public Lookup Member / Search Certificate by RegId, Mobile, or Name
export const lookupMemberForCertificate = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const query = String(req.query.q || req.query.query || "").trim();
  if (!query) {
    throw new AppError(400, "कृपया पंजीकरण क्रमांक (RegId), मोबाइल नंबर या नाम दर्ज करें");
  }

  const escaped = query.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
  const regex = new RegExp(escaped, "i");
  const digits = query.replace(/\D/g, "");
  const last10Digits = digits.length >= 10 ? digits.slice(-10) : "";

  const orConditions: Record<string, unknown>[] = [
    { regId: { $regex: regex } },
    { mobile: query },
    { "familyMembers.mobile": query },
    { name: { $regex: regex } },
    { email: query.toLowerCase() },
  ];

  if (last10Digits.length === 10) {
    orConditions.push({ mobile: last10Digits });
    orConditions.push({ mobile: { $regex: new RegExp(`${last10Digits}$`) } });
    orConditions.push({ "familyMembers.mobile": last10Digits });
    orConditions.push({ "familyMembers.mobile": { $regex: new RegExp(`${last10Digits}$`) } });
  }

  const users = await User.find({
    $or: orConditions,
  })
    .limit(10)
    .lean();

  const formatted = users.map((u) => {
    const verificationStage = resolveVerificationStage(u);
    const legacyVerified = !u.verificationStage && u.paymentStatus === "paid";

    return {
      id: u._id.toString(),
      regId: u.regId || "",
      name: u.name,
      fatherName: u.fatherName || "",
      caste: u.caste || "दमामी",
      gotra: u.gotra || "",
      village: u.village || "",
      tehsil: u.tehsil || "",
      district: u.district || "",
      place: u.place || u.village || "",
      feeAmount: u.feeAmount ?? 500,
      mobile: u.mobile ? u.mobile.replace(/(\d{2})(\d+)(\d{2})/, "$1******$3") : "",
      paymentStatus: u.paymentStatus || "unpaid",
      certificateDownloaded: Boolean(u.certificateDownloaded),
      certificateDownloadCount: u.certificateDownloadCount || 0,
      registrationDate: u.registrationDate || (u.createdAt ? new Date(u.createdAt).toISOString().split("T")[0] : ""),
      verificationStage,
      tehsilVerification: {
        status: u.tehsilVerification?.status || (legacyVerified ? "VERIFIED" : "PENDING"),
        verifiedByName: u.tehsilVerification?.verifiedByName || "",
        verifiedAt: u.tehsilVerification?.verifiedAt ? new Date(u.tehsilVerification.verifiedAt).toISOString() : undefined,
        remarks: u.tehsilVerification?.remarks || "",
      },
      districtVerification: {
        status: u.districtVerification?.status || (legacyVerified ? "VERIFIED" : "PENDING"),
        verifiedByName: u.districtVerification?.verifiedByName || "",
        verifiedAt: u.districtVerification?.verifiedAt ? new Date(u.districtVerification.verifiedAt).toISOString() : undefined,
        remarks: u.districtVerification?.remarks || "",
      },
      superAdminVerification: {
        status: u.superAdminVerification?.status || (legacyVerified ? "VERIFIED" : "PENDING"),
        verifiedByName: u.superAdminVerification?.verifiedByName || "",
        verifiedAt: u.superAdminVerification?.verifiedAt ? new Date(u.superAdminVerification.verifiedAt).toISOString() : undefined,
        remarks: u.superAdminVerification?.remarks || "",
      },
    };
  });

  res.json({
    success: true,
    message: formatted.length > 0 ? "सफलतापूर्वक खोजा गया" : "कोई रिकॉर्ड नहीं मिला",
    data: formatted,
  });
};
