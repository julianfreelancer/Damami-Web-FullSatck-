import { route } from "@/server/http/route";
import { getTehsils } from "@/server/controllers/location.controller";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(getTehsils);
