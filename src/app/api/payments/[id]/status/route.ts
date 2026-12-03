import { route } from "@/server/http/route";
import { updatePaymentStatus } from "@/server/controllers/payment.controller";
import { authenticate, authorize } from "@/server/middleware/auth.middleware";
import { validate } from "@/server/middleware/validate.middleware";
import { updatePaymentStatusSchema } from "@/server/validators/payment.validator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const PATCH = route(authenticate, authorize("SUPERADMIN"), validate({ body: updatePaymentStatusSchema }), updatePaymentStatus);
