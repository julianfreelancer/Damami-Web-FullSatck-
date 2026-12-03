import { route } from "@/server/http/route";
import { getAdminCertificates } from "@/server/controllers/admin.controller";
import { authenticate, authorize } from "@/server/middleware/auth.middleware";
import { requirePermission } from "@/server/middleware/permission.middleware";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(authenticate, authorize("ADMIN"), requirePermission("certificates"), getAdminCertificates);
