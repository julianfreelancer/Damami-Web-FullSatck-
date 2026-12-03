import { route } from "@/server/http/route";
import { addFamilyMember } from "@/server/controllers/communityUser.controller";
import { authenticate } from "@/server/middleware/auth.middleware";
import { validate } from "@/server/middleware/validate.middleware";
import { familyMemberSchema } from "@/server/validators/communityUser.validator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(authenticate, validate({ body: familyMemberSchema }), addFamilyMember);
