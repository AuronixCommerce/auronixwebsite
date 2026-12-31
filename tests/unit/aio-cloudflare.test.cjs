// node --test tests/unit/aio-cloudflare.test.cjs uses only synthetic traffic.
const test = require("node:test"),
  assert = require("node:assert/strict");
const ts = require("typescript"),
  fs = require("node:fs"),
  path = require("node:path");
const root = path.resolve(__dirname, "../.."),
  modules = new Map();
let ledger, calls, queue;
const db = {
  ref: () => ({
    transaction: async (fn) => {
      const next = fn(ledger);
      if (next !== undefined) ledger = next;
      return { committed: next !== undefined };
    },
  }),
};
function load(file) {
  if (modules.has(file)) return modules.get(file);
  if (file === root + "/lib/firebase-admin") return { adminDb: db };
  if (file === root + "/lib/developers/server")
    return { DeveloperError: Error };
  const code = ts.transpileModule(fs.readFileSync(file + ".ts", "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const exports = {};
  modules.set(file, exports);
  const local = (id) =>
    id.startsWith("@/")
      ? load(path.join(root, id.slice(2)))
      : id.startsWith(".")
        ? load(path.resolve(path.dirname(file), id))
        : require(id);
  new Function("require", "exports", code)(local, exports);
  return exports;
}
const { createAioProvider } = load(root + "/lib/aio/provider");
const { CF_MODEL, reserveDaily, cloudflareReady } = load(
  root + "/lib/aio/cloudflare",
);
const { complete } = load(root + "/lib/developers/provider");
const input = {
  messages: [
    { role: "system", content: "AIO identity and tool instructions" },
    { role: "user", content: "السلام علیکم" },
    { role: "assistant", content: "Hello" },
    { role: "user", content: "Roman Urdu mein samjhao" },
  ],
  maxTokens: 800,
  temperature: 0.2,
  inputBound: 2000,
};
const ok = (text = "OK") =>
  Response.json({
    choices: [{ message: { content: text }, finish_reason: "stop" }],
    usage: { prompt_tokens: 30, completion_tokens: 2 },
  });
const fail = (status, message = "unavailable") =>
  Response.json({ error: { message } }, { status });
const sse = (...items) =>
  new Response(
    items.map((p) => "data: " + JSON.stringify(p) + "\n\n").join("") +
      "data: [DONE]\n\n",
    { headers: { "Content-Type": "text/event-stream" } },
  );
const delta = (content, finish_reason = null) => ({
  choices: [{ delta: { content }, finish_reason }],
});
async function stream(request = input) {
  let parts = [];
  for await (const part of createAioProvider().stream(request))
    parts.push(part);
  return parts;
}
let n = 0;
test.beforeEach(() => {
  process.env.GROQ_API_KEY = "mock-primary-" + ++n;
  for (const key of Object.keys(process.env))
    if (
      key.startsWith("GROQ_API_KEY_") ||
      key === "AIO_API_KEY" ||
      key === "GROQ_BASE_URL" ||
      key === "AIO_FALLBACK_MODEL"
    )
      delete process.env[key];
  process.env.CLOUDFLARE_ACCOUNT_ID = "a".repeat(32);
  process.env.CLOUDFLARE_API_TOKEN = "mock-fallback";
  process.env.CLOUDFLARE_AI_MODEL = CF_MODEL;
  ledger = null;
  calls = [];
  queue = [];
  global.fetch = async (url, init) => {
    calls.push({
      host: new URL(url).host,
      path: new URL(url).pathname,
      auth: new Headers(init.headers).get("authorization"),
      body: JSON.parse(init.body),
    });
    const r = queue.shift();
    if (!r) throw Error("Unexpected request");
    return typeof r === "function" ? r(init) : r;
  };
});
test("Groq success never touches fallback", async () => {
  queue = [ok()];
  assert.equal(
    (await createAioProvider().generate(input)).info.provider,
    "groq",
  );
  assert.equal(calls.length, 1);
  assert.equal(ledger, null);
});
for (const status of [429, 503, 500, 401])
  test("Groq " + status + " switches once", async () => {
    queue = [fail(status), ok("جی")];
    const answer = await createAioProvider({
      fallbackModel: "other-groq",
    }).generate(input);
    assert.equal(answer.text, "جی");
    assert.equal(answer.info.provider, "cloudflare");
    assert.deepEqual(
      calls.map((c) => c.host),
      ["api.groq.com", "api.cloudflare.com"],
    );
    assert.equal(
      calls[1].path,
      "/client/v4/accounts/" + "a".repeat(32) + "/ai/v1/chat/completions",
    );
    assert.equal(calls[1].auth, "Bearer mock-fallback");
    assert.equal(calls[1].body.model, CF_MODEL);
    assert.deepEqual(calls[1].body.messages, input.messages);
    assert.equal(ledger.requests, 1);
  });
test("stream emits visible text only", async () => {
  queue = [
    fail(429),
    sse(
      { choices: [{ delta: { reasoning: "hidden" } }] },
      delta("Theek"),
      delta(" hai", "stop"),
    ),
  ];
  const parts = await stream();
  assert.equal(parts.map((p) => p.token).join(""), "Theek hai");
  assert.equal(parts[1].finishReason, "stop");
  assert.ok(parts[1].info.usedFallback);
});
test("empty response", async () => {
  queue = [ok(""), ok("answer")];
  assert.equal((await createAioProvider().generate(input)).text, "answer");
});
test("no rerouting on safety or invalid requests", async () => {
  for (const status of [400, 403, 413, 503]) {
    queue = [fail(status, "safety policy violation")];
    await assert.rejects(createAioProvider().generate(input));
  }
  assert.equal(calls.length, 4);
  assert.equal(ledger, null);
});
test("no switch after first token", async () => {
  queue = [sse(delta("partial"), { error: { message: "interrupted" } })];
  await assert.rejects(stream());
  assert.equal(calls.length, 1);
});
test("cancellation", async () => {
  const c = new AbortController();
  c.abort();
  await assert.rejects(stream({ ...input, signal: c.signal }));
  assert.equal(calls.length, 0);
});
test("primary stalls", async () => {
  queue = [
    (init) =>
      new Promise((_, reject) =>
        init.signal.addEventListener("abort", () => reject(init.signal.reason)),
      ),
    ok(),
  ];
  assert.equal(
    (
      await createAioProvider().generate({
        ...input,
        deadlineMs: Date.now() + 700,
      })
    ).info.provider,
    "cloudflare",
  );
});
test("daily limit under contention", async () => {
  const results = await Promise.all(
    Array.from({ length: 100 }, () =>
      db.ref().transaction((s) => reserveDaily(s, 101, Date.now())),
    ),
  );
  assert.equal(results.filter((r) => r.committed).length, 89);
  queue = [fail(429)];
  await assert.rejects(createAioProvider().generate(input));
  assert.equal(calls.length, 1);
});
test("Cloudflare exhaustion", async () => {
  queue = [fail(503), fail(429, "daily neuron quota exceeded"), fail(503)];
  await assert.rejects(createAioProvider().generate(input));
  await assert.rejects(createAioProvider().generate(input));
  assert.ok(ledger.blockedUntil > Date.now());
  assert.equal(calls.length, 3);
});
test("paid models disabled", async () => {
  process.env.CLOUDFLARE_AI_MODEL = "other";
  queue = [fail(429)];
  await assert.rejects(createAioProvider().generate(input));
  assert.equal(ledger, null);
});
test("developer billing and identity", async () => {
  queue = [fail(429), ok()];
  const a = await complete(input, "openai/gpt-oss-20b");
  assert.equal(a.provider, "cloudflare");
  assert.equal(a.usage.prompt_tokens, 30);
  assert.deepEqual(calls[0].body.messages, calls[1].body.messages);
});
test("no usage cannot be charged", async () => {
  queue = [
    fail(503),
    Response.json({ choices: [{ message: { content: "no usage" } }] }),
  ];
  await assert.rejects(complete(input, "openai/gpt-oss-20b"));
});
