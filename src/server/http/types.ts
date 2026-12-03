/**
 * Minimal Express-compatible request / response types.
 *
 * The original controllers & middleware were written against Express' `req`/`res`.
 * Instead of rewriting every one of them, Next.js route handlers run them through a
 * tiny adapter (see ./route.ts) that exposes exactly the Express surface they use.
 */

export interface UploadedFile {
  fieldname: string;
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface CookieOptions {
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: boolean | "lax" | "strict" | "none";
  path?: string;
  domain?: string;
  /** milliseconds (same unit as Express) */
  maxAge?: number;
  expires?: Date;
}

export interface Request {
  method: string;
  originalUrl: string;
  url: string;
  path: string;
  headers: Record<string, string>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  query: Record<string, any>;
  params: Record<string, string>;
  cookies: Record<string, string>;
  ip: string;
  file?: UploadedFile;
  files?: Record<string, UploadedFile[]>;
  get(name: string): string | undefined;
}

export interface Response {
  readonly finished: boolean;
  status(code: number): Response;
  json(body: unknown): Response;
  send(body: unknown): Response;
  setHeader(name: string, value: string): Response;
  cookie(name: string, value: string, options?: CookieOptions): Response;
  clearCookie(name: string, options?: CookieOptions): Response;
}

export type NextFunction = (error?: unknown) => void;

export type RequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => unknown | Promise<unknown>;

export type ErrorRequestHandler = (
  error: unknown,
  req: Request,
  res: Response,
  next: NextFunction,
) => unknown;
