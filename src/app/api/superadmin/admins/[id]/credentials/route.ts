import { route } from "@/server/http/route";
import { setAdminCredentials } from "@/server/controllers/superAdmin.controller";
import { authenticate, authorize } from "@/server/middleware/auth.middleware";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const PUT = route(authenticate, authorize("SUPERADMIN"), setAdminCredentials);
export const PATCH = route(authenticate, authorize("SUPERADMIN"), setAdminCredentials);
