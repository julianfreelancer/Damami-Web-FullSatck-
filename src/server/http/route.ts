import type { NextRequest } from "next/server";
import { connectDB } from "../config/db";
import { errorHandler } from "../middleware/error.middleware";
import { buildRequest } from "./request";
import { ResponseBuilder } from "./response";
import type { Request, RequestHandler } from "./types";

type RouteContext = {
  params?: Promise<Record<string, string | string[] | undefined>>;
};

const flattenParams = (
  raw: Record<string, string | string[] | undefined> = {},
): Record<string, string> => {
  const params: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (value !== undefined) params[key] = Array.isArray(value) ? value.join("/") : value;
  }
  return params;
};

/**
 * Turns an Express-style handler chain (middleware..., controller) into a Next.js
 * App Router route handler.
 *
 *   export const GET = route(authenticate, authorize("ADMIN"), getAdminUsers);
 *
 * Chain semantics match Express: a handler either responds (`res.json`) which ends the
 * chain, calls `next()` to continue, or calls `next(error)` / throws to fail.
 */
export const route =
  (...handlers: RequestHandler[]) =>
  async (request: NextRequest, context: RouteContext = {}) => {
    const res = new ResponseBuilder();
    let req: Request | undefined;

    try {
      await connectDB();
      req = await buildRequest(request, flattenParams(await context.params));

      for (const handler of handlers) {
        let nextCalled = false;
        let nextError: unknown;
        await handler(req, res, (error?: unknown) => {
          nextCalled = true;
          if (error) nextError = error;
        });
        if (nextError) throw nextError;
        if (res.finished || !nextCalled) break;
      }

      if (!res.finished) {
        // A controller finished without sending anything.
        res.status(204);
      }
    } catch (error) {
      errorHandler(error, req ?? ({} as Request), res, () => undefined);
    }

    return res.toNextResponse();
  };
