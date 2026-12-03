import { route } from "@/server/http/route";
import { getAllPayments } from "@/server/controllers/payment.controller";
import { authenticate, authorize } from "@/server/middleware/auth.middleware";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(authenticate, authorize("SUPERADMIN"), getAllPayments);
