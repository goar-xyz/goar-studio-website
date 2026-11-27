/* ============================================================================
 * GOAR STUDIO EDGE ROUTER — goarxyz.com | auth.goarxyz.com | api.goarxyz.com
 * Single authoritative Cloudflare Worker serving:
 *   - auth.goarxyz.com : Dedicated first-party Firebase Auth & OAuth handler
 *   - api.goarxyz.com  : Public Catalog API v1, Edge Search, Firebase JWT verify
 *                        & Hybrid OAuth Broker for Android + Web connectors
 *   - goarxyz.com      : Main website reverse-proxied cleanly from Firebase Hosting
 * ============================================================================ */

const HOSTING_ORIGIN = "https://gen-lang-client-0394515538.web.app";
const AUTH_ORIGIN = "https://gen-lang-client-0394515538.firebaseapp.com";
const FIREBASE_PROJECT_ID = "gen-lang-client-0394515538";
const FIREBASE_JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400"
};

const mkOAuth = (id, name, authorizeUrl, tokenUrl, scopes = "", tokenAuthStyle = "body", opts = {}) => ({
  id, name, authorizeUrl, tokenUrl, scopes, tokenAuthStyle,
  clientIdEnv: `OAUTH_${id.toUpperCase()}_CLIENT_ID`,
  clientSecretEnv: `OAUTH_${id.toUpperCase()}_CLIENT_SECRET`,
  ...opts
});

