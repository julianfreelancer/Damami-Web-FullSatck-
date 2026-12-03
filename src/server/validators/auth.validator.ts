import { z } from "zod";

const email = z.email().max(254).transform((value) => value.toLowerCase());
const password = z.string().min(8).max(128);
const token = z.string().min(20).max(2_000);

export const registerSchema = z.strictObject({
  name: z.string().trim().min(2).max(100),
  email,
  password,
  profilePic: z.url().max(2_000).optional(),
});
export const loginSchema = z
  .strictObject({
    email: z.string().trim().min(1).max(254).optional(),
    identifier: z.string().trim().min(1).max(254).optional(),
    password: z.string().min(1).max(128),
  })
  .refine((data) => !!(data.email || data.identifier), {
    message: "ईमेल, मोबाइल नंबर या RegId आवश्यक है",
    path: ["identifier"],
  });

export const forgotPasswordOtpSchema = z.object({
  identifier: z.string().trim().min(1).max(254),
});

export const resetPasswordOtpSchema = z.object({
  identifier: z.string().trim().min(1).max(254),
  otp: z.string().trim().min(4).max(10),
  newPassword: z.string().min(6).max(128),
});

export const refreshSchema = z
  .strictObject({ refreshToken: token.optional() })
  .optional()
  .default({});
export const forgotPasswordSchema = z.object({
  email: z.string().trim().min(1).max(254).optional(),
  identifier: z.string().trim().min(1).max(254).optional(),
});
export const resetPasswordSchema = z.strictObject({ token, password });
export const verifyEmailSchema = z.strictObject({ token });
export const resendVerificationSchema = z.strictObject({ email });
export const changePasswordSchema = z.strictObject({
  currentPassword: z.string().min(1).max(128),
  newPassword: password,
}).refine((value) => value.currentPassword !== value.newPassword, {
  message: "New password must be different from the current password",
  path: ["newPassword"],
});