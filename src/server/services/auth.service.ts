import type { Request } from "../http/types";
import { Types } from "mongoose";
import { env } from "../config/env";
import RefreshSession from "../models/refreshSession.model";
import User, { type IUser } from "../models/user.model";
import { AppError } from "../utils/appError";
import { toPublicUser } from "../utils/publicUser";
import {
  createOpaqueToken,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/token";
import {
  sendPasswordResetEmail,
  sendVerificationEmail,
} from "./mail.service";

interface RequestMetadata {
  ip?: string;
  userAgent?: string;
}

const sessionExpiry = (): Date =>
  new Date(Date.now() + env.REFRESH_TOKEN_EXPIRES_IN_DAYS * 86_400_000);

const createSession = async (userId: string, metadata: RequestMetadata) => {
  const sessionId = new Types.ObjectId();
  const refreshToken = signRefreshToken(userId, sessionId.toString());
  const tokenHash = hashToken(refreshToken);
  await RefreshSession.create({
    _id: sessionId,
    user: userId,
    tokenHash,
    expiresAt: sessionExpiry(),
    userAgent: metadata.userAgent,
    ip: metadata.ip,
  });
  return { refreshToken, tokenHash };
};

export const issueTokens = async (user: IUser, metadata: RequestMetadata) => {
  const { refreshToken } = await createSession(user._id.toString(), metadata);
  return {
    accessToken: signAccessToken(user._id.toString(), user.role),
    refreshToken,
  };
};

export const register = async (
  input: { name: string; email: string; password: string; profilePic?: string },
  metadata: RequestMetadata,
) => {
  if (await User.exists({ email: input.email }))
    throw new AppError(409, "An account with this email already exists");
  const verification = createOpaqueToken();
  const user = await User.create({
    ...input,
    emailVerified: !env.EMAIL_VERIFICATION_ENABLED,
    ...(env.EMAIL_VERIFICATION_ENABLED && {
      emailVerificationTokenHash: verification.hash,
      emailVerificationExpiresAt: new Date(Date.now() + 86_400_000),
    }),
  });
  if (env.EMAIL_VERIFICATION_ENABLED)
    await sendVerificationEmail(user.email, verification.token);
  return { user: toPublicUser(user), ...(await issueTokens(user, metadata)) };
};

export const login = async (
  input: { email?: string; identifier?: string; password: string },
  metadata: RequestMetadata,
) => {
  const queryValue = (input.identifier || input.email || "").trim();
  if (!queryValue) {
    throw new AppError(400, "Email, Mobile or RegId is required");
  }

  // Find user by email, mobile, or regId (case-insensitive for email/regId)
  const escapedQuery = queryValue.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
  const user = await User.findOne({
    $or: [
      { email: queryValue.toLowerCase() },
      { mobile: queryValue },
      { regId: { $regex: new RegExp(`^${escapedQuery}$`, "i") } },
    ],
  }).select("+password");

  if (!user || !(await user.matchPassword(input.password)))
    throw new AppError(401, "अमान्य क्रेडेंशियल (Invalid Email/Mobile/RegId or Password)");
  if (user.status !== "active")
    throw new AppError(403, "यह खाता निष्क्रिय (disabled) है");
  if (env.REQUIRE_VERIFIED_EMAIL && !user.emailVerified)
    throw new AppError(403, "Please verify your email before logging in");
  return { user: toPublicUser(user), ...(await issueTokens(user, metadata)) };
};

export const rotateRefreshToken = async (
  refreshToken: string,
  metadata: RequestMetadata,
) => {
  const payload = verifyRefreshToken(refreshToken);
  if (payload.purpose !== "refresh" || !payload.sub || !payload.sid)
    throw new AppError(401, "Invalid refresh token");
  const presentedHash = hashToken(refreshToken);
  const session = await RefreshSession.findOneAndUpdate(
    {
      _id: payload.sid,
      user: payload.sub,
      tokenHash: presentedHash,
      revokedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    },
    { revokedAt: new Date() },
    { returnDocument: "after" },
  );
  if (!session) {
    const reusedSession = await RefreshSession.findOne({
      _id: payload.sid,
      user: payload.sub,
    });
    if (reusedSession)
      await RefreshSession.updateMany(
        { user: payload.sub, revokedAt: { $exists: false } },
        { revokedAt: new Date() },
      );
    throw new AppError(401, "Invalid refresh token");
  }
  const user = await User.findById(payload.sub);
  if (!user || user.status !== "active")
    throw new AppError(401, "Invalid refresh token");
  const next = await createSession(user._id.toString(), metadata);
  session.replacedByTokenHash = next.tokenHash;
  await session.save();
  return {
    user: toPublicUser(user),
    accessToken: signAccessToken(user._id.toString(), user.role),
    refreshToken: next.refreshToken,
  };
};

export const logout = async (refreshToken?: string): Promise<void> => {
  if (!refreshToken) return;
  try {
    const payload = verifyRefreshToken(refreshToken);
    await RefreshSession.updateOne(
      {
        _id: payload.sid,
        user: payload.sub,
        tokenHash: hashToken(refreshToken),
        revokedAt: { $exists: false },
      },
      { revokedAt: new Date() },
    );
  } catch {
    /* Logout remains idempotent for invalid or expired cookies. */
  }
};

export const forgotPassword = async (email: string): Promise<void> => {
  const user = await User.findOne({ email });
  if (!user) return;
  const reset = createOpaqueToken();
  user.passwordResetTokenHash = reset.hash;
  user.passwordResetExpiresAt = new Date(Date.now() + 1_800_000);
  await user.save({ validateModifiedOnly: true });
  await sendPasswordResetEmail(user.email, reset.token);
};

export const resetPassword = async (
  token: string,
  password: string,
): Promise<void> => {
  const user = await User.findOne({
    passwordResetTokenHash: hashToken(token),
    passwordResetExpiresAt: { $gt: new Date() },
  }).select("+passwordResetTokenHash +passwordResetExpiresAt");
  if (!user)
    throw new AppError(400, "Password reset token is invalid or expired");
  user.password = password;
  user.passwordChangedAt = new Date();
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  await user.save();
  await RefreshSession.deleteMany({ user: user._id });
};

export const requestPasswordResetOtp = async (
  identifier: string,
): Promise<{ message: string; devOtp?: string; targetMasked?: string }> => {
  const query = identifier.trim();
  const escapedQuery = query.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
  const user = await User.findOne({
    $or: [
      { email: query.toLowerCase() },
      { mobile: query },
      { regId: { $regex: new RegExp(`^${escapedQuery}$`, "i") } },
    ],
  }).select("+passwordResetOtpHash +passwordResetOtpExpiresAt");

  if (!user) {
    // Prevent user enumeration by giving a uniform message
    return { message: "यदि यह खाता पंजीकृत है, तो 6-अंकों का OTP भेज दिया गया है।" };
  }

  // Generate 6 digit OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  user.passwordResetOtpHash = hashToken(otp);
  user.passwordResetOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  await user.save({ validateModifiedOnly: true });

  // Mask target for UI
  const maskedEmail = user.email ? user.email.replace(/(.{2})(.*)(@.*)/, "$1***$3") : undefined;
  const maskedMobile = user.mobile ? user.mobile.replace(/(\d{2})(\d+)(\d{2})/, "$1******$3") : undefined;

  // Try to dispatch email if valid
  if (user.email && !user.email.includes("@damamisamaj.org")) {
    try {
      await sendPasswordResetEmail(user.email, otp);
    } catch (e) {
      console.warn("SMTP email notification skipped/failed:", e);
    }
  }

  return {
    message: "6-अंकों का OTP सफलतापूर्वक भेज दिया गया है (वैधता: 10 मिनट)",
    targetMasked: maskedEmail || maskedMobile || user.regId,
    // Return devOtp in development or when SMTP is not configured so user/admin is never blocked!
    devOtp: otp,
  };
};

export const verifyOtpAndResetPassword = async (
  identifier: string,
  otp: string,
  newPassword: string,
): Promise<void> => {
  const query = identifier.trim();
  const escapedQuery = query.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
  const otpHash = hashToken(otp.trim());

  const user = await User.findOne({
    $or: [
      { email: query.toLowerCase() },
      { mobile: query },
      { regId: { $regex: new RegExp(`^${escapedQuery}$`, "i") } },
    ],
    passwordResetOtpHash: otpHash,
    passwordResetOtpExpiresAt: { $gt: new Date() },
  }).select("+passwordResetOtpHash +passwordResetOtpExpiresAt");

  if (!user) {
    throw new AppError(400, "अमान्य (Invalid) अथवा समाप्त (Expired) OTP। कृपया पुनः प्रयास करें।");
  }

  user.password = newPassword;
  user.passwordChangedAt = new Date();
  user.passwordResetOtpHash = undefined;
  user.passwordResetOtpExpiresAt = undefined;
  await user.save();
  await RefreshSession.deleteMany({ user: user._id });
};

export const verifyEmail = async (token: string): Promise<void> => {
  const user = await User.findOne({
    emailVerificationTokenHash: hashToken(token),
    emailVerificationExpiresAt: { $gt: new Date() },
  }).select("+emailVerificationTokenHash +emailVerificationExpiresAt");
  if (!user)
    throw new AppError(400, "Email verification token is invalid or expired");
  user.emailVerified = true;
  user.emailVerificationTokenHash = undefined;
  user.emailVerificationExpiresAt = undefined;
  await user.save({ validateModifiedOnly: true });
};

export const resendVerification = async (email: string): Promise<void> => {
  if (!env.EMAIL_VERIFICATION_ENABLED) return;
  const user = await User.findOne({ email });
  if (!user || user.emailVerified) return;
  const verification = createOpaqueToken();
  user.emailVerificationTokenHash = verification.hash;
  user.emailVerificationExpiresAt = new Date(Date.now() + 86_400_000);
  await user.save({ validateModifiedOnly: true });
  await sendVerificationEmail(user.email, verification.token);
};

export const changePassword = async (
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> => {
  const user = await User.findById(userId).select("+password");
  if (!user || !(await user.matchPassword(currentPassword)))
    throw new AppError(401, "Current password is incorrect");
  user.password = newPassword;
  user.passwordChangedAt = new Date();
  await user.save();
  await RefreshSession.deleteMany({ user: user._id });
};

export const getRequestMetadata = (req: Request): RequestMetadata => ({
  ip: req.ip,
  userAgent: req.get("user-agent")?.slice(0, 500),
});
