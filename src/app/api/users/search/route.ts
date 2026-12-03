import { route } from "@/server/http/route";
import { searchUsers } from "@/server/controllers/user.controller";
import { authenticate } from "@/server/middleware/auth.middleware";
import { validate } from "@/server/middleware/validate.middleware";
import { searchUsersSchema } from "@/server/validators/user.validator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(authenticate, validate({ query: searchUsersSchema }), searchUsers);
