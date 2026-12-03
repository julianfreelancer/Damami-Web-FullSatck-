import type { CookieOptions, Request, Response } from "../http/types";
import { env } from "../config/env";
import * as authService from "../services/auth.service";
import type { AuthRequest } from "../types/auth.types";
import { AppError } from "../utils/appError";

const getRefreshCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/api/auth",
  maxAge: env.REFRESH_TOKEN_EXPIRES_IN_DAYS * 86_400_000,
});

const getRefreshToken = (req: Request): string | undefined =>
  req.cookies?.[env.REFRESH_COOKIE_NAME] ?? req.body?.refreshToken;

const sendAuthResponse = (
  res: Response,
  status: number,
  message: string,
  result: Awaited<ReturnType<typeof authService.login>>,
) => {
  res.cookie(
    env.REFRESH_COOKIE_NAME,
    result.refreshToken,
    getRefreshCookieOptions(),
  );
  res
    .status(status)
    .json({
      success: true,
      message,
      data: { user: result.user, accessToken: result.accessToken },
    });
};

export const registerUser = async (
  req: Request,
  res: Response,
): Promise<void> => {
  sendAuthResponse(
    res,
    201,
    "Registration successful",
    await authService.register(req.body, authService.getRequestMetadata(req)),
  );
};

export const loginUser = async (req: Request, res: Response): Promise<void> => {
  sendAuthResponse(
    res,
    200,
    "Login successful",
    await authService.login(req.body, authService.getRequestMetadata(req)),
  );
};

export const refreshToken = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const token = getRefreshToken(req);
  if (!token) throw new AppError(401, "Refresh token is required");
  sendAuthResponse(
    res,
    200,
    "Token refreshed successfully",
    await authService.rotateRefreshToken(
      token,
      authService.getRequestMetadata(req),
    ),
  );
};

export const logoutUser = async (
  req: Request,
  res: Response,
): Promise<void> => {
  await authService.logout(getRefreshToken(req));
  res.clearCookie(env.REFRESH_COOKIE_NAME, getRefreshCookieOptions());
  res.json({ success: true, message: "Logout successful" });
};

export const forgotPassword = async (
  req: Request,
  res: Response,
): Promise<void> => {
  await authService.forgotPassword(req.body.email);
  res.json({
    success: true,
    message: "If an account exists, a password reset email has been sent",
  });
};

export const resetPassword = async (
  req: Request,
  res: Response,
): Promise<void> => {
  await authService.resetPassword(req.body.token, req.body.password);
  res.clearCookie(env.REFRESH_COOKIE_NAME, getRefreshCookieOptions());
  res.json({
    success: true,
    message: "Password reset successful. Please log in again.",
  });
};

export const requestResetOtp = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const { identifier } = req.body;
  if (!identifier) {
    throw new AppError(400, "कृपया ईमेल, मोबाइल नंबर या RegId दर्ज करें");
  }
  const result = await authService.requestPasswordResetOtp(identifier);
  res.json({
    success: true,
    message: result.message,
    data: {
      targetMasked: result.targetMasked,
      devOtp: result.devOtp,
    },
  });
};

export const verifyResetOtp = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const { identifier, otp, newPassword } = req.body;
  if (!identifier || !otp || !newPassword) {
    throw new AppError(400, "Identifier, OTP और नया पासवर्ड आवश्यक है");
  }
  if (newPassword.length < 6) {
    throw new AppError(400, "नया पासवर्ड कम से कम 6 अक्षरों का होना चाहिए");
  }
  await authService.verifyOtpAndResetPassword(identifier, otp, newPassword);
  res.clearCookie(env.REFRESH_COOKIE_NAME, getRefreshCookieOptions());
  res.json({
    success: true,
    message: "पासवर्ड सफलतापूर्वक रीसेट हो गया है। कृपया नए पासवर्ड से लॉगिन करें।",
  });
};

export const verifyEmail = async (
  req: Request,
  res: Response,
): Promise<void> => {
  await authService.verifyEmail(req.body.token);
  res.json({ success: true, message: "Email verified successfully" });
};

export const resendVerification = async (
  req: Request,
  res: Response,
): Promise<void> => {
  await authService.resendVerification(req.body.email);
  res.json({
    success: true,
    message: "If verification is required, a new email has been sent",
  });
};

export const changePassword = async (
  req: Request,
  res: Response,
): Promise<void> => {
  await authService.changePassword(
    (req as AuthRequest).user._id.toString(),
    req.body.currentPassword,
    req.body.newPassword,
  );
  res.clearCookie(env.REFRESH_COOKIE_NAME, getRefreshCookieOptions());
  res.json({
    success: true,
    message: "Password changed successfully. Please log in again.",
  });
};
