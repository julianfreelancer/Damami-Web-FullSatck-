import { route } from "@/server/http/route";
import { resetPassword } from "@/server/controllers/auth.controller";
import { sensitiveAuthLimiter } from "@/server/middleware/rateLimit.middleware";
import { validate } from "@/server/middleware/validate.middleware";
import { resetPasswordSchema } from "@/server/validators/auth.validator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(sensitiveAuthLimiter, validate({ body: resetPasswordSchema }), resetPassword);