const OAUTH_PROVIDERS = Object.fromEntries([
  mkOAuth("google", "Google Workspace (Drive, Calendar, Docs, Sheets, YouTube)", "https://accounts.google.com/o/oauth2/v2/auth", "https://oauth2.googleapis.com/token", "openid email profile https://www.googleapis.com/auth/drive.file", "body", {
    extraAuthParams: { access_type: "offline", prompt: "consent", include_granted_scopes: "true" },
    workspaceScopes: "openid email profile https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/documents https://www.googleapis.com/auth/youtube.readonly",
    revokeUrl: "https://oauth2.googleapis.com/revoke",
    revokeStyle: "form_token"
  }),
  mkOAuth("microsoft", "Microsoft 365 (Outlook, OneDrive, SharePoint, Teams)", "https://login.microsoftonline.com/common/oauth2/v2.0/authorize", "https://login.microsoftonline.com/common/oauth2/v2.0/token", "offline_access openid profile email User.Read Files.ReadWrite Mail.ReadWrite Calendars.ReadWrite Chat.ReadWrite"),
  mkOAuth("github", "GitHub", "https://github.com/login/oauth/authorize", "https://github.com/login/oauth/access_token", "read:user user:email repo workflow"),
  mkOAuth("gitlab", "GitLab", "https://gitlab.com/oauth/authorize", "https://gitlab.com/oauth/token", "api read_user", "body", { revokeUrl: "https://gitlab.com/oauth/revoke", revokeStyle: "form_client" }),
  mkOAuth("notion", "Notion", "https://api.notion.com/v1/oauth/authorize", "https://api.notion.com/v1/oauth/token", "", "basic_json", { extraAuthParams: { owner: "user" } }),
  mkOAuth("slack", "Slack", "https://slack.com/oauth/v2/authorize", "https://slack.com/api/oauth.v2.access", "channels:read channels:history chat:write users:read", "body", { revokeUrl: "https://slack.com/api/auth.revoke", revokeStyle: "bearer_post" }),
  mkOAuth("discord", "Discord", "https://discord.com/api/oauth2/authorize", "https://discord.com/api/oauth2/token", "identify email guilds", "body", { revokeUrl: "https://discord.com/api/oauth2/token/revoke", revokeStyle: "form_client" }),
  mkOAuth("zoom", "Zoom", "https://zoom.us/oauth/authorize", "https://zoom.us/oauth/token", "", "basic_form", { revokeUrl: "https://zoom.us/oauth/revoke", revokeStyle: "basic_form_token" }),
  mkOAuth("dropbox", "Dropbox", "https://www.dropbox.com/oauth2/authorize", "https://api.dropboxapi.com/oauth2/token", "files.metadata.read files.content.read files.content.write", "body", { extraAuthParams: { token_access_type: "offline" }, revokeUrl: "https://api.dropboxapi.com/2/auth/token/revoke", revokeStyle: "bearer_post" }),
  mkOAuth("box", "Box", "https://account.box.com/api/oauth2/authorize", "https://api.box.com/oauth2/token", "", "body", { revokeUrl: "https://api.box.com/oauth2/revoke", revokeStyle: "form_client" }),
  mkOAuth("linear", "Linear", "https://linear.app/oauth/authorize", "https://api.linear.app/oauth/token", "read write", "body", { revokeUrl: "https://api.linear.app/oauth/revoke", revokeStyle: "form_token" }),
  mkOAuth("atlassian", "Atlassian (Jira & Confluence)", "https://auth.atlassian.com/authorize", "https://auth.atlassian.com/oauth/token", "offline_access read:me read:jira-work write:jira-work read:confluence-content.all write:confluence-content", "json_body", { extraAuthParams: { audience: "api.atlassian.com", prompt: "consent" } }),
  mkOAuth("figma", "Figma", "https://www.figma.com/oauth", "https://api.figma.com/v1/oauth/token", "files:read", "basic_form"),
  mkOAuth("canva", "Canva", "https://www.canva.com/api/oauth/authorize", "https://api.canva.com/rest/v1/oauth/token", "design:meta:read design:content:read design:content:write asset:read", "basic_form", { pkce: true, revokeUrl: "https://api.canva.com/rest/v1/oauth/revoke", revokeStyle: "basic_form_token" }),
  mkOAuth("miro", "Miro", "https://miro.com/oauth/authorize", "https://api.miro.com/v1/oauth/token"),
  mkOAuth("spotify", "Spotify", "https://accounts.spotify.com/authorize", "https://accounts.spotify.com/api/token", "user-read-email user-read-private playlist-read-private playlist-modify-private user-read-playback-state", "basic_form"),
  mkOAuth("stripe", "Stripe", "https://connect.stripe.com/oauth/authorize", "https://connect.stripe.com/oauth/token", "read_write"),
  mkOAuth("paypal", "PayPal", "https://www.paypal.com/signin/authorize", "https://api-m.paypal.com/v1/oauth2/token", "openid email profile", "basic_form"),
  mkOAuth("hubspot", "HubSpot CRM", "https://app.hubspot.com/oauth/authorize", "https://api.hubapi.com/oauth/v1/token", "crm.objects.contacts.read crm.objects.contacts.write crm.objects.deals.read"),
  mkOAuth("salesforce", "Salesforce CRM", "https://login.salesforce.com/services/oauth2/authorize", "https://login.salesforce.com/services/oauth2/token", "api refresh_token offline_access", "body", { revokeUrl: "https://login.salesforce.com/services/oauth2/revoke", revokeStyle: "form_token" }),
  mkOAuth("asana", "Asana", "https://app.asana.com/-/oauth_authorize", "https://app.asana.com/-/oauth_token", "default"),
  mkOAuth("airtable", "Airtable", "https://airtable.com/oauth2/v1/authorize", "https://airtable.com/oauth2/v1/token", "data.records:read data.records:write schema.bases:read", "basic_form", { pkce: true }),
  mkOAuth("monday", "monday.com", "https://auth.monday.com/oauth2/authorize", "https://auth.monday.com/oauth2/token", "boards:read boards:write me:read"),
  mkOAuth("clickup", "ClickUp", "https://app.clickup.com/api", "https://api.clickup.com/api/v2/oauth/token"),
  mkOAuth("todoist", "Todoist", "https://todoist.com/oauth/authorize", "https://todoist.com/oauth/access_token", "data:read_write"),
  mkOAuth("calendly", "Calendly", "https://auth.calendly.com/oauth/authorize", "https://auth.calendly.com/oauth/token", "", "basic_form", { revokeUrl: "https://auth.calendly.com/oauth/revoke", revokeStyle: "form_client" }),
  mkOAuth("intercom", "Intercom", "https://app.intercom.com/oauth", "https://api.intercom.io/auth/eagle/token", "", "json_body"),
  mkOAuth("docusign", "DocuSign", "https://account.docusign.com/oauth/auth", "https://account.docusign.com/oauth/token", "signature extended", "basic_form", { revokeUrl: "https://account.docusign.com/oauth/revoke", revokeStyle: "basic_form_token" }),
  mkOAuth("linkedin", "LinkedIn", "https://www.linkedin.com/oauth/v2/authorization", "https://www.linkedin.com/oauth/v2/accessToken", "openid profile email w_member_social", "body", { revokeUrl: "https://www.linkedin.com/oauth/v2/revoke", revokeStyle: "form_client" }),
  mkOAuth("x", "X (Twitter)", "https://x.com/i/oauth2/authorize", "https://api.x.com/2/oauth2/token", "tweet.read tweet.write users.read offline.access", "basic_form", { pkce: true, revokeUrl: "https://api.x.com/2/oauth2/revoke", revokeStyle: "basic_form_token" }),
  mkOAuth("meta", "Meta (Instagram & Marketing Ads)", "https://www.facebook.com/v21.0/dialog/oauth", "https://graph.facebook.com/v21.0/oauth/access_token", "public_profile email pages_show_list instagram_basic ads_read"),
  mkOAuth("tiktok", "TikTok", "https://www.tiktok.com/v2/auth/authorize/", "https://open.tiktokapis.com/v2/oauth/token/", "user.info.basic,video.list,video.publish", "tiktok_body", { clientKeyParam: "client_key", pkce: true, revokeUrl: "https://open.tiktokapis.com/v2/oauth/revoke/", revokeStyle: "tiktok_revoke" }),
  mkOAuth("reddit", "Reddit", "https://www.reddit.com/api/v1/authorize", "https://www.reddit.com/api/v1/access_token", "identity read submit", "basic_form", { extraAuthParams: { duration: "permanent" }, revokeUrl: "https://www.reddit.com/api/v1/revoke_token", revokeStyle: "basic_form_token" }),
  mkOAuth("pinterest", "Pinterest", "https://www.pinterest.com/oauth/", "https://api.pinterest.com/v5/oauth/token", "boards:read,pins:read,pins:write,user_accounts:read", "basic_form"),
  mkOAuth("netlify", "Netlify", "https://app.netlify.com/authorize", "https://api.netlify.com/oauth/token"),
  mkOAuth("huggingface", "Hugging Face", "https://huggingface.co/oauth/authorize", "https://huggingface.co/oauth/token", "openid profile read-repos write-repos", "basic_form", { pkce: true })
].map((p) => [p.id, p]));

