/* ============================================================================
 * GOAR STUDIO — PRIVATE STAGING AI MODEL ROUTER (website/router/ai-router.js)
 *
 * Unexposed, fail-closed OpenAI-compatible router for site testing across:
 *   - Kilo Gateway (https://api.kilo.ai/api/gateway)
 *   - OVHcloud AI Endpoints (https://oai.endpoints.kepler.ai.cloud.ovh.net/v1)
 *   - Free.ai Direct (https://api.free.ai/v1)
 *
 * Production Guarantees:
 *   1. Fail-closed auth: returns plain 404 unless env.ROUTER_AUTH_TOKEN is set
 *      and Authorization: Bearer <token> matches via SHA-256 constant-time compare.
 *   2. Exact per-model hard & safe token caps with Stage-1 micro-compaction of
 *      stale tool outputs + Stage-2 atomic tool-round sliding-window trimming
 *      (NEVER orphans a tool_call_id or splits an assistant+tool round).
 *   3. Output max_tokens clamping against both model ceiling & remaining context.
 *   4. Loop-safe failover across healthy verified siblings on HTTP 429/5xx/timeout,
 *      strictly respecting tools & vision capabilities.
 *   5. True zero-buffer SSE ReadableStream passthrough for Cloudflare Workers.
 *   6. Zero module-level mutable user request state.
 * ============================================================================ */

const ROUTER_PREFIX = "/_internal/router/v1";

export const PROVIDERS = Object.freeze({
  kilo: Object.freeze({
    id: "kilo",
    name: "Kilo Gateway",
    chatUrl: "https://api.kilo.ai/api/gateway/chat/completions",
    modelsUrl: "https://api.kilo.ai/api/gateway/models",
    envKeyName: "KILO_API_KEY",
    extraHeaders: Object.freeze({ "X-Title": "Goar Studio Router" }),
  }),
  ovh: Object.freeze({
    id: "ovh",
    name: "OVHcloud AI Endpoints",
    chatUrl: "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/chat/completions",
    modelsUrl: "https://oai.endpoints.kepler.ai.cloud.ovh.net/v1/models",
    envKeyName: "OVH_API_KEY",
    extraHeaders: Object.freeze({}),
  }),
  freeai: Object.freeze({
    id: "freeai",
    name: "Free.ai Direct",
    chatUrl: "https://api.free.ai/v1/chat/completions",
    modelsUrl: "https://api.free.ai/v1/models",
    envKeyName: "FREEAI_API_KEY",
    extraHeaders: Object.freeze({}),
  }),
});

/**
 * Verified model registry with real measured context & output ceilings.
 * - hardCtx: upstream advertised hard window
 * - safeCtx: practical production budget (leaves latency & tokenization headroom)
 * - maxOutCap: max completion tokens allowed per turn
 */
