import type { NextFunction, Request, Response } from "../http/types";
import { AppError } from "../utils/appError";

/**
 * Replaces multer. The route adapter already parses multipart bodies into memory
 * (`req.files`), so these middlewares only select the expected field and enforce the
 * same size / mime-type limits multer used to enforce.
 */
const singleImage =
  (fieldName: string, maxBytes: number, tooLargeMessage: string) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const file = req.files?.[fieldName]?.[0];
    req.file = file;

    if (file) {
      if (file.size > maxBytes) return next(new AppError(400, tooLargeMessage));
      if (!file.mimetype.startsWith("image/")) {
        return next(
          new AppError(400, "केवल इमेज फाइल (JPEG, PNG, WEBP) मान्य हैं (Only image files allowed)"),
        );
      }
    }
    next();
  };

export const uploadSingleImage = {
  single: (fieldName: string) =>
    singleImage(fieldName, 5 * 1024 * 1024, "Profile image is too large"),
};

export const uploadProfileImage = uploadSingleImage.single("profileImage");

export const validateUploadedProfileImage = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  if (!req.file) {
    return next(new AppError(400, "कृपया एक इमेज फाइल चुनें"));
  }
  next();
};
