import { z } from "zod";

// 1. Family Member Schema with strict sanitization and validation
export const familyMemberSchema = z.object({
  id: z.string().optional(),
  nameAddressGotra: z
    .string()
    .trim()
    .min(2, "नाम कम से कम 2 अक्षरों का होना चाहिए (Name must be at least 2 characters)")
    .max(100, "नाम 100 अक्षरों से अधिक नहीं हो सकता"),
  age: z.union([
    z
      .number()
      .int("उम्र एक पूर्णांक संख्या होनी चाहिए (Age must be an integer)")
      .min(1, "उम्र कम से कम 1 वर्ष होनी चाहिए (Age must be at least 1)")
      .max(120, "उम्र 120 वर्ष से अधिक नहीं हो सकती (Age must be 120 or less)")
      .transform(String),
    z
      .string()
      .trim()
      .min(1, "उम्र दर्ज करना आवश्यक है (Age is required)")
      .regex(/^\d+$/, "उम्र केवल एक मान्य संख्या होनी चाहिए (Age must be a valid number)")
      .refine(
        (val) => {
          const n = Number(val);
          return !isNaN(n) && n >= 1 && n <= 120;
        },
        { message: "उम्र 1 से 120 वर्ष के बीच होनी चाहिए (Age must be between 1 and 120)" },
      ),
  ]),
  gender: z
    .string()
    .trim()
    .min(1, "लिंग का चयन करें (Gender is required)"),
  mobile: z
    .string()
    .trim()
    .refine((val) => !val || /^[6-9]\d{9}$/.test(val), {
      message: "कृपया 10 अंकों का मान्य भारतीय मोबाइल नंबर दर्ज करें (Valid 10-digit mobile number required)",
    })
    .optional()
    .default(""),
  education: z.string().trim().max(100).optional().default(""),
  occupation: z.string().trim().max(100).optional().default(""),
  income: z.string().trim().max(100).optional().default(""),
  maritalStatus: z.string().trim().max(50).optional().default(""),
  relationToHead: z.string().trim().max(100).optional().default(""),
  details: z.string().trim().max(500).optional().default(""),
  photo: z.string().nullable().optional().default(null),
});

// 2. Application Submission Schema (FormPage)
export const applicationSubmitSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "आवेदक का नाम कम से कम 2 अक्षरों का होना चाहिए (Applicant name required)")
    .max(100),
  fatherName: z.string().trim().max(100).optional().default(""),
  father: z.string().trim().max(100).optional(),
  caste: z.string().trim().max(50).optional().default("दमामी"),
  gotra: z.string().trim().max(50).optional().default(""),
  village: z.string().trim().max(100).optional().default(""),
  tehsil: z.string().trim().max(100).optional().default(""),
  district: z.string().trim().max(100).optional().default(""),
  familyId: z.string().trim().max(50).optional().default(""),
  email: z
    .string()
    .trim()
    .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
      message: "मान्य ईमेल पता दर्ज करें (Valid email format required)",
    })
    .optional()
    .default(""),
  mobile: z
    .string()
    .trim()
    .refine((val) => !val || /^[6-9]\d{9}$/.test(val), {
      message: "मान्य 10 अंकों का मोबाइल नंबर दर्ज करें",
    })
    .optional()
    .default(""),
  fee: z.coerce.number().optional().default(500),
  place: z.string().trim().max(100).optional().default("इंदौर"),
  date: z.string().trim().optional(),
  signature: z.string().nullable().optional().default(null),
  familyMembers: z
    .array(familyMemberSchema)
    .min(1, "कम से कम 1 परिवार सदस्य का विवरण आवश्यक है (At least 1 family member required)")
    .max(9, "अधिकतम 9 सदस्य जोड़े जा सकते हैं (Maximum 9 members allowed)"),
});

// 3. User Update Schema (Admin / Super Admin edit)
export const userUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  fatherName: z.string().trim().max(100).optional(),
  caste: z.string().trim().max(50).optional(),
  gotra: z.string().trim().max(50).optional(),
  village: z.string().trim().max(100).optional(),
  tehsil: z.string().trim().max(100).optional(),
  district: z.string().trim().max(100).optional(),
  familyId: z.string().trim().max(50).optional(),
  mobile: z
    .string()
    .trim()
    .refine((val) => !val || /^[6-9]\d{9}$/.test(val), {
      message: "मान्य 10 अंकों का मोबाइल नंबर दर्ज करें",
    })
    .optional(),
  paymentStatus: z.enum(["paid", "unpaid", "pending"]).optional(),
  status: z.enum(["active", "inactive"]).optional(),
});

export type FamilyMemberInput = z.infer<typeof familyMemberSchema>;
export type ApplicationSubmitInput = z.infer<typeof applicationSubmitSchema>;
export type UserUpdateInput = z.infer<typeof userUpdateSchema>;