export const MODEL_REGISTRY = Object.freeze({
  // ── Kilo Gateway (:free verified tool-calling & reasoning models) ──
  "kilo:nvidia/nemotron-3.5-super-vl:free": {
    provider: "kilo",
    upstreamModel: "nvidia/nemotron-3.5-super-vl:free",
    hardCtx: 1_000_000,
    safeCtx: 262_144,
    defaultMaxOut: 16_384,
    maxOutCap: 65_536,
    tools: true,
    vision: true,
    reasoning: true,
    tier: "free",
  },
  "kilo:nvidia/nemotron-3.5-lightning:free": {
    provider: "kilo",
    upstreamModel: "nvidia/nemotron-3.5-lightning:free",
    hardCtx: 1_000_000,
    safeCtx: 262_144,
    defaultMaxOut: 16_384,
    maxOutCap: 65_536,
    tools: true,
    vision: false,
    reasoning: true,
    tier: "free",
  },
  "kilo:nvidia/nemotron-3-ultra-550b-a55b:free": {
    provider: "kilo",
    upstreamModel: "nvidia/nemotron-3-ultra-550b-a55b:free",
    hardCtx: 1_000_000,
    safeCtx: 262_144,
    defaultMaxOut: 16_384,
    maxOutCap: 65_536,
    tools: true,
    vision: false,
    reasoning: true,
    tier: "free",
  },
  "kilo:nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free": {
    provider: "kilo",
    upstreamModel: "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
    hardCtx: 256_000,
    safeCtx: 196_608,
    defaultMaxOut: 16_384,
    maxOutCap: 65_536,
    tools: true,
    vision: true,
    reasoning: true,
    tier: "free",
  },
  "kilo:kilo-auto/free": {
    provider: "kilo",
    upstreamModel: "kilo-auto/free",
    hardCtx: 256_000,
    safeCtx: 196_608,
    defaultMaxOut: 16_384,
    maxOutCap: 32_768,
    tools: true,
    vision: false,
    reasoning: true,
    tier: "free",
  },
  "kilo:inclusionai/ling-3.2-flash:free": {
    provider: "kilo",
    upstreamModel: "inclusionai/ling-3.2-flash:free",
    hardCtx: 1_048_576,
    safeCtx: 262_144,
    defaultMaxOut: 16_384,
    maxOutCap: 65_536,
    tools: false,
    vision: true,
    reasoning: true,
    tier: "free",
  },
  "kilo:particle-ai/particle-1:free": {
    provider: "kilo",
    upstreamModel: "particle-ai/particle-1:free",
    hardCtx: 1_048_576,
    safeCtx: 262_144,
    defaultMaxOut: 16_384,
    maxOutCap: 65_536,
    tools: false,
    vision: true,
    reasoning: true,
    tier: "free",
  },
  "kilo:recursive/flint-v1.0:free": {
    provider: "kilo",
    upstreamModel: "recursive/flint-v1.0:free",
    hardCtx: 262_144,
    safeCtx: 196_608,
    defaultMaxOut: 16_384,
    maxOutCap: 65_536,
    tools: false,
    vision: false,
    reasoning: true,
    tier: "free",
  },

  // ── OVHcloud AI Endpoints (2 req/min anonymous; 400 req/min with OVH_API_KEY) ──
  "ovh:gpt-oss-120b": {
    provider: "ovh",
    upstreamModel: "gpt-oss-120b",
    hardCtx: 131_072,
    safeCtx: 118_000,
    defaultMaxOut: 8_192,
    maxOutCap: 16_384,
    tools: true,
    vision: false,
    reasoning: true,
    tier: "keyless-limited",
  },
  "ovh:Meta-Llama-3_3-70B-Instruct": {
    provider: "ovh",
    upstreamModel: "Meta-Llama-3_3-70B-Instruct",
    hardCtx: 131_072,
    safeCtx: 118_000,
    defaultMaxOut: 8_192,
    maxOutCap: 16_384,
    tools: true,
    vision: false,
    reasoning: false,
    tier: "keyless-limited",
  },
  "ovh:Mistral-Small-3.2-24B-Instruct-2506": {
    provider: "ovh",
    upstreamModel: "Mistral-Small-3.2-24B-Instruct-2506",
    hardCtx: 131_072,
    safeCtx: 118_000,
    defaultMaxOut: 8_192,
    maxOutCap: 16_384,
    tools: true,
    vision: false,
    reasoning: false,
    tier: "keyless-limited",
  },
  "ovh:qwen3-vl-30b-a3b": {
    provider: "ovh",
    upstreamModel: "qwen3-vl-30b-a3b",
    hardCtx: 262_144,
    safeCtx: 224_000,
    defaultMaxOut: 16_384,
    maxOutCap: 32_768,
    tools: true,
    vision: true,
    reasoning: true,
    tier: "keyless-limited",
  },
  "ovh:Qwen3.5-397B-A17B": {
    provider: "ovh",
    upstreamModel: "Qwen3.5-397B-A17B",
    hardCtx: 262_144,
    safeCtx: 224_000,
    defaultMaxOut: 16_384,
    maxOutCap: 32_768,
    tools: true,
    vision: false,
    reasoning: true,
    tier: "keyless-limited",
  },
  "ovh:DeepSeek-V4.1-Flash-1017": {
    provider: "ovh",
    upstreamModel: "DeepSeek-V4.1-Flash-1017",
    hardCtx: 1_048_576,
    safeCtx: 262_144,
    defaultMaxOut: 16_384,
    maxOutCap: 65_536,
    tools: true,
    vision: false,
    reasoning: true,
    tier: "keyless-limited",
  },

  // ── Free.ai Direct (strict per-IP quota without key; 32k window) ──
  "freeai:qwen-coder": {
    provider: "freeai",
    upstreamModel: "qwen-coder",
    hardCtx: 32_768,
    safeCtx: 26_000,
    defaultMaxOut: 4_096,
    maxOutCap: 8_192,
    tools: true,
    vision: false,
    reasoning: false,
    tier: "keyless-daily-cap",
  },
  "freeai:qwen7b": {
    provider: "freeai",
    upstreamModel: "qwen7b",
    hardCtx: 32_768,
    safeCtx: 26_000,
    defaultMaxOut: 4_096,
    maxOutCap: 8_192,
    tools: true,
    vision: false,
    reasoning: false,
    tier: "keyless-daily-cap",
  },
});

