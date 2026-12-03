import { route } from "@/server/http/route";
import { checkCertificateEligibility } from "@/server/controllers/certificate.controller";
import { authenticateOptional } from "@/server/middleware/auth.middleware";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(authenticateOptional, checkCertificateEligibility);
