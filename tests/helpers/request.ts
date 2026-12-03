/// <reference types="vite/client" />
/**
 * Tiny supertest-style client that calls the Next.js route handlers directly
 * (no HTTP server needed). Routes are discovered from src/app/api/**\/route.ts.
 */
import { NextRequest } from "next/server";

type Handler = (req: NextRequest, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;
type RouteModule = Record<string, Handler | unknown>;

const loaders = import.meta.glob("../../src/app/api/**/route.ts") as Record<
  string,
  () => Promise<RouteModule>
>;

interface RouteEntry {
  segments: string[];
  load: () => Promise<RouteModule>;
}

const routes: RouteEntry[] = Object.entries(loaders)
  .map(([file, load]) => {
    const rel = file.split("/src/app/api/")[1].replace(/\/?route\.ts$/, "");
    return { segments: rel ? rel.split("/") : [], load };
  })
  .filter((entry) => !entry.segments.some((s) => s.startsWith("[...")));

const matchRoute = (pathname: string) => {
  const parts = pathname.replace(/^\/api\/?/, "").split("/").filter(Boolean);
  let best: { entry: RouteEntry; params: Record<string, string>; score: number } | undefined;

  for (const entry of routes) {
    if (entry.segments.length !== parts.length) continue;
    const params: Record<string, string> = {};
    let score = 0;
    let ok = true;
    entry.segments.forEach((segment, i) => {
      if (segment.startsWith("[") && segment.endsWith("]")) {
        params[segment.slice(1, -1)] = decodeURIComponent(parts[i]);
      } else if (segment === parts[i]) {
        score += 1; // static segments win over dynamic ones (e.g. /users/me vs /users/[id])
      } else {
        ok = false;
      }
    });
    if (ok && (!best || score > best.score)) best = { entry, params, score };
  }
  return best;
};

export interface TestResponse {
  status: number;
  body: any; // eslint-disable-line @typescript-eslint/no-explicit-any
  headers: Headers;
  text: string;
}

const mimeFor = (filename: string) =>
  /\.png$/i.test(filename) ? "image/png" : /\.jpe?g$/i.test(filename) ? "image/jpeg" : "application/octet-stream";

class Test implements PromiseLike<TestResponse> {
  private headers: Record<string, string> = {};
  private payload: unknown;
  private form?: FormData;
  private expectations: number[] = [];
  private promise?: Promise<TestResponse>;

  constructor(
    private readonly method: string,
    private readonly url: string,
    private readonly jar?: Map<string, string>,
  ) {}

  set(name: string, value: string) {
    this.headers[name.toLowerCase()] = value;
    return this;
  }

  send(body: unknown) {
    this.payload = body;
    return this;
  }

  attach(field: string, file: Buffer, filename: string) {
    this.form ??= new FormData();
    this.form.append(field, new Blob([new Uint8Array(file)], { type: mimeFor(filename) }), filename);
    return this;
  }

  expect(status: number) {
    this.expectations.push(status);
    return this;
  }

  private async run(): Promise<TestResponse> {
    const url = new URL(this.url, "http://localhost:3000");
    const headers = new Headers(this.headers);
    let body: BodyInit | undefined;

    if (this.form) {
      body = this.form;
    } else if (this.payload !== undefined) {
      body = JSON.stringify(this.payload);
      if (!headers.has("content-type")) headers.set("content-type", "application/json");
    }
    if (this.jar?.size) {
      headers.set("cookie", [...this.jar].map(([k, v]) => `${k}=${v}`).join("; "));
    }

    const matched = matchRoute(url.pathname);
    let status = 404;
    let text = JSON.stringify({ success: false, message: "Route not found" });
    let responseHeaders = new Headers();

    if (matched) {
      const mod = await matched.entry.load();
      const handler = mod[this.method] as Handler | undefined;
      if (!handler) {
        status = 405;
      } else {
        const response = await handler(new NextRequest(url, { method: this.method, headers, body }), {
          params: Promise.resolve(matched.params),
        });
        status = response.status;
        text = await response.text();
        responseHeaders = response.headers;
        for (const cookie of response.headers.getSetCookie()) {
          const [pair, ...attrs] = cookie.split(";").map((s) => s.trim());
          const eq = pair.indexOf("=");
          const name = pair.slice(0, eq);
          const value = pair.slice(eq + 1);
          const expired = attrs.some((a) => /^max-age=0$/i.test(a) || /^expires=.*1970/i.test(a));
          if (expired || !value) this.jar?.delete(name);
          else this.jar?.set(name, value);
        }
      }
    }

    let parsed: unknown = {};
    try {
      parsed = text ? JSON.parse(text) : {};
    } catch {
      parsed = {};
    }
    return { status, body: parsed, headers: responseHeaders, text };
  }

  then<R1 = TestResponse, R2 = never>(
    onfulfilled?: ((value: TestResponse) => R1 | PromiseLike<R1>) | null,
    onrejected?: ((reason: unknown) => R2 | PromiseLike<R2>) | null,
  ): Promise<R1 | R2> {
    this.promise ??= this.run().then((res) => {
      for (const expected of this.expectations) {
        if (res.status !== expected) {
          throw new Error(
            `expected ${expected}, got ${res.status} for ${this.method} ${this.url}: ${res.text.slice(0, 300)}`,
          );
        }
      }
      return res;
    });
    return this.promise.then(onfulfilled, onrejected);
  }
}

const client = (jar?: Map<string, string>) => ({
  get: (url: string) => new Test("GET", url, jar),
  post: (url: string) => new Test("POST", url, jar),
  put: (url: string) => new Test("PUT", url, jar),
  patch: (url: string) => new Test("PATCH", url, jar),
  delete: (url: string) => new Test("DELETE", url, jar),
});

/** `request()` -> stateless client, `request.agent()` -> keeps cookies between calls. */
export const request = Object.assign(() => client(), {
  agent: () => client(new Map<string, string>()),
});
