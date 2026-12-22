import { z } from 'zod';
import { memberZodSchema } from './form.schema';

/**
 * Zod schema for updating user details from Admin / Super Admin (UserDetailsPage)
 */
export const updateUserZodSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'सदस्य का नाम कम से कम 2 अक्षरों का होना चाहिए (Name must be at least 2 characters)')
    .max(100, 'नाम 100 अक्षरों से अधिक नहीं हो सकता'),

  fatherName: z.string().trim().max(100, 'पिता का नाम 100 अक्षरों से अधिक नहीं हो सकता').optional(),
  caste: z.string().trim().max(50).optional(),
  gotra: z.string().trim().max(50).optional(),
  village: z.string().trim().max(100).optional(),
  tehsil: z.string().trim().max(100).optional(),
  district: z.string().trim().max(100).optional(),
  familyId: z.string().trim().max(50).optional(),

  mobile: z
    .string()
    .trim()
    .refine(
      (val) => !val || /^[6-9]\d{9}$/.test(val),
      {
        message: 'कृपया 10 अंकों का मान्य भारतीय मोबाइल नंबर दर्ज करें (Valid 10-digit mobile number starting with 6-9 required)',
      },
    )
    .optional(),

  email: z
    .string()
    .trim()
    .refine(
      (val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      {
        message: 'कृपया मान्य ईमेल पता दर्ज करें (Please enter a valid email address)',
      },
    )
    .optional(),

  place: z.string().trim().optional(),
  date: z.string().trim().optional(),
  signature: z.string().nullable().optional(),
  paymentStatus: z.enum(['paid', 'unpaid', 'pending']).optional(),
  status: z.enum(['active', 'pending', 'inactive']).optional(),
  familyMembers: z.array(memberZodSchema).optional(),
});

/**
 * Zod schema for Super Admin Add/Edit User modal (UserFormModal)
 */
export const superAdminCreateUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'नाम कम से कम 2 अक्षरों का होना चाहिए (Name is required, min 2 chars)')
    .max(100),

  fatherName: z.string().trim().max(100).optional(),
  gotra: z.string().trim().max(50).optional(),
  district: z.string().trim().max(100).optional(),

  mobile: z
    .string()
    .trim()
    .refine(
      (val) => !val || /^[6-9]\d{9}$/.test(val),
      {
        message: 'कृपया 10 अंकों का मान्य मोबाइल नंबर दर्ज करें (Valid 10-digit mobile number required)',
      },
    )
    .optional(),

  email: z
    .string()
    .trim()
    .refine(
      (val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      {
        message: 'कृपया मान्य ईमेल पता दर्ज करें (Valid email address required)',
      },
    )
    .optional(),

  paymentStatus: z.enum(['paid', 'unpaid', 'pending']),
  familyMembers: z.array(memberZodSchema).optional().default([]),
});

/**
 * Zod schema for Payment UTR validation (PaymentPage)
 */
export const paymentUtrSchema = z
  .string()
  .trim()
  .min(6, 'UTR / लेन-देन संदर्भ संख्या कम से कम 6 अक्षरों की होनी चाहिए (UTR must be at least 6 characters)')
  .max(35, 'UTR नंबर 35 अक्षरों से अधिक नहीं हो सकता')
  .regex(/^[a-zA-Z0-9_-]+$/, 'UTR नंबर केवल अक्षर एवं संख्या (Alphanumeric) हो सकता है');
