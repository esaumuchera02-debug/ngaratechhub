import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

/** Apply baseline browser security headers at the Worker boundary to every response. */
function withSecurityHeaders(response: Response, request: Request): Response {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "SAMEORIGIN");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  // This deliberately avoids a restrictive default-src until the app's inline
  // bootstrap and third-party asset origins have a nonce/allowlist migration.
  headers.set("Content-Security-Policy", "frame-ancestors 'self'; object-src 'none'; base-uri 'self'");
  if (new URL(request.url).protocol === "https:") {
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      const handler = await getServerEntry();
      // Bind the Cloudflare Worker secret to server-only process memory before
      // invoking route handlers. Never forward it through an HTTP request header.
      // Nitro's Cloudflare handler calls this entry as fetch(request) only, so the
      // `env` argument is undefined at runtime. Nitro attaches the real bindings to
      // request.runtime.cloudflare.env and to globalThis.__env__; fall back to those
      // and never assume `env` exists, otherwise every request throws and 500s.
      const nitroRequest = request as Request & {
        runtime?: { cloudflare?: { env?: Record<string, unknown> } };
      };
      const workerEnv = (env ??
        nitroRequest.runtime?.cloudflare?.env ??
        (globalThis as { __env__?: Record<string, unknown> }).__env__ ??
        {}) as Record<string, unknown>;
      // Cloudflare Workers expose secrets and environment variables through
      // the per-request env binding, not automatically through process.env.
      // Server-only integrations (including Supabase) read process.env, so
      // copy string bindings into the server runtime before route handlers run.
      // This stays inside the Worker entry point and never forwards secrets
      // through request headers or client-side VITE_* definitions.
      for (const [key, value] of Object.entries(workerEnv)) {
        if (typeof value === "string") process.env[key] = value;
      }

      const response = await handler.fetch(request, env, ctx);
      return withSecurityHeaders(await normalizeCatastrophicSsrResponse(response), request);
    } catch (error) {
      console.error(error);
      return withSecurityHeaders(new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      }), request);
    }
  },
};
