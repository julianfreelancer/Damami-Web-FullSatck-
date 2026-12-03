import { route } from "@/server/http/route";
import { changeUserRole } from "@/server/controllers/superAdmin.controller";
import { authenticate, authorize } from "@/server/middleware/auth.middleware";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const PATCH = route(authenticate, authorize("SUPERADMIN"), changeUserRole);
