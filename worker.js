/* ============================================================================
 * GOAR STUDIO STATIC PUBLIC CATALOG WORKER + PRIVATE STAGING ROUTER
 * - Public: serves static assets with clean CORS headers on /api/v1/* & /llms.txt
 * - Hardened: returns 404 on /health, /v1/health, /api/v1/health, and /router/*
 * - Private Staging: /_internal/router/v1/* fail-closed behind ROUTER_AUTH_TOKEN
 * ============================================================================ */

import { handlePrivateRouterRequest, isPrivateRouterPath } from "./router/ai-router.js";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400"
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname;

    // Private staging router (fail-closed 404 unless ROUTER_AUTH_TOKEN is configured & valid)
    if (isPrivateRouterPath(pathname)) {
      return handlePrivateRouterRequest(request, env);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    // Never expose internal health, metrics, or server-side router source files publicly
    if (
      pathname === "/api/v1/health" ||
      pathname === "/v1/health" ||
      pathname === "/health" ||
      pathname === "/router" ||
      pathname.startsWith("/router/")
    ) {
      return new Response(JSON.stringify({ error: "Not Found" }), {
        status: 404,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          ...CORS_HEADERS
        }
      });
    }

    const response = await env.ASSETS.fetch(request);

    if (pathname.startsWith("/api/") || pathname === "/llms.txt" || pathname.startsWith("/_webmcp/")) {
      const headers = new Headers(response.headers);
      for (const [k, v] of Object.entries(CORS_HEADERS)) {
        headers.set(k, v);
      }
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers
      });
    }

    return response;
  }
};