function bytesToBase64Url(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function getOAuthStateKey(env, cfg) {
  const secretSeed = (env && env.OAUTH_STATE_SECRET)
    || ((env && env[cfg.clientSecretEnv]) ? `goar-state:${FIREBASE_PROJECT_ID}:${env[cfg.clientSecretEnv]}` : null);
  if (!secretSeed) return null;
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secretSeed),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function signOAuthState(payloadObj, env, cfg) {
  const key = await getOAuthStateKey(env, cfg);
  if (!key) throw new Error("Missing OAuth signing secret");
  const payloadB64 = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payloadObj)));
  const sigBuf = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payloadB64));
  const sigB64 = bytesToBase64Url(new Uint8Array(sigBuf));
  return `${payloadB64}.${sigB64}`;
}

async function verifyOAuthState(stateToken, env, cfg) {
  if (!stateToken || typeof stateToken !== "string") return null;
  const parts = stateToken.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  const key = await getOAuthStateKey(env, cfg);
  if (!key) return null;
  const expectedBuf = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payloadB64));
  const expectedB64 = bytesToBase64Url(new Uint8Array(expectedBuf));
  if (!constantTimeEqual(sigB64, expectedB64)) return null;
  try {
    const parsed = JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(payloadB64)));
    if (!parsed || typeof parsed.exp !== "number" || Date.now() > parsed.exp) return null;
    return parsed;
  } catch (_) {
    return null;
  }
}

async function getPkceCipherKey(env, cfg) {
  const secretSeed = (env && env.OAUTH_STATE_SECRET)
    || ((env && env[cfg.clientSecretEnv]) ? `goar-pkce:${FIREBASE_PROJECT_ID}:${env[cfg.clientSecretEnv]}` : null);
  if (!secretSeed) return null;
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secretSeed));
  return crypto.subtle.importKey("raw", hash, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

async function sealPkceVerifier(verifier, env, cfg) {
  const key = await getPkceCipherKey(env, cfg);
  if (!key) return "";
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(verifier));
  return `${bytesToBase64Url(iv)}.${bytesToBase64Url(new Uint8Array(ct))}`;
}

async function unsealPkceVerifier(sealed, env, cfg) {
  if (!sealed || typeof sealed !== "string") return "";
  const parts = sealed.split(".");
  if (parts.length !== 2) return "";
  const key = await getPkceCipherKey(env, cfg);
  if (!key) return "";
  try {
    const iv = base64UrlToUint8Array(parts[0]);
    const ct = base64UrlToUint8Array(parts[1]);
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct);
    return new TextDecoder().decode(pt);
  } catch (_) {
    return "";
  }
}

async function generatePkcePair() {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  const verifier = bytesToBase64Url(raw);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const challenge = bytesToBase64Url(new Uint8Array(digest));
  return { verifier, challenge };
}

async function requestProviderToken(cfg, clientId, clientSecret, params) {
  const headers = { "Accept": "application/json", "User-Agent": "GoarStudio/2.2 (+https://goarxyz.com)" };
  let body;
  if (cfg.tokenAuthStyle === "basic_json") {
    headers["Authorization"] = "Basic " + btoa(`${clientId}:${clientSecret}`);
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(params);
  } else if (cfg.tokenAuthStyle === "basic_form") {
    headers["Authorization"] = "Basic " + btoa(`${clientId}:${clientSecret}`);
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    body = new URLSearchParams(params).toString();
  } else if (cfg.tokenAuthStyle === "json_body") {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify({ ...params, client_id: clientId, client_secret: clientSecret });
  } else if (cfg.tokenAuthStyle === "tiktok_body") {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    body = new URLSearchParams({ ...params, client_key: clientId, client_secret: clientSecret }).toString();
  } else {
    headers["Content-Type"] = "application/x-www-form-urlencoded";
    body = new URLSearchParams({ ...params, client_id: clientId, client_secret: clientSecret }).toString();
  }
  const tokenRes = await fetch(cfg.tokenUrl, { method: "POST", headers, body });
  const rawText = await tokenRes.text();
  let parsed = {};
  try {
    parsed = JSON.parse(rawText);
  } catch (_) {
    parsed = Object.fromEntries(new URLSearchParams(rawText).entries());
  }
  if (!tokenRes.ok || parsed.error || parsed.ok === false) {
    return {
      ok: false,
      status: tokenRes.ok ? 400 : tokenRes.status,
      error: parsed.error_description || parsed.error || "Provider token exchange failed"
    };
  }
  const accessToken = parsed.access_token || (parsed.authed_user && parsed.authed_user.access_token) || "";
  if (!accessToken) {
    return { ok: false, status: 502, error: "Provider did not return an access_token" };
  }
  return {
    ok: true,
    accessToken,
    refreshToken: parsed.refresh_token || (parsed.authed_user && parsed.authed_user.refresh_token) || "",
    tokenType: parsed.token_type || "Bearer",
    expiresIn: Number(parsed.expires_in || 0) || 0,
    scope: parsed.scope || (parsed.authed_user && parsed.authed_user.scope) || cfg.scopes || "",
    accountLabel: parsed.workspace_name || (parsed.team && parsed.team.name) || parsed.stripe_user_id || parsed.open_id || ""
  };
}

