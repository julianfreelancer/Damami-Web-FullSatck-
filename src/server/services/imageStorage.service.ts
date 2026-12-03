import { Readable } from "node:stream";
import cloudinary, { isCloudinaryConfigured } from "../config/cloudinary";
import type { UploadedFile } from "../http/types";
import { AppError } from "../utils/appError";

export interface StoredImage {
  url: string;
  publicId: string;
  storage: "cloudinary" | "data-uri";
}

/**
 * Stores an uploaded image. Uses Cloudinary when configured, otherwise falls back to an
 * inline base64 data URI (no files are ever written to disk, which also keeps this
 * working on read-only / serverless hosts).
 */
export const storeImage = async (file: UploadedFile, folder: string): Promise<StoredImage> => {
  if (isCloudinaryConfigured()) {
    try {
      const result = await new Promise<{ secure_url: string; public_id: string }>(
        (resolve, reject) => {
          const uploadStream = cloudinary.uploader.upload_stream(
            {
              folder,
              resource_type: "image",
              transformation: [{ quality: "auto", fetch_format: "auto" }],
            },
            (error, uploaded) => {
              if (error || !uploaded) {
                return reject(error || new Error("Cloudinary upload failed"));
              }
              resolve({ secure_url: uploaded.secure_url, public_id: uploaded.public_id });
            },
          );

          const stream = new Readable();
          stream.push(file.buffer);
          stream.push(null);
          stream.pipe(uploadStream);
        },
      );
      return { url: result.secure_url, publicId: result.public_id, storage: "cloudinary" };
    } catch (uploadErr) {
      console.error("Cloudinary upload error:", uploadErr);
      const reason = uploadErr instanceof Error ? uploadErr.message : "Unknown error";
      throw new AppError(500, "क्लाउड स्टोरेज पर अपलोड करने में विफल: " + reason);
    }
  }

  return {
    url: `data:${file.mimetype};base64,${file.buffer.toString("base64")}`,
    publicId: `mem_${Date.now()}`,
    storage: "data-uri",
  };
};
