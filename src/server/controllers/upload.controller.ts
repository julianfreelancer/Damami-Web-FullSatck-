import type { Request, Response } from "../http/types";
import { storeImage } from "../services/imageStorage.service";
import { AppError } from "../utils/appError";

export const uploadImage = async (req: Request, res: Response): Promise<void> => {
  const file = req.file;
  if (!file) {
    throw new AppError(400, "कृपया अपलोड करने के लिए एक इमेज चुनें (Please upload an image file)");
  }

  const folder = req.body?.folder || "damamai/uploads";
  const stored = await storeImage(file, folder);

  res.status(200).json({
    status: "success",
    message:
      stored.storage === "cloudinary"
        ? "इमेज सफलतापूर्वक क्लाउड पर अपलोड हो गई (Image uploaded to Cloudinary)"
        : "इमेज अपलोड सफल (Data URI Fallback)",
    data: {
      url: stored.url,
      publicId: stored.publicId,
    },
  });
};
