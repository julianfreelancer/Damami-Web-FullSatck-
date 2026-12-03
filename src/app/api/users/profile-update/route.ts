import { route } from "@/server/http/route";
import { updateProfile } from "@/server/controllers/user.controller";
import { authenticate } from "@/server/middleware/auth.middleware";
import { validate } from "@/server/middleware/validate.middleware";
import { updateProfileSchema } from "@/server/validators/user.validator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const PUT = route(authenticate, validate({ body: updateProfileSchema }), updateProfile);