let jwksCache = { keys: null, expiresAt: 0 };

function jsonResponse(data, status = 200, cacheSec = 60) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": cacheSec > 0 ? "public, max-age=" + cacheSec : "no-store",
      "X-Content-Type-Options": "nosniff",
      ...CORS_HEADERS
    }
  });
}

function base64UrlToUint8Array(str) {
  const pad = "=".repeat((4 - (str.length % 4)) % 4);
  const b64 = (str + pad).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function getFirebaseJwks() {
  const now = Date.now();
  if (jwksCache.keys && now < jwksCache.expiresAt) return jwksCache.keys;
  const res = await fetch(FIREBASE_JWKS_URL, { cf: { cacheEverything: true, cacheTtl: 3600 } });
  if (!res.ok) throw new Error("Unable to fetch Firebase JWKS");
  const data = await res.json();
  jwksCache = { keys: data.keys || [], expiresAt: now + 3600 * 1000 };
  return jwksCache.keys;
}

async function verifyFirebaseIdToken(idToken) {
  if (!idToken || typeof idToken !== "string") return null;
  const parts = idToken.split(".");
  if (parts.length !== 3) return null;
  let header;
  let payload;
  try {
    header = JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(parts[0])));
    payload = JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(parts[1])));
  } catch (_) {
    return null;
  }
  if (!header || !payload || header.alg !== "RS256" || !header.kid) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== FIREBASE_PROJECT_ID) return null;
  if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
  if (!payload.sub || typeof payload.sub !== "string") return null;
  if (typeof payload.exp !== "number" || payload.exp <= nowSec) return null;
  if (typeof payload.iat !== "number" || payload.iat > nowSec + 300) return null;
  // Enforce real non-anonymous Firebase account
  const provider = payload.firebase && payload.firebase.sign_in_provider;
  if (!provider || provider === "anonymous") return null;

  const keys = await getFirebaseJwks();
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) return null;

  const cryptoKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );
  const sigBytes = base64UrlToUint8Array(parts[2]);
  const dataBytes = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", cryptoKey, sigBytes, dataBytes);
  if (!valid) return null;

  return {
    uid: payload.sub,
    email: payload.email || "",
    emailVerified: Boolean(payload.email_verified),
    name: payload.name || "",
    provider
  };
}

async function proxyFirebaseAuth(request, url) {
  const targetUrl = AUTH_ORIGIN + url.pathname + url.search;
  const fwdHeaders = new Headers(request.headers);
  fwdHeaders.set("Host", new URL(AUTH_ORIGIN).host);
  fwdHeaders.delete("cf-connecting-ip");
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const authRes = await fetch(targetUrl, {
    method: request.method,
    headers: fwdHeaders,
    body: hasBody ? await request.arrayBuffer() : undefined,
    redirect: "manual"
  });
  const respHeaders = new Headers(authRes.headers);
  respHeaders.delete("X-Powered-By");
  respHeaders.delete("x-powered-by");
  respHeaders.set("Cache-Control", "no-store");
  respHeaders.set("X-Content-Type-Options", "nosniff");
  return new Response(authRes.body, {
    status: authRes.status,
    statusText: authRes.statusText,
    headers: respHeaders
  });
}

async function fetchOriginJson(path) {
  const res = await fetch(HOSTING_ORIGIN + path, { cf: { cacheEverything: true, cacheTtl: 600 } });
  if (!res.ok) return null;
  return res.json();
}

