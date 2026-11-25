/* ============================================================================
 * GOAR STUDIO CLOUDFLARE EDGE WORKER (goarxyz.com · www.goarxyz.com · api.goarxyz.com)
 * Serves all static assets + adds dynamic edge API endpoints:
 *   - https://api.goarxyz.com/v1/*  -> seamless alias for /api/v1/*
 *   - GET /api/v1/health            -> live edge status & datacenter (colo)
 *   - GET /api/v1/search?q=...      -> real-time edge search across 3,291 skills,
 *                                      892 DESIGN.md specs, 186 APIs & 31 MCPs!
 * ============================================================================ */

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400"
};

function jsonResponse(data, status = 200, cacheSec = 60) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": cacheSec > 0 ? `public, max-age=${cacheSec}` : "no-store",
      ...CORS_HEADERS
    }
  });
}

async function handleEdgeSearch(request, env, url) {
  const q = (url.searchParams.get("q") || "").trim().toLowerCase();
  const type = (url.searchParams.get("type") || "all").toLowerCase();
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") || 15)));

  if (!q) {
    return jsonResponse({
      error: "Missing ?q= query parameter",
      example: "https://api.goarxyz.com/v1/search?q=swiss&type=all&limit=10"
    }, 400, 0);
  }

  const fetchStaticJson = async (path) => {
    const res = await env.ASSETS.fetch(new Request(`https://goarxyz.com${path}`));
    if (!res.ok) return null;
    return res.json();
  };

  const results = {};

  if (type === "all" || type === "design") {
    const d = await fetchStaticJson("/api/v1/design-systems/index.json");
    if (d && d.items) {
      results.designSystems = d.items
        .filter((x) => `${x.title} ${x.slug} ${x.type} ${x.era} ${x.description} ${(x.keywords || []).join(" ")}`.toLowerCase().includes(q))
        .slice(0, limit)
        .map(({ slug, title, type: t, era, colors, mdUrl, coverUrl }) => ({ slug, title, type: t, era, colors, mdUrl, coverUrl }));
    }
  }

  if (type === "all" || type === "skills") {
    const s = await fetchStaticJson("/api/v1/skills/index.json");
    if (s && s.skills) {
      results.skills = s.skills
        .filter((x) => `${x.title} ${x.slug} ${x.description} ${x.category} ${x.repo}`.toLowerCase().includes(q))
        .slice(0, limit)
        .map(({ slug, title, category, repo, description, mdUrl }) => ({ slug, title, category, repo, description, mdUrl }));
    }
  }

  if (type === "all" || type === "apis") {
    const a = await fetchStaticJson("/api/v1/apis/index.json");
    if (a && a.apis) {
      results.apis = a.apis
        .filter((x) => `${x.name} ${x.id} ${x.category} ${x.description} ${x.baseUrl}`.toLowerCase().includes(q))
        .slice(0, limit);
    }
  }

  if (type === "all" || type === "mcp") {
    const m = await fetchStaticJson("/api/v1/mcp/index.json");
    if (m && m.servers) {
      results.mcpServers = m.servers
        .filter((x) => `${x.name} ${x.id} ${x.summary} ${x.url}`.toLowerCase().includes(q))
        .slice(0, limit);
    }
  }

  return jsonResponse({
    query: q,
    type,
    limit,
    edgeColo: request.cf?.colo || "EDGE",
    results
  }, 200, 120);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    // Dedicated API Subdomain Routing: https://api.goarxyz.com
    let pathname = url.pathname;
    if (url.hostname === "api.goarxyz.com") {
      if (pathname === "/" || pathname === "") {
        pathname = "/api/v1/index.json";
      } else if (pathname === "/openapi.json") {
        pathname = "/api/v1/openapi.json";
      } else if (pathname.startsWith("/v1/")) {
        pathname = "/api" + pathname;
      } else if (!pathname.startsWith("/api/") && pathname !== "/llms.txt") {
        pathname = "/api/v1" + pathname;
      }
    }

    // Dynamic Edge API Endpoints
    if (pathname === "/api/v1/health") {
      return jsonResponse({
        name: "Goar Studio Edge API",
        status: "ok",
        version: "2.2.0",
        host: url.hostname,
        colo: request.cf?.colo || "EDGE",
        endpoints: {
          manifest: "https://api.goarxyz.com/v1/index.json",
          openapi: "https://api.goarxyz.com/v1/openapi.json",
          search: "https://api.goarxyz.com/v1/search?q=swiss",
          metrics: "https://metrics.goarxyz.com/stats"
        }
      }, 200, 0);
    }

    if (pathname === "/api/v1/search") {
      return handleEdgeSearch(request, env, url);
    }

    // Serve from Cloudflare Edge Static Assets
    const assetUrl = new URL(request.url);
    assetUrl.pathname = pathname;
    const assetReq = new Request(assetUrl.toString(), request);
    const response = await env.ASSETS.fetch(assetReq);

    if (pathname.startsWith("/api/") || pathname === "/llms.txt") {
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
