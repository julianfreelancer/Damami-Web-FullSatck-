import { route } from "@/server/http/route";
import { submitApplication } from "@/server/controllers/communityUser.controller";
import { validate } from "@/server/middleware/validate.middleware";
import { submitApplicationSchema } from "@/server/validators/communityUser.validator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(validate({ body: submitApplicationSchema }), submitApplication);
