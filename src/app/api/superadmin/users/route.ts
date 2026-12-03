import { route } from "@/server/http/route";
import { getAdminUsers } from "@/server/controllers/admin.controller";
import { createSuperAdminUser } from "@/server/controllers/superAdmin.controller";
import { authenticate, authorize } from "@/server/middleware/auth.middleware";
import { validate } from "@/server/middleware/validate.middleware";
import { createSuperAdminUserSchema } from "@/server/validators/communityUser.validator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(authenticate, authorize("SUPERADMIN"), getAdminUsers);
export const POST = route(authenticate, authorize("SUPERADMIN"), validate({ body: createSuperAdminUserSchema }), createSuperAdminUser);