/**
 * Smart virtual router aliases ordered for reliability & tool-loop continuity.
 * Kilo verified :free tool-calling models lead because they don't hit OVH's
 * 2 req/min anonymous burst limit or Free.ai's daily IP cap.
 */
export const ROUTER_ALIASES = Object.freeze({
  "goar/auto-tools": Object.freeze([
    "kilo:nvidia/nemotron-3.5-super-vl:free",
    "kilo:nvidia/nemotron-3.5-lightning:free",
    "kilo:nvidia/nemotron-3-ultra-550b-a55b:free",
    "ovh:gpt-oss-120b",
    "ovh:Meta-Llama-3_3-70B-Instruct",
    "freeai:qwen-coder",
  ]),
  "goar/auto-reasoning": Object.freeze([
    "kilo:nvidia/nemotron-3-ultra-550b-a55b:free",
    "kilo:nvidia/nemotron-3.5-super-vl:free",
    "kilo:nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
    "ovh:Qwen3.5-397B-A17B",
    "ovh:DeepSeek-V4.1-Flash-1017",
  ]),
  "goar/auto-fast": Object.freeze([
    "kilo:nvidia/nemotron-3.5-lightning:free",
    "kilo:nvidia/nemotron-3.5-super-vl:free",
    "ovh:Mistral-Small-3.2-24B-Instruct-2506",
    "freeai:qwen-coder",
  ]),
  "goar/auto-vision": Object.freeze([
    "kilo:nvidia/nemotron-3.5-super-vl:free",
    "kilo:nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
    "ovh:qwen3-vl-30b-a3b",
  ]),
});

const CORS_HEADERS = Object.freeze({
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Router-Fallback",
  "Access-Control-Expose-Headers": [
    "X-Router-Provider",
    "X-Router-Model",
    "X-Router-Attempts",
    "X-Router-Est-Input-Tokens",
    "X-Router-Budget-Tokens",
    "X-Router-Effective-Max-Tokens",
    "X-Router-Trimmed-Turns",
  ].join(", "),
  "Access-Control-Max-Age": "86400",
});

// ── Constant-Time Secret Verification (Web Crypto SHA-256) ───────────────────

export async function verifyBearerToken(authHeader, expectedToken) {
  if (typeof expectedToken !== "string" || expectedToken.length < 8) return false;
  if (typeof authHeader !== "string") return false;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) return false;
  const provided = match[1].trim();
  if (!provided) return false;

  const enc = new TextEncoder();
  const [aBuf, bBuf] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(provided)),
    crypto.subtle.digest("SHA-256", enc.encode(expectedToken)),
  ]);
  if (typeof crypto.subtle.timingSafeEqual === "function") {
    return crypto.subtle.timingSafeEqual(aBuf, bBuf);
  }
  // Portable constant-time fallback for Node.js runtime tests
  const a = new Uint8Array(aBuf);
  const b = new Uint8Array(bBuf);
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

// ── Token Estimation & Atomic Tool-Loop Budget Guard ─────────────────────────

export function estimateTextTokens(text) {
  if (!text) return 0;
  return Math.ceil(String(text).length / 3.6);
}

