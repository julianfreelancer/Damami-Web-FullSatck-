import { route } from "@/server/http/route";
import { getUserById, updateUserDetails } from "@/server/controllers/communityUser.controller";
import { authenticate } from "@/server/middleware/auth.middleware";
import { validate } from "@/server/middleware/validate.middleware";
import { updateCommunityUserSchema } from "@/server/validators/communityUser.validator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(authenticate, getUserById);
export const PUT = route(authenticate, validate({ body: updateCommunityUserSchema }), updateUserDetails);
