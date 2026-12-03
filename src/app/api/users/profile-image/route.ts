import { route } from "@/server/http/route";
import { updateProfileImage } from "@/server/controllers/user.controller";
import { authenticate } from "@/server/middleware/auth.middleware";
import { uploadProfileImage, validateUploadedProfileImage } from "@/server/middleware/upload.middleware";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const PUT = route(authenticate, uploadProfileImage, validateUploadedProfileImage, updateProfileImage);