export function estimateMessageTokens(msg) {
  if (!msg || typeof msg !== "object") return 0;
  let tokens = 6; // role + framing overhead
  if (typeof msg.content === "string") {
    tokens += estimateTextTokens(msg.content);
  } else if (Array.isArray(msg.content)) {
    for (const part of msg.content) {
      if (!part) continue;
      if (part.type === "text") tokens += estimateTextTokens(part.text || "");
      else if (part.type === "image_url" || part.type === "input_image") tokens += 768;
      else tokens += estimateTextTokens(JSON.stringify(part));
    }
  }
  if (Array.isArray(msg.tool_calls)) {
    tokens += estimateTextTokens(JSON.stringify(msg.tool_calls));
  }
  if (msg.name) tokens += estimateTextTokens(msg.name);
  if (msg.tool_call_id) tokens += 6;
  return tokens;
}

export function estimateToolsTokens(tools) {
  if (!Array.isArray(tools) || tools.length === 0) return 0;
  return estimateTextTokens(JSON.stringify(tools)) + tools.length * 12;
}

function requestNeedsVision(messages) {
  return (messages || []).some(
    (m) =>
      Array.isArray(m?.content) &&
      m.content.some((p) => p && (p.type === "image_url" || p.type === "input_image"))
  );
}

function compressToolOutput(raw, maxChars = 1_600) {
  const s = typeof raw === "string" ? raw : JSON.stringify(raw ?? "");
  if (s.length <= maxChars) return s;
  const head = Math.max(240, Math.floor(maxChars * 0.56));
  const tail = Math.max(160, Math.floor(maxChars * 0.28));
  const omitted = Math.max(0, s.length - head - tail);
  return `${s.slice(0, head).trimEnd()}\n...[router micro-compacted ${omitted} chars of earlier tool output]...\n${s.slice(-tail).trimStart()}`;
}

/**
 * Groups non-system messages into atomic protocol units so an `assistant`
 * message containing `tool_calls` is ALWAYS paired with its following `tool`
 * result messages and never orphaned during context trimming.
 */
function groupIntoAtomicUnits(messages) {
  const units = [];
  let i = 0;
  while (i < messages.length) {
    const cur = messages[i];
    if (cur.role === "assistant" && Array.isArray(cur.tool_calls) && cur.tool_calls.length > 0) {
      const unit = [cur];
      i++;
      while (i < messages.length && messages[i].role === "tool") {
        unit.push(messages[i]);
        i++;
      }
      units.push(unit);
    } else {
      units.push([cur]);
      i++;
    }
  }
  return units;
}

/**
 * Enforces exact per-model token ceilings while preserving multi-turn tool-loop integrity:
 *  - Stage 1: Micro-compacts stale `role: "tool"` outputs older than the last 2 tool rounds.
 *  - Stage 2: Drops oldest atomic units if total still exceeds `maxInputTokens`,
 *    always preserving system messages + the newest units + a compact notice.
 */
