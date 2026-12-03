import { route } from "@/server/http/route";
import { getVillages } from "@/server/controllers/location.controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(getVillages);
