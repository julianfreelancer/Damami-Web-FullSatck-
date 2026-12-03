import { route } from "@/server/http/route";
import { lookupMemberForCertificate } from "@/server/controllers/communityUser.controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(lookupMemberForCertificate);
