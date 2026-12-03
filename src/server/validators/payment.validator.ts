import { z } from "zod";

export const submitPaymentSchema = z.object({
  userId: z.string().trim().optional(),
  regId: z.string().trim().optional(),
  transactionRef: z
    .string()
    .trim()
    .min(3, "लेन-देन संदर्भ कम से कम 3 अक्षरों का होना चाहिए")
    .max(50)
    .optional(),
  amount: z.coerce.number().positive("भुगतान राशि मान्य होनी चाहिए").optional().default(500),
  method: z.string().trim().max(50).optional().default("UPI / QR"),
  paymentDate: z.string().optional(),
});

export const updatePaymentStatusSchema = z.object({
  status: z.enum(["PENDING", "VERIFIED", "REJECTED"], {
    error: "स्थिति केवल PENDING, VERIFIED, या REJECTED हो सकती है",
  }),
  remarks: z.string().trim().max(500).optional(),
});