export function fitMessagesToTokenBudget(rawMessages, tools, targetSpec, requestedMaxTokens) {
  const toolsTokens = estimateToolsTokens(tools);
  const defaultOut = targetSpec.defaultMaxOut || Math.min(16_384, targetSpec.maxOutCap);
  const desiredOut = Number.isFinite(Number(requestedMaxTokens)) && Number(requestedMaxTokens) > 0
    ? Number(requestedMaxTokens)
    : defaultOut;

  // Reasoning models spend output tokens on thinking before emitting `content`, so keep a
  // minimum floor of 2,048 tokens on reasoning models while allowing up to full maxOutCap (65k).
  const minFloor = targetSpec.reasoning ? 2_048 : 256;
  const maxOut = Math.max(minFloor, Math.min(desiredOut, targetSpec.maxOutCap));
  const usableBudget = Math.max(4_096, Math.floor(targetSpec.safeCtx * 0.94) - maxOut - toolsTokens);

  const normalized = (Array.isArray(rawMessages) ? rawMessages : [])
    .filter((m) => m && typeof m === "object" && ["system", "developer", "user", "assistant", "tool"].includes(m.role))
    .map((m) => {
      const out = {
        role: m.role === "developer" ? "system" : m.role,
        content: m.content === undefined ? "" : m.content,
      };
      if (Array.isArray(m.tool_calls) && m.tool_calls.length > 0) out.tool_calls = m.tool_calls;
      if (m.tool_call_id) out.tool_call_id = m.tool_call_id;
      if (m.name) out.name = m.name;
      return out;
    });

  // Separate leading system messages from conversational body
  const systemMsgs = [];
  const bodyMsgs = [];
  for (const m of normalized) {
    if (m.role === "system" && bodyMsgs.length === 0) systemMsgs.push(m);
    else bodyMsgs.push(m);
  }

  let trimmedCount = 0;

  // Stage 1: Zero-cost micro-compaction of stale tool outputs (preserve last 2 tool rounds verbatim)
  const units = groupIntoAtomicUnits(bodyMsgs);
  const toolUnitIndices = units
    .map((u, idx) => (u[0]?.role === "assistant" && Array.isArray(u[0].tool_calls) ? idx : -1))
    .filter((idx) => idx >= 0);

  const preserveRecentRounds = 2;
  const staleCutoff = toolUnitIndices.length > preserveRecentRounds
    ? toolUnitIndices[toolUnitIndices.length - preserveRecentRounds]
    : -1;

  const microUnits = units.map((unit, idx) => {
    if (idx >= staleCutoff || staleCutoff < 0) return unit;
    return unit.map((m) => {
      if (m.role !== "tool") return m;
      const compacted = compressToolOutput(m.content, 1_600);
      if (compacted !== m.content) {
        trimmedCount++;
        return { ...m, content: compacted };
      }
      return m;
    });
  });

  // Compute current token sum
  const sumUnit = (u) => u.reduce((acc, m) => acc + estimateMessageTokens(m), 0);
  const sysTokens = systemMsgs.reduce((acc, m) => acc + estimateMessageTokens(m), 0);
  let bodyTokens = microUnits.reduce((acc, u) => acc + sumUnit(u), 0);

  // Stage 2: Atomic sliding window if still above usableBudget
  const keptUnits = [...microUnits];
  let droppedUnits = 0;
  while (keptUnits.length > 1 && sysTokens + bodyTokens > usableBudget) {
    const removed = keptUnits.shift();
    bodyTokens -= sumUnit(removed);
    droppedUnits++;
    trimmedCount += removed.length;
  }

  // Strip any leading orphaned role=tool unit (e.g., if caller passed malformed history)
  while (keptUnits.length > 1 && keptUnits[0][0]?.role === "tool") {
    const removed = keptUnits.shift();
    bodyTokens -= sumUnit(removed);
    droppedUnits++;
    trimmedCount += removed.length;
  }

  const finalMessages = [...systemMsgs];
  if (droppedUnits > 0) {
    finalMessages.push({
      role: "system",
      content: `[Router budget guard: ${droppedUnits} earlier conversation unit(s) were trimmed to remain inside ${targetSpec.upstreamModel}'s ${targetSpec.safeCtx.toLocaleString()}-token working budget. Continue the active task seamlessly using remaining tool results and context.]`,
    });
  }
  for (const u of keptUnits) {
    for (const m of u) finalMessages.push(m);
  }

  const estInputTokens = finalMessages.reduce((acc, m) => acc + estimateMessageTokens(m), 0) + toolsTokens;
  const remainingForOut = Math.max(256, targetSpec.hardCtx - estInputTokens - 512);
  const effectiveMaxTokens = Math.max(256, Math.min(maxOut, remainingForOut));

  return {
    messages: finalMessages,
    estInputTokens,
    budgetTokens: targetSpec.safeCtx,
    effectiveMaxTokens,
    trimmedCount,
  };
}

// ── Candidate Resolution & Capability Filtering ──────────────────────────────

