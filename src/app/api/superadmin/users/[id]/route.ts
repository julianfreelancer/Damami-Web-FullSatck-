import { route } from "@/server/http/route";
import { deleteSuperAdminUser } from "@/server/controllers/superAdmin.controller";
import { authenticate, authorize } from "@/server/middleware/auth.middleware";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const DELETE = route(authenticate, authorize("SUPERADMIN"), deleteSuperAdminUser);
