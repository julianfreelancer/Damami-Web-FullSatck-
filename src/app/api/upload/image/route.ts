import { route } from "@/server/http/route";
import { uploadImage } from "@/server/controllers/upload.controller";
import { uploadSingleImage } from "@/server/middleware/upload.middleware";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const POST = route(uploadSingleImage.single("image"), uploadImage);
