import { route } from "@/server/http/route";
import { changePassword } from "@/server/controllers/auth.controller";
import { authenticate } from "@/server/middleware/auth.middleware";
import { validate } from "@/server/middleware/validate.middleware";
import { changePasswordSchema } from "@/server/validators/auth.validator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(authenticate, validate({ body: changePasswordSchema }), changePassword);
