/* ============================================================================
 * GOAR STUDIO STATIC PUBLIC CATALOG WORKER (goarxyz.com)
 * Serves static assets with clean public-read CORS headers on /api/v1/* and /llms.txt.
 * Note: Health check and internal infrastructure routes are intentionally not exposed.
 * ============================================================================ */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400"
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const pathname = url.pathname;

    // Never expose internal health or metrics routes publicly
    if (pathname === "/api/v1/health" || pathname === "/v1/health" || pathname === "/health") {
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
