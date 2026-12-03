import { route } from "@/server/http/route";
import { submitPayment } from "@/server/controllers/payment.controller";
import { authenticateOptional } from "@/server/middleware/auth.middleware";
import { validate } from "@/server/middleware/validate.middleware";
import { submitPaymentSchema } from "@/server/validators/payment.validator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(authenticateOptional, validate({ body: submitPaymentSchema }), submitPayment);
