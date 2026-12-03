import { route } from "@/server/http/route";
import { refreshToken } from "@/server/controllers/auth.controller";
import { authLimiter } from "@/server/middleware/rateLimit.middleware";
import { validate } from "@/server/middleware/validate.middleware";
import { refreshSchema } from "@/server/validators/auth.validator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(authLimiter, validate({ body: refreshSchema }), refreshToken);