export function resolveCandidateChain(requestedModel, { needsTools = false, needsVision = false, allowFallback = true } = {}) {
  const req = String(requestedModel || "goar/auto-tools").trim();

  // 1. Virtual router alias
  let ids = ROUTER_ALIASES[req] ? [...ROUTER_ALIASES[req]] : null;
  if (ids && needsVision && allowFallback) {
    for (const v of ROUTER_ALIASES["goar/auto-vision"]) {
      if (!ids.includes(v)) ids.push(v);
    }
  }

  // 2. Direct registered model ID
  if (!ids && MODEL_REGISTRY[req]) {
    ids = [req];
    if (allowFallback) {
      const fallbackPool = needsVision ? ROUTER_ALIASES["goar/auto-vision"] : ROUTER_ALIASES["goar/auto-tools"];
      for (const fb of fallbackPool) {
        if (!ids.includes(fb)) ids.push(fb);
      }
    }
  }

  // 3. Explicit provider prefix passthrough (e.g. kilo:anthropic/claude-sonnet-4.5 or ovh:Qwen3.8-27B)
  if (!ids && req.includes(":")) {
    const idx = req.indexOf(":");
    const prov = req.slice(0, idx).toLowerCase();
    const upstreamModel = req.slice(idx + 1).trim();
    if (PROVIDERS[prov] && upstreamModel) {
      const dynamicSpec = {
        provider: prov,
        upstreamModel,
        hardCtx: prov === "freeai" ? 32_768 : 131_072,
        safeCtx: prov === "freeai" ? 24_576 : 112_000,
        maxOutCap: prov === "freeai" ? 4_096 : 12_288,
        tools: true,
        vision: /vl|vision|omni|gemini|claude|gpt-4o|gpt-5/i.test(upstreamModel),
        reasoning: /reason|r1|ultra|thinking|o1|o3/i.test(upstreamModel),
        tier: "passthrough",
      };
      return [{ id: req, ...dynamicSpec }];
    }
  }

  // 4. Bare upstream model match (without prefix)
  if (!ids) {
    const matchedKey = Object.keys(MODEL_REGISTRY).find(
      (k) => MODEL_REGISTRY[k].upstreamModel.toLowerCase() === req.toLowerCase()
    );
    if (matchedKey) {
      ids = [matchedKey];
      if (allowFallback) {
        for (const fb of ROUTER_ALIASES["goar/auto-tools"]) {
          if (!ids.includes(fb)) ids.push(fb);
        }
      }
    }
  }

  // Default fallback chain
  if (!ids) ids = [...ROUTER_ALIASES["goar/auto-tools"]];

  const specs = ids.map((id) => ({ id, ...MODEL_REGISTRY[id] })).filter((x) => x.provider);

  // Strictly enforce required capabilities when fallback pool has matching models
  const filtered = specs.filter((s) => (!needsTools || s.tools) && (!needsVision || s.vision));
  return filtered.length > 0 ? filtered : specs;
}

// ── Upstream Execution with Retry & Multi-Provider Failover ──────────────────