async function handleEdgeSearch(request, url) {
  const q = (url.searchParams.get("q") || "").trim().toLowerCase();
  const type = (url.searchParams.get("type") || "all").toLowerCase();
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") || 15)));

  if (!q) {
    return jsonResponse({
      error: "Missing ?q= query parameter",
      example: "https://api.goarxyz.com/v1/search?q=aurora&type=all&limit=10"
    }, 400, 0);
  }

  const results = {};

  if (type === "all" || type === "design") {
    const d = await fetchOriginJson("/api/v1/design-systems/index.json");
    if (d && d.items) {
      results.designSystems = d.items
        .filter((x) => (x.title + " " + x.slug + " " + x.type + " " + x.era + " " + x.description + " " + (x.keywords || []).join(" ")).toLowerCase().includes(q))
        .slice(0, limit)
        .map(({ slug, title, type: t, era, colors, mdUrl, coverUrl, htmlUrl }) => ({ slug, title, type: t, era, colors, mdUrl, coverUrl, htmlUrl }));
    }
  }

  if (type === "all" || type === "skills") {
    const s = await fetchOriginJson("/api/v1/skills/index.json");
    if (s && s.skills) {
      results.skills = s.skills
        .filter((x) => (x.title + " " + x.slug + " " + x.description + " " + x.category + " " + x.repo).toLowerCase().includes(q))
        .slice(0, limit)
        .map(({ slug, title, category, repo, description, mdUrl }) => ({ slug, title, category, repo, description, mdUrl }));
    }
  }

  if (type === "all" || type === "apis") {
    const a = await fetchOriginJson("/api/v1/apis/index.json");
    if (a && a.apis) {
      results.apis = a.apis
        .filter((x) => (x.name + " " + x.id + " " + x.category + " " + x.description + " " + x.baseUrl).toLowerCase().includes(q))
        .slice(0, limit);
    }
  }

  if (type === "all" || type === "mcp") {
    const m = await fetchOriginJson("/api/v1/mcp/index.json");
    if (m && m.servers) {
      results.mcpServers = m.servers
        .filter((x) => (x.name + " " + x.id + " " + x.summary + " " + x.url).toLowerCase().includes(q))
        .slice(0, limit);
    }
  }

  return jsonResponse({
    query: q,
    type,
    limit,
    results
  }, 200, 120);
}

