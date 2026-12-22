import { z } from "zod";

export const familyMemberSchema = z.object({
  id: z.string().optional(),
  nameAddressGotra: z
    .string()
    .trim()
    .min(2, "नाम एवं गोत्र कम से कम 2 अक्षरों का होना चाहिए (Name is required)")
    .max(100),
  age: z.union([
    z
      .number()
      .int("उम्र एक पूर्णांक संख्या होनी चाहिए")
      .min(1, "उम्र कम से कम 1 वर्ष होनी चाहिए")
      .max(120, "उम्र 120 वर्ष से अधिक नहीं हो सकती")
      .transform(String),
    z
      .string()
      .trim()
      .regex(/^\d+$/, "उम्र केवल एक मान्य संख्या होनी चाहिए (Age must be a valid number)")
      .refine(
        (val) => {
          const n = Number(val);
          return n >= 1 && n <= 120;
        },
        { message: "उम्र 1 से 120 वर्ष के बीच होनी चाहिए (Age must be between 1 and 120)" },
      ),
  ]),
  gender: z
    .string()
    .trim()
    .min(1, "लिंग का चयन आवश्यक है (Gender is required)"),
  education: z.string().trim().optional().default(""),
  occupation: z.string().trim().optional().default(""),
  income: z.string().trim().optional().default(""),
  maritalStatus: z.string().trim().optional().default(""),
  relationToHead: z.string().trim().max(100).optional().default(""),
  mobile: z
    .string()
    .trim()
    .refine((val) => !val || /^[6-9]\d{9}$/.test(val), {
      message: "कृपया 10 अंकों का मान्य भारतीय मोबाइल नंबर दर्ज करें (Valid 10-digit mobile number required)",
    })
    .optional()
    .default(""),
  details: z.string().trim().max(500).optional().default(""),
  photo: z.string().nullable().optional().default(null),
});

export const submitApplicationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "आवेदक का नाम कम से कम 2 अक्षरों का होना चाहिए")
    .max(100),
  fatherName: z.string().trim().max(100).optional().default(""),
  father: z.string().trim().max(100).optional(),
  caste: z.string().trim().max(50).optional().default("दमामी"),
  gotra: z.string().trim().max(50).optional().default(""),
  village: z.string().trim().max(100).optional().default(""),
  tehsil: z.string().trim().max(100).optional().default(""),
  district: z.string().trim().max(100).optional().default(""),
  familyId: z.string().trim().max(50).optional().default(""),
  feeAmount: z.coerce.number().optional().default(500),
  mobile: z
    .string()
    .trim()
    .refine((val) => !val || /^[6-9]\d{9}$/.test(val), {
      message: "कृपया 10 अंकों का मान्य मोबाइल नंबर दर्ज करें",
    })
    .optional()
    .default(""),
  email: z
    .string()
    .trim()
    .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
      message: "मान्य ईमेल पता दर्ज करें",
    })
    .optional(),
  place: z.string().trim().optional().default("इंदौर"),
  date: z.string().trim().optional().default(""),
  fee: z.string().optional(),
  signature: z.string().nullable().optional().default(null),
  familyMembers: z
    .array(familyMemberSchema)
    .min(1, "कम से कम 1 परिवार सदस्य का विवरण आवश्यक है (At least 1 family member required)")
    .max(9, "अधिकतम 9 सदस्य जोड़े जा सकते हैं (Maximum 9 members allowed)"),
});

export const updateCommunityUserSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  fatherName: z.string().trim().optional(),
  caste: z.string().trim().optional(),
  gotra: z.string().trim().optional(),
  village: z.string().trim().optional(),
  tehsil: z.string().trim().optional(),
  district: z.string().trim().optional(),
  familyId: z.string().trim().optional(),
  mobile: z
    .string()
    .trim()
    .refine((val) => !val || /^[6-9]\d{9}$/.test(val), {
      message: "कृपया 10 अंकों का मान्य मोबाइल नंबर दर्ज करें",
    })
    .optional(),
  email: z
    .string()
    .trim()
    .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
      message: "मान्य ईमेल पता दर्ज करें",
    })
    .optional(),
  place: z.string().trim().optional(),
  date: z.string().trim().optional(),
  signature: z.string().nullable().optional(),
  paymentStatus: z.enum(["paid", "unpaid", "pending"]).optional(),
  status: z.enum(["active", "pending", "inactive"]).optional(),
  familyMembers: z.array(familyMemberSchema).optional(),
});

export const createSuperAdminUserSchema = z.object({
  name: z.string().trim().min(2, "नाम कम से कम 2 अक्षरों का होना चाहिए").max(100),
  fatherName: z.string().trim().max(100).optional(),
  gotra: z.string().trim().max(50).optional(),
  district: z.string().trim().max(100).optional(),
  mobile: z
    .string()
    .trim()
    .refine((val) => !val || /^[6-9]\d{9}$/.test(val), {
      message: "कृपया 10 अंकों का मान्य मोबाइल नंबर दर्ज करें",
    })
    .optional(),
  email: z
    .string()
    .trim()
    .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
      message: "मान्य ईमेल पता दर्ज करें",
    })
    .optional(),
  paymentStatus: z.enum(["paid", "unpaid", "pending"]).optional().default("unpaid"),
  role: z
    .enum([
      "USER",
      "ADMIN",
      "TEHSIL_ADMIN",
      "DISTRICT_ADMIN",
      "SUPERADMIN",
      "user",
      "admin",
      "tehsil_admin",
      "district_admin",
      "superadmin",
    ])
    .optional()
    .default("USER"),
  familyMembers: z.array(familyMemberSchema).optional().default([]),
});

export const locationFilterQuerySchema = z.object({
  search: z.string().optional(),
  status: z.string().optional(),
  paymentStatus: z.string().optional(),
  district: z.string().optional(),
  tehsil: z.string().optional(),
  village: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().optional().default(20),
});
