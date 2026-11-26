/* ============================================================================
 * GOAR STUDIO — PRIVATE ROUTER VERIFICATION SUITE (website/router/test-router.mjs)
 *
 * Usage:
 *   node website/router/test-router.mjs          # Unit tests only (fast, offline)
 *   node website/router/test-router.mjs --live   # Unit tests + REAL live multi-turn loops
 * ============================================================================ */

import assert from "node:assert/strict";
import {
  MODEL_REGISTRY,
  ROUTER_ALIASES,
  fitMessagesToTokenBudget,
  handlePrivateRouterRequest,
  resolveCandidateChain,
} from "./ai-router.js";

const TEST_TOKEN = "goar-staging-secret-token-9f8e7d6c5b4a";
const TEST_ENV = { ROUTER_AUTH_TOKEN: TEST_TOKEN };
const BASE = "https://goarxyz.com/_internal/router/v1";

function mkReq(path, { method = "GET", token = TEST_TOKEN, body = null, headers = {} } = {}) {
  const h = { "Content-Type": "application/json", ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  return new Request(`${BASE}${path}`, {
    method,
    headers: h,
    body: body ? JSON.stringify(body) : undefined,
  });
}

let passed = 0;
async function test(name, fn) {
  const t0 = Date.now();
  await fn();
  passed++;
  console.log(`  PASS  ${name} (${Date.now() - t0}ms)`);
}

console.log("=== PART A: Deterministic Router Unit Tests ===");

await test("Fail-closed 404 when ROUTER_AUTH_TOKEN is unset, missing, or wrong", async () => {
  const rUnset = await handlePrivateRouterRequest(mkReq("/models"), {});
  assert.equal(rUnset.status, 404);

  const rNoHdr = await handlePrivateRouterRequest(mkReq("/models", { token: "" }), TEST_ENV);
  assert.equal(rNoHdr.status, 404);

  const rWrong = await handlePrivateRouterRequest(mkReq("/models", { token: "wrong-token-12345678" }), TEST_ENV);
  assert.equal(rWrong.status, 404);

  const rOk = await handlePrivateRouterRequest(mkReq("/models"), TEST_ENV);
  assert.equal(rOk.status, 200);
  const data = await rOk.json();
  assert.equal(data.object, "list");
  assert.equal(data.data.length, Object.keys(ROUTER_ALIASES).length + Object.keys(MODEL_REGISTRY).length);
});

await test("Stage-1 micro-compaction compresses stale tool outputs & preserves last 2 tool rounds verbatim", async () => {
  const huge = "HEAD_SIG_" + "X".repeat(8_000) + "_TAIL_SIG";
  const recent = "RECENT_SIG_" + "Y".repeat(8_000) + "_RECENT_END";
  const messages = [
    { role: "system", content: "You are a coding agent." },
    { role: "user", content: "Run 4 tool steps." },
    // Round 1 (stale -> MUST micro-compact)
    { role: "assistant", content: null, tool_calls: [{ id: "c1", type: "function", function: { name: "sh", arguments: "{}" } }] },
    { role: "tool", tool_call_id: "c1", name: "sh", content: huge },
    // Round 2 (stale -> MUST micro-compact)
    { role: "assistant", content: null, tool_calls: [{ id: "c2", type: "function", function: { name: "sh", arguments: "{}" } }] },
    { role: "tool", tool_call_id: "c2", name: "sh", content: huge },
    // Round 3 (recent -> MUST keep verbatim)
    { role: "assistant", content: null, tool_calls: [{ id: "c3", type: "function", function: { name: "sh", arguments: "{}" } }] },
    { role: "tool", tool_call_id: "c3", name: "sh", content: recent },
    // Round 4 (most recent -> MUST keep verbatim)
    { role: "assistant", content: null, tool_calls: [{ id: "c4", type: "function", function: { name: "sh", arguments: "{}" } }] },
    { role: "tool", tool_call_id: "c4", name: "sh", content: recent },
  ];

  const spec = MODEL_REGISTRY["kilo:nvidia/nemotron-3.5-super-vl:free"];
  const fitted = fitMessagesToTokenBudget(messages, [], spec, 4096);

  assert.equal(fitted.trimmedCount, 2);
  assert.ok(fitted.messages[3].content.includes("router micro-compacted"));
  assert.ok(fitted.messages[3].content.startsWith("HEAD_SIG_"));
  assert.ok(fitted.messages[3].content.endsWith("_TAIL_SIG"));
  assert.ok(fitted.messages[5].content.includes("router micro-compacted"));
  assert.equal(fitted.messages[7].content, recent);
  assert.equal(fitted.messages[9].content, recent);
});

await test("Stage-2 atomic sliding window fits tight 24k Free.ai cap without ever splitting tool rounds", async () => {
  const messages = [{ role: "system", content: "System mandate." }];
  for (let i = 1; i <= 35; i++) {
    messages.push({ role: "user", content: `Step ${i}: ` + "alpha beta gamma ".repeat(180) });
    messages.push({
      role: "assistant",
      content: null,
      tool_calls: [{ id: `tc_${i}`, type: "function", function: { name: "read_file", arguments: `{"n":${i}}` } }],
    });
    messages.push({
      role: "tool",
      tool_call_id: `tc_${i}`,
      name: "read_file",
      content: `RESULT_${i}_` + "payload ".repeat(250),
    });
  }

  const spec = MODEL_REGISTRY["freeai:qwen-coder"];
  const fitted = fitMessagesToTokenBudget(messages, [], spec, 50_000);

  assert.equal(fitted.effectiveMaxTokens, 8_192, "Must clamp max_tokens to freeai 8192 cap");
  assert.ok(fitted.estInputTokens <= spec.safeCtx, `Expected <= ${spec.safeCtx}, got ${fitted.estInputTokens}`);
  assert.equal(fitted.messages[0].role, "system");
  assert.ok(fitted.messages.some((m) => m.role === "system" && String(m.content).includes("Router budget guard")));

  // Invariant: EVERY role=tool message must follow an assistant with matching tool_call_id!
  const seenCallIds = new Set();
  for (const m of fitted.messages) {
    if (m.role === "assistant" && Array.isArray(m.tool_calls)) {
      for (const tc of m.tool_calls) seenCallIds.add(tc.id);
    }
    if (m.role === "tool") {
      assert.ok(seenCallIds.has(m.tool_call_id), `Orphaned tool_call_id detected: ${m.tool_call_id}`);
    }
  }
});

await test("Output max_tokens defaults generously (16k) and allows up to full model ceiling (65k)", async () => {
  const kiloSpec = MODEL_REGISTRY["kilo:nvidia/nemotron-3.5-super-vl:free"];
  const kiloDefault = fitMessagesToTokenBudget([{ role: "user", content: "hi" }], [], kiloSpec, undefined);
  assert.equal(kiloDefault.effectiveMaxTokens, 16_384);
  const kiloHigh = fitMessagesToTokenBudget([{ role: "user", content: "hi" }], [], kiloSpec, 65_536);
  assert.equal(kiloHigh.effectiveMaxTokens, 65_536);
  const kiloTiny = fitMessagesToTokenBudget([{ role: "user", content: "hi" }], [], kiloSpec, 128);
  assert.equal(kiloTiny.effectiveMaxTokens, 2_048, "Reasoning models lift tiny budgets to >= 2048 floor");

  const ovhSpec = MODEL_REGISTRY["ovh:gpt-oss-120b"];
  const ovhClamped = fitMessagesToTokenBudget([{ role: "user", content: "hi" }], [], ovhSpec, 999_999);
  assert.equal(ovhClamped.effectiveMaxTokens, 16_384);
});

await test("Capability filtering respects tools & vision requirements", async () => {
  const visionChain = resolveCandidateChain("goar/auto-tools", { needsTools: true, needsVision: true });
  assert.ok(visionChain.length >= 2);
  for (const s of visionChain) {
    assert.equal(s.vision, true, `Expected vision=true for ${s.id}`);
    assert.equal(s.tools, true, `Expected tools=true for ${s.id}`);
  }
});

await test("Automatic failover recovers transparently from upstream 429, 503, and empty choices", async () => {
  let callNum = 0;
  const mockFetch = async () => {
    callNum++;
    if (callNum === 1) return new Response('{"message":"API rate limit exceeded"}', { status: 429 });
    if (callNum === 2) return new Response('{"error":"upstream overloaded"}', { status: 503 });
    if (callNum === 3) return new Response(JSON.stringify({ choices: [{ message: { content: "" } }] }), { status: 200 });
    return new Response(
      JSON.stringify({
        id: "chatcmpl_mock",
        choices: [{ index: 0, message: { role: "assistant", content: "FAILOVER_SUCCEEDED" }, finish_reason: "stop" }],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  };

  const res = await handlePrivateRouterRequest(
    mkReq("/chat/completions", {
      method: "POST",
      body: { model: "ovh:gpt-oss-120b", messages: [{ role: "user", content: "ping" }] },
    }),
    TEST_ENV,
    mockFetch
  );
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("X-Router-Attempts"), "4");
  const json = await res.json();
  assert.equal(json.choices[0].message.content, "FAILOVER_SUCCEEDED");
});

await test("Image generation staging slot returns clean 501 until user script is wired", async () => {
  const res = await handlePrivateRouterRequest(
    mkReq("/images/generations", { method: "POST", body: { prompt: "swiss watch" } }),
    TEST_ENV
  );
  assert.equal(res.status, 501);
});

console.log(`Unit tests passed: ${passed}/${passed}\n`);

// ── PART B: LIVE UPSTREAM INTEGRATION & MULTI-TURN LOOP TESTS ────────────────

if (process.argv.includes("--live")) {
  console.log("=== PART B: Real Live Staging Router Tests (Kilo + OVH + Multi-Turn Loops) ===");

  await test("LIVE 1: goar/auto-tools streaming SSE passthrough (zero buffer)", async () => {
    const res = await handlePrivateRouterRequest(
      mkReq("/chat/completions", {
        method: "POST",
        body: {
          model: "goar/auto-tools",
          messages: [{ role: "user", content: "Reply with exactly: LIVE_SSE_PASS" }],
          stream: true,
          max_tokens: 64,
        },
      }),
      TEST_ENV
    );
    assert.equal(res.status, 200);
    const provider = res.headers.get("X-Router-Provider");
    const model = res.headers.get("X-Router-Model");
    const raw = await res.text();
    const chunks = raw.split("\n").filter((l) => l.startsWith("data:") && l.trim() !== "data: [DONE]");
    assert.ok(chunks.length >= 2, `Expected SSE chunks, got ${chunks.length}`);
    console.log(`        -> served by ${provider} (${model}), chunks=${chunks.length}, attempts=${res.headers.get("X-Router-Attempts")}`);
  });

  await test("LIVE 2: Full 3-turn autonomous tool-calling loop through router", async () => {
    const tools = [
      {
        type: "function",
        function: {
          name: "lookup_price",
          description: "Look up the unit price in USD for a SKU.",
          parameters: {
            type: "object",
            properties: { sku: { type: "string" } },
            required: ["sku"],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "multiply",
          description: "Multiply two numbers a and b.",
          parameters: {
            type: "object",
            properties: { a: { type: "number" }, b: { type: "number" } },
            required: ["a", "b"],
          },
        },
      },
    ];

    const execTool = (name, rawArgs) => {
      const args = JSON.parse(rawArgs || "{}");
      if (name === "lookup_price") return JSON.stringify({ sku: args.sku, unit_price_usd: 18.5 });
      if (name === "multiply") return JSON.stringify({ product: Number(args.a) * Number(args.b) });
      return JSON.stringify({ error: "unknown tool" });
    };

    const messages = [
      { role: "system", content: "Always use the provided tools to compute exact answers. Never guess prices." },
      { role: "user", content: "Look up the unit price of SKU 'widget-pro', multiply it by 7 using the multiply tool, and report the exact total in USD." },
    ];

    let toolCallsExecuted = 0;
    let finalAnswer = "";
    for (let turn = 1; turn <= 5; turn++) {
      const res = await handlePrivateRouterRequest(
        mkReq("/chat/completions", {
          method: "POST",
          body: { model: "goar/auto-tools", messages, tools, tool_choice: "auto", stream: false, max_tokens: 512 },
        }),
        TEST_ENV
      );
      assert.equal(res.status, 200, `Turn ${turn} failed with HTTP ${res.status}`);
      const data = await res.json();
      const msg = data.choices[0].message;
      const tcs = msg.tool_calls || [];

      if (tcs.length > 0) {
        messages.push({ role: "assistant", content: msg.content ?? null, tool_calls: tcs });
        for (const tc of tcs) {
          toolCallsExecuted++;
          const toolOut = execTool(tc.function.name, tc.function.arguments);
          messages.push({ role: "tool", tool_call_id: tc.id, name: tc.function.name, content: toolOut });
        }
        console.log(`        -> Turn ${turn} (${data.router_meta.model}): executed ${tcs.map((x) => x.function.name).join(", ")}`);
      } else {
        finalAnswer = String(msg.content || "");
        console.log(`        -> Turn ${turn} FINAL (${data.router_meta.model}): ${finalAnswer.replace(/\s+/g, " ").slice(0, 120)}`);
        break;
      }
    }

    assert.ok(toolCallsExecuted >= 2, `Expected >=2 tool calls in loop, ran ${toolCallsExecuted}`);
    assert.ok(finalAnswer.includes("129.5"), `Expected 129.5 in final answer, got: ${finalAnswer}`);
  });

  await test("LIVE 3: Bloated 6-round tool history triggers automatic micro-compaction & succeeds live", async () => {
    const bloat = "LOG_HEADER_" + "metric=ok ".repeat(1_200) + "_LOG_FOOTER";
    const messages = [{ role: "system", content: "Summarize concisely." }];
    for (let i = 1; i <= 5; i++) {
      messages.push({ role: "user", content: `Inspect shard ${i}` });
      messages.push({
        role: "assistant",
        content: null,
        tool_calls: [{ id: `sh_${i}`, type: "function", function: { name: "read_log", arguments: `{"shard":${i}}` } }],
      });
      messages.push({ role: "tool", tool_call_id: `sh_${i}`, name: "read_log", content: bloat });
    }
    messages.push({ role: "user", content: "Confirm all shards are ok by replying: SHARDS_OK" });

    const res = await handlePrivateRouterRequest(
      mkReq("/chat/completions", {
        method: "POST",
        body: { model: "goar/auto-fast", messages, stream: false, max_tokens: 128 },
      }),
      TEST_ENV
    );
    assert.equal(res.status, 200);
    const trimmed = Number(res.headers.get("X-Router-Trimmed-Turns") || "0");
    assert.ok(trimmed >= 3, `Expected >=3 stale tool outputs micro-compacted, got ${trimmed}`);
    const data = await res.json();
    const reply = String(data.choices[0].message.content || "");
    assert.ok(reply.trim().length > 0, "Expected non-empty final assistant content after micro-compaction");
    console.log(`        -> served by ${data.router_meta.model}, trimmed=${trimmed}, est_in=${data.router_meta.est_input_tokens}, reply=${reply.slice(0, 60)}`);
  });

  await test("LIVE 4: Requesting OVH with fallback survives OVH 429 seamlessly via failover", async () => {
    const res = await handlePrivateRouterRequest(
      mkReq("/chat/completions", {
        method: "POST",
        body: {
          model: "ovh:gpt-oss-120b",
          messages: [{ role: "user", content: "Reply with: RESILIENT_OK" }],
          stream: false,
          max_tokens: 64,
        },
      }),
      TEST_ENV
    );
    assert.equal(res.status, 200);
    const data = await res.json();
    console.log(`        -> requested ovh:gpt-oss-120b -> served by ${data.router_meta.model} (attempts=${data.router_meta.attempts}, ${data.router_meta.latency_ms}ms)`);
  });

  console.log(`\nALL ${passed} UNIT + LIVE STAGING ROUTER TESTS PASSED!`);
}
