import { route } from "@/server/http/route";
import { verifyMemberApplication } from "@/server/controllers/verification.controller";
import { authenticate, authorize } from "@/server/middleware/auth.middleware";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const PATCH = route(
  authenticate,
  authorize("TEHSIL_ADMIN", "DISTRICT_ADMIN", "SUPERADMIN"),
  verifyMemberApplication,
);