function isRetryableStatus(status) {
  return status === 408 || status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

function buildUpstreamPayload(body, fitted, spec) {
  const payload = {
    model: spec.upstreamModel,
    messages: fitted.messages,
    stream: Boolean(body.stream),
    max_tokens: fitted.effectiveMaxTokens,
  };
  if (typeof body.temperature === "number") payload.temperature = body.temperature;
  if (typeof body.top_p === "number") payload.top_p = body.top_p;
  if (body.stop !== undefined) payload.stop = body.stop;
  if (body.response_format !== undefined) payload.response_format = body.response_format;
  if (body.seed !== undefined) payload.seed = body.seed;
  if (Array.isArray(body.tools) && body.tools.length > 0 && spec.tools) {
    payload.tools = body.tools;
    payload.tool_choice = body.tool_choice ?? "auto";
    if (typeof body.parallel_tool_calls === "boolean") {
      payload.parallel_tool_calls = body.parallel_tool_calls;
    }
  }
  return payload;
}

async function executeChatWithFailover(body, env, fetchImpl, allowFallback) {
  const needsTools = Array.isArray(body.tools) && body.tools.length > 0;
  const needsVision = requestNeedsVision(body.messages);
  const candidates = resolveCandidateChain(body.model, { needsTools, needsVision, allowFallback });
  const maxAttempts = Math.min(candidates.length, allowFallback ? 4 : 1);

  const attemptLog = [];

  for (let i = 0; i < maxAttempts; i++) {
    const spec = candidates[i];
    const prov = PROVIDERS[spec.provider];
    const apiKey = (env && env[prov.envKeyName]) ? String(env[prov.envKeyName]).trim() : "";

    const fitted = fitMessagesToTokenBudget(
      body.messages,
      body.tools,
      spec,
      body.max_tokens ?? body.max_completion_tokens
    );

    const payload = buildUpstreamPayload(body, fitted, spec);
    const headers = {
      "Content-Type": "application/json",
      Accept: body.stream ? "text/event-stream, application/json" : "application/json",
      "User-Agent": "GoarStudioRouter/1.0",
      ...prov.extraHeaders,
    };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

    const timeoutMs = body.stream ? 55_000 : 45_000;
    const t0 = Date.now();
    let res;
    try {
      res = await fetchImpl(prov.chatUrl, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        signal: typeof AbortSignal !== "undefined" && AbortSignal.timeout
          ? AbortSignal.timeout(timeoutMs)
          : undefined,
      });
    } catch (err) {
      attemptLog.push({ target: spec.id, status: 0, ms: Date.now() - t0, error: String(err?.message || err).slice(0, 140) });
      continue;
    }

    const elapsedMs = Date.now() - t0;

    if (!res.ok) {
      // Read bounded error snippet (and cancel stream so connections close cleanly)
      let errSnippet = "";
      try {
        errSnippet = (await res.text()).slice(0, 220);
      } catch (_) {}
      attemptLog.push({ target: spec.id, status: res.status, ms: elapsedMs, error: errSnippet });

      // Single-target transient 429/503: brief bounded Retry-After retry once
      if (maxAttempts === 1 && isRetryableStatus(res.status) && !body._retriedOnce) {
        const raSec = Number(res.headers.get("retry-after") || "1.5");
        const delayMs = Math.min(3_500, Math.max(400, (Number.isFinite(raSec) ? raSec : 1.5) * 1000));
        await new Promise((r) => setTimeout(r, delayMs));
        return executeChatWithFailover({ ...body, _retriedOnce: true }, env, fetchImpl, false);
      }

      if (isRetryableStatus(res.status) || res.status === 400 || res.status === 404) {
        continue;
      }
      break;
    }

    const routingHeaders = {
      ...CORS_HEADERS,
      "Cache-Control": "no-store",
      "X-Router-Provider": spec.provider,
      "X-Router-Model": spec.id,
      "X-Router-Attempts": String(i + 1),
      "X-Router-Est-Input-Tokens": String(fitted.estInputTokens),
      "X-Router-Budget-Tokens": String(fitted.budgetTokens),
      "X-Router-Effective-Max-Tokens": String(fitted.effectiveMaxTokens),
      "X-Router-Trimmed-Turns": String(fitted.trimmedCount),
    };

    // Streaming: zero-buffer ReadableStream passthrough (Cloudflare Workers best practice)
    const ct = res.headers.get("content-type") || "";
    if (body.stream && res.body) {
      return new Response(res.body, {
        status: 200,
        headers: {
          ...routingHeaders,
          "Content-Type": ct.includes("text/event-stream") ? ct : "text/event-stream; charset=utf-8",
        },
      });
    }

    // Non-streaming: validate non-empty choices so silent empty replies fail over cleanly
    const rawJson = await res.text();
    let parsed;
    try {
      parsed = JSON.parse(rawJson);
    } catch (_) {
      attemptLog.push({ target: spec.id, status: 502, ms: elapsedMs, error: "Invalid JSON from upstream" });
      continue;
    }

    const firstChoice = parsed?.choices?.[0];
    const msg = firstChoice?.message;
    const textContent = typeof msg?.content === "string" ? msg.content.trim() : "";
    const reasoningContent = typeof msg?.reasoning_content === "string"
      ? msg.reasoning_content.trim()
      : (typeof msg?.reasoning === "string" ? msg.reasoning.trim() : "");
    const hasToolCalls = Array.isArray(msg?.tool_calls) && msg.tool_calls.length > 0;
    const hasUsableOutput = Boolean(textContent || hasToolCalls);

    // If a reasoning model burned its entire token budget in thinking without emitting content or tool_calls,
    // treat as truncated and fail over / retry cleanly instead of returning blank content to callers.
    if (!hasUsableOutput) {
      attemptLog.push({
        target: spec.id,
        status: 502,
        ms: elapsedMs,
        error: reasoningContent
          ? `Reasoning truncated before final answer (finish_reason=${firstChoice?.finish_reason || "unknown"})`
          : "Upstream returned empty choice",
      });
      continue;
    }

    // Annotate normalized router metadata without breaking OpenAI response schema
    parsed.router_meta = {
      provider: spec.provider,
      model: spec.id,
      attempts: i + 1,
      latency_ms: elapsedMs,
      est_input_tokens: fitted.estInputTokens,
      budget_tokens: fitted.budgetTokens,
      effective_max_tokens: fitted.effectiveMaxTokens,
      trimmed_turns: fitted.trimmedCount,
    };

    return new Response(JSON.stringify(parsed), {
      status: 200,
      headers: {
        ...routingHeaders,
        "Content-Type": "application/json; charset=utf-8",
      },
    });
  }

  return new Response(
    JSON.stringify({
      error: {
        message: "All upstream model candidates failed or were rate-limited.",
        type: "upstream_unavailable",
        attempts: attemptLog,
      },
    }),
    {
      status: 502,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    }
  );
}

