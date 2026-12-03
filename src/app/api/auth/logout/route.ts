import { route } from "@/server/http/route";
import { logoutUser } from "@/server/controllers/auth.controller";
import { validate } from "@/server/middleware/validate.middleware";
import { refreshSchema } from "@/server/validators/auth.validator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(validate({ body: refreshSchema }), logoutUser);
