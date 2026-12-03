import { NextResponse } from "next/server";
import type { CookieOptions, Response } from "./types";

interface CookieEntry {
  name: string;
  value: string;
  options: CookieOptions;
  clear: boolean;
}

export class ResponseBuilder implements Response {
  private statusCode = 200;
  private payload: unknown = undefined;
  private done = false;
  private readonly headers = new Headers();
  private readonly cookieJar: CookieEntry[] = [];

  get finished(): boolean {
    return this.done;
  }

  status(code: number): this {
    this.statusCode = code;
    return this;
  }

  setHeader(name: string, value: string): this {
    this.headers.set(name, value);
    return this;
  }

  json(body: unknown): this {
    this.payload = body;
    this.done = true;
    return this;
  }

  send(body: unknown): this {
    return this.json(body);
  }

  cookie(name: string, value: string, options: CookieOptions = {}): this {
    this.cookieJar.push({ name, value, options, clear: false });
    return this;
  }

  clearCookie(name: string, options: CookieOptions = {}): this {
    this.cookieJar.push({ name, value: "", options, clear: true });
    return this;
  }

  toNextResponse(): NextResponse {
    const response =
      this.payload === undefined
        ? new NextResponse(null, { status: this.statusCode })
        : NextResponse.json(this.payload, { status: this.statusCode });

    this.headers.forEach((value, key) => response.headers.set(key, value));

    for (const { name, value, options, clear } of this.cookieJar) {
      const sameSite =
        options.sameSite === true
          ? "strict"
          : options.sameSite === false
            ? undefined
            : options.sameSite;
      response.cookies.set({
        name,
        value,
        httpOnly: options.httpOnly,
        secure: options.secure,
        sameSite,
        path: options.path ?? "/",
        domain: options.domain,
        ...(clear
          ? { expires: new Date(0) }
          : {
              maxAge:
                options.maxAge !== undefined
                  ? Math.floor(options.maxAge / 1000)
                  : undefined,
              expires: options.expires,
            }),
      });
    }
    return response;
  }
}