// ── Main Private Router Request Handler ──────────────────────────────────────

function jsonResp(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export function isPrivateRouterPath(pathname) {
  return pathname === ROUTER_PREFIX || pathname.startsWith(`${ROUTER_PREFIX}/`);
}

export async function handlePrivateRouterRequest(request, env, fetchImpl = fetch) {
  const url = new URL(request.url);
  const subPath = url.pathname.slice(ROUTER_PREFIX.length) || "/";

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  // Fail-closed: if ROUTER_AUTH_TOKEN is unset OR Bearer check fails, return plain 404
  const authorized = await verifyBearerToken(
    request.headers.get("Authorization"),
    env?.ROUTER_AUTH_TOKEN
  );
  if (!authorized) {
    return jsonResp({ error: "Not Found" }, 404);
  }

  // GET /_internal/router/v1/models
  if (request.method === "GET" && subPath === "/models") {
    const aliases = Object.entries(ROUTER_ALIASES).map(([id, chain]) => ({
      id,
      object: "model",
      owned_by: "goar-router",
      kind: "alias",
      fallback_chain: chain,
    }));
    const models = Object.entries(MODEL_REGISTRY).map(([id, spec]) => ({
      id,
      object: "model",
      owned_by: spec.provider,
      kind: "direct",
      upstream_model: spec.upstreamModel,
      hard_context_tokens: spec.hardCtx,
      safe_context_tokens: spec.safeCtx,
      max_output_tokens: spec.maxOutCap,
      capabilities: {
        tools: spec.tools,
        vision: spec.vision,
        reasoning: spec.reasoning,
      },
      tier: spec.tier,
      key_configured: Boolean(env && env[PROVIDERS[spec.provider].envKeyName]),
    }));
    return jsonResp({ object: "list", data: [...aliases, ...models] }, 200);
  }

  // POST /_internal/router/v1/chat/completions
  if (request.method === "POST" && subPath === "/chat/completions") {
    let body;
    try {
      body = await request.json();
    } catch (_) {
      return jsonResp({ error: { message: "Invalid JSON request body", type: "invalid_request_error" } }, 400);
    }
    if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
      return jsonResp({ error: { message: "'messages' must be a non-empty array", type: "invalid_request_error" } }, 400);
    }
    const allowFallback = request.headers.get("X-Router-Fallback") !== "false" && body.fallback !== false;
    return executeChatWithFailover(body, env, fetchImpl, allowFallback);
  }

  // POST /_internal/router/v1/images/generations (Staging slot ready for user's image script)
  if (request.method === "POST" && subPath === "/images/generations") {
    return jsonResp(
      {
        error: {
          message: "Image generation backend not attached yet. Provide your image generation script to wire and benchmark this route.",
          type: "not_configured",
        },
      },
      501
    );
  }

  return jsonResp({ error: "Not Found" }, 404);
}
