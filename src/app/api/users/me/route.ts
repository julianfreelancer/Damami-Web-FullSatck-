import { route } from "@/server/http/route";
import { getMe } from "@/server/controllers/user.controller";
import { authenticate } from "@/server/middleware/auth.middleware";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = route(authenticate, getMe);
