import { route } from "@/server/http/route";
import { getDistricts } from "@/server/controllers/location.controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(getDistricts);
