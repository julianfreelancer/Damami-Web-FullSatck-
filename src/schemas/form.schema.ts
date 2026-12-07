import { z } from 'zod';

export const memberZodSchema = z.object({
  nameAddressGotra: z
    .string()
    .trim()
    .min(2, 'नाम एवं गोत्र कम से कम 2 अक्षरों का होना चाहिए (Name is required)')
    .max(100, 'नाम 100 अक्षरों से अधिक नहीं हो सकता'),

  age: z
    .string()
    .trim()
    .min(1, 'उम्र दर्ज करना आवश्यक है (Age is required)')
    .regex(/^\d+$/, 'उम्र केवल एक मान्य संख्या होनी चाहिए (Age must be a valid number)')
    .refine(
      (val) => {
        const n = parseInt(val, 10);
        return !isNaN(n) && n >= 1 && n <= 120;
      },
      { message: 'उम्र 1 से 120 वर्ष के बीच होनी चाहिए (Age must be between 1 and 120)' },
    ),

  gender: z
    .string()
    .trim()
    .min(1, 'कृपया लिंग का चयन करें (Please select gender)'),

  mobile: z
    .string()
    .trim()
    .refine((val) => !val || /^[6-9]\d{9}$/.test(val), {
      message: 'कृपया 10 अंकों का मान्य भारतीय मोबाइल नंबर दर्ज करें (Valid 10-digit mobile number required)',
    })
    .optional()
    .default(''),

  education: z.string().trim().max(100).optional().default(''),
  occupation: z.string().trim().max(100).optional().default(''),
  income: z.string().trim().max(100).optional().default(''),
  maritalStatus: z.string().trim().max(50).optional().default(''),
  relationToHead: z.string().trim().max(100).optional().default(''),
  details: z.string().trim().max(500).optional().default(''),
  photo: z.string().nullable().optional().default(null),
});

export const applicationZodSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'आवेदक का नाम कम से कम 2 अक्षरों का होना चाहिए'),
  father: z.string().trim().max(100).optional().default(''),
  caste: z.string().trim().max(50).optional().default('दमामी'),
  gotra: z.string().trim().max(50).optional().default(''),
  mobile: z
    .string()
    .trim()
    .regex(
      /^[6-9]\d{9}$/,
      'कृपया आवेदक का 10 अंकों का मान्य भारतीय मोबाइल नंबर दर्ज करें (Valid 10-digit mobile number required)',
    ),
  village: z.string().trim().min(1, 'गाँव का चयन या नाम आवश्यक है'),
  tehsil: z.string().trim().min(1, 'तहसील का चयन आवश्यक है'),
  district: z.string().trim().min(1, 'जिले का चयन आवश्यक है'),
  familyId: z.string().trim().max(50).optional().default(''),
  fee: z.string().optional().default('500'),
  place: z.string().trim().optional().default('इंदौर'),
  date: z.string().trim().optional(),
  signature: z.string().nullable().optional().default(null),
  familyMembers: z
    .array(memberZodSchema)
    .min(1, 'कम से कम 1 परिवार सदस्य जोड़ना आवश्यक है (At least 1 family member required)')
    .max(9, 'अधिकतम 9 सदस्य जोड़े जा सकते हैं (Maximum 9 members allowed)'),
});
