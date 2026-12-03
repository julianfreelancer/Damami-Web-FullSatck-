import type { NextRequest } from "next/server";
import { AppError } from "../utils/appError";
import type { Request, UploadedFile } from "./types";

const MAX_JSON_BYTES = 5 * 1024 * 1024; // same limit the Express app used (signature images)
const MAX_MULTIPART_BYTES = 6 * 1024 * 1024;

const parseQuery = (url: URL): Record<string, string | string[]> => {
  const query: Record<string, string | string[]> = {};
  url.searchParams.forEach((value, key) => {
    const existing = query[key];
    if (existing === undefined) query[key] = value;
    else if (Array.isArray(existing)) existing.push(value);
    else query[key] = [existing, value];
  });
  return query;
};

const readBody = async (
  request: NextRequest,
): Promise<{
  body: unknown;
  files: Record<string, UploadedFile[]>;
}> => {
  const files: Record<string, UploadedFile[]> = {};
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD") return { body: {}, files };

  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const text = await request.text();
    if (text.length > MAX_JSON_BYTES)
      throw new AppError(413, "Request body is too large");
    if (!text.trim()) return { body: {}, files };
    try {
      return { body: JSON.parse(text), files };
    } catch {
      throw new AppError(400, "Invalid JSON body");
    }
  }

  if (contentType.includes("application/x-www-form-urlencoded")) {
    const text = await request.text();
    if (text.length > MAX_JSON_BYTES)
      throw new AppError(413, "Request body is too large");
    return { body: Object.fromEntries(new URLSearchParams(text)), files };
  }

  if (contentType.includes("multipart/form-data")) {
    const declared = Number(request.headers.get("content-length") ?? 0);
    if (declared > MAX_MULTIPART_BYTES)
      throw new AppError(413, "Request body is too large");

    const form = await request.formData();
    const fields: Record<string, string> = {};
    for (const [key, value] of form.entries()) {
      if (typeof value === "string") {
        fields[key] = value;
      } else {
        const buffer = Buffer.from(await value.arrayBuffer());
        (files[key] ??= []).push({
          fieldname: key,
          originalname: value.name,
          mimetype: value.type,
          size: buffer.length,
          buffer,
        });
      }
    }
    return { body: fields, files };
  }

  return { body: {}, files };
};

export const buildRequest = async (
  request: NextRequest,
  params: Record<string, string>,
): Promise<Request> => {
  const url = new URL(request.url);

  const headers: Record<string, string> = {};
  request.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });

  const cookies: Record<string, string> = {};
  for (const cookie of request.cookies.getAll()) cookies[cookie.name] = cookie.value;

  const forwarded = headers["x-forwarded-for"]?.split(",")[0]?.trim();
  const ip =
    forwarded || headers["x-real-ip"] || headers["x-vercel-forwarded-for"] || "";

  const { body, files } = await readBody(request);

  return {
    method: request.method.toUpperCase(),
    originalUrl: url.pathname + url.search,
    url: url.pathname + url.search,
    path: url.pathname,
    headers,
    body,
    query: parseQuery(url),
    params,
    cookies,
    ip,
    files,
    file: Object.values(files)[0]?.[0],
    get: (name: string) => headers[name.toLowerCase()],
  };
};