async function handleApiAuthAndOAuth(request, url, env) {
  const p = url.pathname;

  // Verify caller's Firebase ID Token (used by Android APK & Web)
  if (p === "/v1/auth/session" || p === "/api/v1/auth/session") {
    const authHeader = request.headers.get("Authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const user = await verifyFirebaseIdToken(token);
    if (!user) {
      return jsonResponse({ error: "Valid non-anonymous Firebase Auth token required." }, 401, 0);
    }
    return jsonResponse({
      authenticated: true,
      uid: user.uid,
      email: user.email,
      emailVerified: user.emailVerified,
      name: user.name,
      provider: user.provider,
      authDomain: "auth.goarxyz.com"
    }, 200, 0);
  }

  // List available Hybrid OAuth broker connectors & live readiness
  if (p === "/v1/oauth/providers" || p === "/api/v1/oauth/providers") {
    const list = Object.entries(OAUTH_PROVIDERS).map(([id, cfg]) => ({
      id,
      name: cfg.name,
      configured: Boolean(env && env[cfg.clientIdEnv] && env[cfg.clientSecretEnv]),
      pkce: Boolean(cfg.pkce),
      scopes: cfg.scopes || "",
      supportsRevoke: Boolean(cfg.revokeUrl),
      startUrl: `https://api.goarxyz.com/v1/oauth/${id}/start`,
      exchangeUrl: `https://api.goarxyz.com/v1/oauth/${id}/exchange`,
      refreshUrl: `https://api.goarxyz.com/v1/oauth/${id}/refresh`,
      revokeUrl: `https://api.goarxyz.com/v1/oauth/${id}/revoke`,
      callbackUrl: `https://auth.goarxyz.com/oauth/${id}/callback`
    }));
    return jsonResponse({ providers: list }, 200, 60);
  }

  // Hybrid OAuth Start: validates Firebase ID token, signs HMAC-SHA256 state, and redirects to consent
  const startMatch = p.match(/^\/(?:api\/)?v1\/oauth\/([a-z0-9_-]+)\/start$/i);
  if (startMatch) {
    const providerId = startMatch[1].toLowerCase();
    const cfg = OAUTH_PROVIDERS[providerId];
    if (!cfg) return jsonResponse({ error: "Unknown OAuth provider" }, 404, 0);

    const clientId = env && env[cfg.clientIdEnv];
    const clientSecret = env && env[cfg.clientSecretEnv];
    if (!clientId || !clientSecret) {
      return jsonResponse({
        error: `${cfg.name} OAuth client is not configured yet on api.goarxyz.com`,
        provider: providerId,
        requiredSecrets: [cfg.clientIdEnv, cfg.clientSecretEnv],
        callbackUrl: `https://auth.goarxyz.com/oauth/${providerId}/callback`
      }, 503, 0);
    }

    const authHeader = request.headers.get("Authorization") || "";
    const token = (authHeader.startsWith("Bearer ") ? authHeader.slice(7) : (url.searchParams.get("token") || "")).trim();
    const user = await verifyFirebaseIdToken(token);
    if (!user) {
      return jsonResponse({ error: "Sign in to Goar Studio before connecting external accounts." }, 401, 0);
    }

    const platform = url.searchParams.get("platform") === "android" ? "android" : "web";
    let pkceChallenge = "";
    let sealedPkce = "";
    if (cfg.pkce) {
      const pair = await generatePkcePair();
      pkceChallenge = pair.challenge;
      sealedPkce = await sealPkceVerifier(pair.verifier, env, cfg);
    }

    const stateToken = await signOAuthState({
      uid: user.uid,
      provider: providerId,
      platform,
      nonce: crypto.randomUUID(),
      pkce: sealedPkce || undefined,
      exp: Date.now() + 10 * 60 * 1000
    }, env, cfg);

    const authorize = new URL(cfg.authorizeUrl);
    authorize.searchParams.set(cfg.clientKeyParam || "client_id", clientId);
    authorize.searchParams.set("redirect_uri", `https://auth.goarxyz.com/oauth/${providerId}/callback`);
    authorize.searchParams.set("response_type", "code");
    const requestedScopes = (url.searchParams.get("scope_tier") === "workspace" && cfg.workspaceScopes)
      ? cfg.workspaceScopes
      : cfg.scopes;
    if (requestedScopes) authorize.searchParams.set("scope", requestedScopes);
    authorize.searchParams.set("state", stateToken);
    if (pkceChallenge) {
      authorize.searchParams.set("code_challenge", pkceChallenge);
      authorize.searchParams.set("code_challenge_method", "S256");
    }
    if (cfg.extraAuthParams) {
      for (const [k, v] of Object.entries(cfg.extraAuthParams)) {
        authorize.searchParams.set(k, v);
      }
    }
    return Response.redirect(authorize.toString(), 302);
  }

  // Hybrid OAuth Callback on auth.goarxyz.com -> verifies HMAC state & returns code+state to APK/Web
  const cbMatch = p.match(/^\/(?:(?:api\/)?v1\/)?oauth\/([a-z0-9_-]+)\/callback$/i);
  if (cbMatch) {
    const providerId = cbMatch[1].toLowerCase();
    const cfg = OAUTH_PROVIDERS[providerId];
    if (!cfg) return jsonResponse({ error: "Unknown OAuth provider" }, 404, 0);

    const code = url.searchParams.get("code") || "";
    const error = url.searchParams.get("error") || "";
    const rawState = url.searchParams.get("state") || "";
    const stateObj = await verifyOAuthState(rawState, env, cfg);
    if (!stateObj || stateObj.provider !== providerId) {
      return jsonResponse({ error: "Invalid or expired OAuth state parameter." }, 400, 0);
    }

    if (stateObj.platform === "android") {
      const deepLink = new URL("goar://oauth/done");
      deepLink.searchParams.set("provider", providerId);
      if (code) deepLink.searchParams.set("code", code);
      if (rawState) deepLink.searchParams.set("state", rawState);
      if (error) deepLink.searchParams.set("error", error);
      return Response.redirect(deepLink.toString(), 302);
    }

    // Use hash fragment on Web so OAuth authorization code never enters server logs or Referer headers
    const frag = new URLSearchParams();
    frag.set("oauth_provider", providerId);
    if (code) frag.set("oauth_code", code);
    if (rawState) frag.set("oauth_state", rawState);
    if (error) frag.set("oauth_error", error);
    return Response.redirect(`https://goarxyz.com/apis.html#${frag.toString()}`, 302);
  }

  // Hybrid OAuth Code -> Token Exchange (POST): verifies Firebase JWT + HMAC state + UID ownership
  const exchangeMatch = p.match(/^\/(?:api\/)?v1\/oauth\/([a-z0-9_-]+)\/exchange$/i);
  if (exchangeMatch) {
    if (request.method !== "POST") {
      return jsonResponse({ error: "Method Not Allowed — use POST" }, 405, 0);
    }
    const providerId = exchangeMatch[1].toLowerCase();
    const cfg = OAUTH_PROVIDERS[providerId];
    if (!cfg) return jsonResponse({ error: "Unknown OAuth provider" }, 404, 0);

    const clientId = env && env[cfg.clientIdEnv];
    const clientSecret = env && env[cfg.clientSecretEnv];
    if (!clientId || !clientSecret) {
      return jsonResponse({
        error: `${cfg.name} OAuth client secrets are not configured on api.goarxyz.com`,
        requiredSecrets: [cfg.clientIdEnv, cfg.clientSecretEnv]
      }, 503, 0);
    }

    const authHeader = request.headers.get("Authorization") || "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const user = await verifyFirebaseIdToken(idToken);
    if (!user) {
      return jsonResponse({ error: "Valid non-anonymous Firebase Auth token required." }, 401, 0);
    }

    let bodyObj = {};
    try {
      bodyObj = await request.json();
    } catch (_) {
      return jsonResponse({ error: "Invalid JSON request body." }, 400, 0);
    }
    const code = typeof bodyObj.code === "string" ? bodyObj.code.trim() : "";
    const rawState = typeof bodyObj.state === "string" ? bodyObj.state.trim() : "";
    if (!code || !rawState) {
      return jsonResponse({ error: "Missing required 'code' or 'state' field." }, 400, 0);
    }

    const stateObj = await verifyOAuthState(rawState, env, cfg);
    if (!stateObj || stateObj.provider !== providerId || stateObj.uid !== user.uid) {
      return jsonResponse({ error: "OAuth state verification failed or user mismatch." }, 403, 0);
    }

    const exchangeParams = {
      grant_type: "authorization_code",
      code,
      redirect_uri: `https://auth.goarxyz.com/oauth/${providerId}/callback`
    };
    if (stateObj.pkce) {
      const verifier = await unsealPkceVerifier(stateObj.pkce, env, cfg);
      if (verifier) exchangeParams.code_verifier = verifier;
    }

    const exchanged = await requestProviderToken(cfg, clientId, clientSecret, exchangeParams);
    if (!exchanged.ok) {
      return jsonResponse({ error: exchanged.error, provider: providerId }, exchanged.status || 400, 0);
    }

    return jsonResponse({
      connected: true,
      provider: providerId,
      providerName: cfg.name,
      accessToken: exchanged.accessToken,
      refreshToken: exchanged.refreshToken,
      tokenType: exchanged.tokenType,
      expiresIn: exchanged.expiresIn,
      scope: exchanged.scope,
      accountLabel: exchanged.accountLabel
    }, 200, 0);
  }

  // Hybrid OAuth Refresh Token Exchange (POST): silently refreshes expired access tokens server-side
  const refreshMatch = p.match(/^\/(?:api\/)?v1\/oauth\/([a-z0-9_-]+)\/refresh$/i);
  if (refreshMatch) {
    if (request.method !== "POST") {
      return jsonResponse({ error: "Method Not Allowed — use POST" }, 405, 0);
    }
    const providerId = refreshMatch[1].toLowerCase();
    const cfg = OAUTH_PROVIDERS[providerId];
    if (!cfg) return jsonResponse({ error: "Unknown OAuth provider" }, 404, 0);

    const clientId = env && env[cfg.clientIdEnv];
    const clientSecret = env && env[cfg.clientSecretEnv];
    if (!clientId || !clientSecret) {
      return jsonResponse({ error: `${cfg.name} OAuth client secrets are not configured.` }, 503, 0);
    }

    const authHeader = request.headers.get("Authorization") || "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const user = await verifyFirebaseIdToken(idToken);
    if (!user) {
      return jsonResponse({ error: "Valid non-anonymous Firebase Auth token required." }, 401, 0);
    }

    let bodyObj = {};
    try {
      bodyObj = await request.json();
    } catch (_) {
      return jsonResponse({ error: "Invalid JSON request body." }, 400, 0);
    }
    const refreshToken = typeof bodyObj.refreshToken === "string" ? bodyObj.refreshToken.trim() : "";
    if (!refreshToken) {
      return jsonResponse({ error: "Missing required 'refreshToken' field." }, 400, 0);
    }

    const refreshed = await requestProviderToken(cfg, clientId, clientSecret, {
      grant_type: "refresh_token",
      refresh_token: refreshToken
    });
    if (!refreshed.ok) {
      return jsonResponse({ error: refreshed.error, provider: providerId }, refreshed.status || 400, 0);
    }

    return jsonResponse({
      provider: providerId,
      accessToken: refreshed.accessToken,
      refreshToken: refreshed.refreshToken || refreshToken,
      tokenType: refreshed.tokenType,
      expiresIn: refreshed.expiresIn,
      scope: refreshed.scope
    }, 200, 0);
  }

  // Hybrid OAuth RFC 7009 Token Revocation (POST): revokes upstream OAuth tokens on disconnect/sign-out
  const revokeMatch = p.match(/^\/(?:api\/)?v1\/oauth\/([a-z0-9_-]+)\/revoke$/i);
  if (revokeMatch) {
    if (request.method !== "POST") {
      return jsonResponse({ error: "Method Not Allowed — use POST" }, 405, 0);
    }
    const providerId = revokeMatch[1].toLowerCase();
    const cfg = OAUTH_PROVIDERS[providerId];
    if (!cfg) return jsonResponse({ error: "Unknown OAuth provider" }, 404, 0);

    const authHeader = request.headers.get("Authorization") || "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const user = await verifyFirebaseIdToken(idToken);
    if (!user) {
      return jsonResponse({ error: "Valid non-anonymous Firebase Auth token required." }, 401, 0);
    }

    let bodyObj = {};
    try {
      bodyObj = await request.json();
    } catch (_) {
      return jsonResponse({ error: "Invalid JSON request body." }, 400, 0);
    }
    const tokenToRevoke = typeof bodyObj.token === "string" ? bodyObj.token.trim() : "";
    if (!tokenToRevoke) {
      return jsonResponse({ revoked: true, provider: providerId, providerRevoked: false, reason: "no_token_supplied" }, 200, 0);
    }

    if (!cfg.revokeUrl) {
      return jsonResponse({ revoked: true, provider: providerId, providerRevoked: false, reason: "provider_no_rfc7009_endpoint" }, 200, 0);
    }

    const clientId = (env && env[cfg.clientIdEnv]) || "";
    const clientSecret = (env && env[cfg.clientSecretEnv]) || "";
    const headers = { "Accept": "application/json", "User-Agent": "GoarStudio/2.2 (+https://goarxyz.com)" };
    let body;

    if (cfg.revokeStyle === "bearer_post") {
      headers["Authorization"] = `Bearer ${tokenToRevoke}`;
      headers["Content-Type"] = "application/x-www-form-urlencoded";
      body = "";
    } else if (cfg.revokeStyle === "basic_form_token") {
      if (!clientId || !clientSecret) {
        return jsonResponse({ revoked: true, provider: providerId, providerRevoked: false, reason: "client_not_configured" }, 200, 0);
      }
      headers["Authorization"] = "Basic " + btoa(`${clientId}:${clientSecret}`);
      headers["Content-Type"] = "application/x-www-form-urlencoded";
      body = new URLSearchParams({ token: tokenToRevoke }).toString();
    } else if (cfg.revokeStyle === "form_client") {
      if (!clientId || !clientSecret) {
        return jsonResponse({ revoked: true, provider: providerId, providerRevoked: false, reason: "client_not_configured" }, 200, 0);
      }
      headers["Content-Type"] = "application/x-www-form-urlencoded";
      body = new URLSearchParams({ token: tokenToRevoke, client_id: clientId, client_secret: clientSecret }).toString();
    } else if (cfg.revokeStyle === "tiktok_revoke") {
      if (!clientId || !clientSecret) {
        return jsonResponse({ revoked: true, provider: providerId, providerRevoked: false, reason: "client_not_configured" }, 200, 0);
      }
      headers["Content-Type"] = "application/x-www-form-urlencoded";
      body = new URLSearchParams({ token: tokenToRevoke, client_key: clientId, client_secret: clientSecret }).toString();
    } else {
      headers["Content-Type"] = "application/x-www-form-urlencoded";
      body = new URLSearchParams({ token: tokenToRevoke }).toString();
    }

    try {
      const revRes = await fetch(cfg.revokeUrl, { method: "POST", headers, body });
      return jsonResponse({
        revoked: true,
        provider: providerId,
        providerRevoked: revRes.ok,
        upstreamStatus: revRes.status
      }, 200, 0);
    } catch (_) {
      return jsonResponse({
        revoked: true,
        provider: providerId,
        providerRevoked: false,
        reason: "upstream_network_error"
      }, 200, 0);
    }
  }

  return null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    // 1. Dedicated Auth Subdomain (auth.goarxyz.com) — strictly Firebase Auth + OAuth callbacks
    if (host === "auth.goarxyz.com") {
      if (url.pathname.startsWith("/__/auth/") || url.pathname.startsWith("/__/firebase/")) {
        return proxyFirebaseAuth(request, url);
      }
      const oauthRes = await handleApiAuthAndOAuth(request, url, env);
      if (oauthRes) return oauthRes;
      return Response.redirect("https://goarxyz.com/", 302);
    }

    // Backwards-compatible auth proxy path on goarxyz.com during propagation
    if (url.pathname.startsWith("/__/auth/") || url.pathname.startsWith("/__/firebase/")) {
      return proxyFirebaseAuth(request, url);
    }

    // 2. Never expose internal /health endpoints publicly
    if (url.pathname === "/health" || url.pathname === "/v1/health" || url.pathname === "/api/v1/health") {
      return jsonResponse({ error: "Not Found" }, 404, 0);
    }

    // 3. Dedicated API Subdomain (api.goarxyz.com) — Catalog + Search + Auth Session + OAuth Broker
    if (host === "api.goarxyz.com") {
      const authApiRes = await handleApiAuthAndOAuth(request, url, env);
      if (authApiRes) return authApiRes;
    }

    let pathname = url.pathname;
    if (host === "api.goarxyz.com") {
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

    if (pathname === "/api/v1/search") {
      return handleEdgeSearch(request, url);
    }

    const isCover = pathname.startsWith("/api/v1/design-systems/covers/");
    const isApi = pathname.startsWith("/api/") || pathname === "/llms.txt" || pathname.startsWith("/_webmcp/");
    const isHtml = pathname === "/" || pathname.endsWith(".html") || !pathname.includes(".");
    const upstreamUrl = HOSTING_ORIGIN + pathname + url.search;

    const upstreamRes = await fetch(upstreamUrl, {
      method: request.method === "HEAD" ? "HEAD" : "GET",
      headers: {
        "Accept": request.headers.get("Accept") || "*/*",
        "Accept-Encoding": request.headers.get("Accept-Encoding") || "gzip, br"
      },
      cf: {
        cacheEverything: true,
        cacheTtlByStatus: isCover
          ? { "200-299": 604800, "404": 15 }
          : (isHtml ? { "200-299": 15, "404": 10 } : { "200-299": 300, "404": 10 })
      }
    });

    const headers = new Headers(upstreamRes.headers);
    headers.delete("X-Powered-By");
    headers.delete("x-powered-by");
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    if (isApi) {
      for (const [k, v] of Object.entries(CORS_HEADERS)) {
        headers.set(k, v);
      }
    }

    return new Response(upstreamRes.body, {
      status: upstreamRes.status,
      statusText: upstreamRes.statusText,
      headers
    });
  }
};
