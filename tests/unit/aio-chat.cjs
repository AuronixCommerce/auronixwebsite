const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const { harness } = require("../helpers/route-harness.cjs");
const root = path.resolve(__dirname, "../..");
const webSearchFixture = harness().load("lib/aio/web-search.ts");
function load(file, mocks = {}) {
  mocks = {
    "@/lib/aio/web-search": { ...webSearchFixture, searchSnuzeiiii: async () => [] },
    "@/lib/mail-queue": {
      enqueueMail: async (mail) => mail,
      processMailJob: async (mail, send) => send(mail, "test-id"),
      drainMailQueue: async () => ({ processed: 0 }),
    },
    "@/lib/documents/server": {
      serverPdf: async () => Buffer.from("%PDF-test"),
    },
    "@/lib/documents/transcript-mail": {
      transcriptPlainText: (m) => m.map((x) => x.content).join("\n"),
      transcriptMarkdown: (m) => m.map((x) => x.content).join("\n"),
      buildTranscriptEmail: () => "<p>Transcript</p>",
    },
    ...mocks,
  };
  const code = ts.transpileModule(
    fs.readFileSync(path.join(root, file), "utf8"),
    {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
      },
    },
  ).outputText;
  const mod = { exports: {} };
  new Function("require", "module", "exports", code)(
    (id) => {
      if (mocks[id]) return mocks[id];
      if (id.endsWith('.json')) return { __esModule: true, default: JSON.parse(fs.readFileSync(path.resolve(root, id.startsWith('@/') ? id.slice(2) : path.join(path.dirname(file), id)), 'utf8')) };
      if (id.startsWith("@/")) return load(id.slice(2) + ".ts", mocks);
      if (id.startsWith("."))
        return load(path.join(path.dirname(file), id) + ".ts", mocks);
      return require(id);
    },
    mod,
    mod.exports,
  );
  return mod.exports;
}
const { currentChatContext, normalizeChatPreferences } = load(
  "lib/aio/preferences.ts",
);
const { readAioStream } = load("lib/aio/stream.ts");
const user = (content) => ({ role: "user", content });
const assistant = (content) => ({ role: "assistant", content });
test("new conversations exclude earlier topics and context-off sends only the latest question", () => {
  const messages = [
    user("Private earlier topic"),
    assistant("Earlier reply"),
    { role: "assistant", content: "", sessionBoundary: true },
    user("Current question"),
    assistant("Current reply"),
    user("What next?"),
  ];
  assert.deepEqual(currentChatContext(messages), messages.slice(3));
  assert.deepEqual(currentChatContext(messages, false), [user("What next?")]);
});
test("long histories stay within the API limit and start with a user turn", () => {
  const messages = Array.from({ length: 70 }, (_, i) =>
    i % 2 ? assistant(String(i)) : user(String(i)),
  );
  const result = currentChatContext(messages);
  assert.ok(result.length <= 18);
  assert.equal(result[0].role, "user");
  assert.equal(result.at(-1).content, "69");
  assert.equal(
    currentChatContext([user("x".repeat(9000))])[0].content.length,
    6000,
  );
});
test("invalid stored preferences cannot replace valid enum and boolean defaults", () => {
  const p = normalizeChatPreferences({
    replyLength: "anything",
    tone: "untrusted",
    rememberHistory: "false",
    showSources: false,
  });
  assert.equal(p.replyLength, "adaptive");
  assert.equal(p.tone, "professional");
  assert.equal(p.rememberHistory, true);
  assert.equal(p.showSources, false);
});
function byteStream(text, size = 1) {
  const bytes = new TextEncoder().encode(text);
  return new ReadableStream({
    start(controller) {
      for (let i = 0; i < bytes.length; i += size)
        controller.enqueue(bytes.slice(i, i + size));
      controller.close();
    },
  });
}
test("stream parser preserves UTF-8 and handles split CRLF plus a final frame without a blank line", async () => {
  const raw =
    ': keepalive\r\n\r\ndata: {"type":"token","token":"Hello 🌍"}\r\n\r\ndata: {"type":"message_complete","requestId":"test","answerSource":"general"}';
  const events = [];
  for await (const e of readAioStream(byteStream(raw))) events.push(e);
  assert.equal(events[0].token, "Hello 🌍");
  assert.equal(events[1].type, "message_complete");
});
test("malformed streams fail visibly and early consumer exit cancels the reader", async () => {
  await assert.rejects(async () => {
    for await (const e of readAioStream(byteStream("data: not-json\n\n")))
      void e;
  }, /interrupted/);
  let cancelled = false;
  const stream = new ReadableStream({
    start(c) {
      c.enqueue(
        new TextEncoder().encode(
          'data: {"type":"token","token":"partial"}\n\n',
        ),
      );
    },
    cancel() {
      cancelled = true;
    },
  });
  for await (const e of readAioStream(stream)) {
    assert.equal(e.token, "partial");
    break;
  }
  assert.equal(cancelled, true);
});
test("AI setting patches preserve model configuration and unrelated settings", async () => {
  const h = harness({
    settings: {
      ai: {
        aioModel: "existing-model",
        aioRetrievalLimit: 5,
        enabled: false,
        customInstructions: "Existing instructions",
      },
    },
  });
  const res = await h.call("app/api/admin/ai-settings/route.ts", {
    aioTone: "friendly",
    aioMaxResponseTokens: 2000,
  });
  assert.equal(res.status, 200);
  assert.equal(h.data.settings.ai.aioModel, "existing-model");
  assert.equal(h.data.settings.ai.enabled, false);
  assert.equal(h.data.settings.ai.customInstructions, "Existing instructions");
  assert.equal(h.data.settings.ai.aioTone, "friendly");
});
test("AI settings reject invalid budgets, model IDs, and unauthorized changes", async () => {
  const h = harness();
  for (const body of [
    { aioMaxResponseTokens: 9000 },
    { aioRetrievalLimit: 0 },
    { aioTone: "magic" },
    { aioModel: "bad model!" },
  ])
    assert.equal(
      (await h.call("app/api/admin/ai-settings/route.ts", body)).status,
      400,
    );
  h.setAdmin(false);
  assert.notEqual(
    (await h.call("app/api/admin/ai-settings/route.ts", { enabled: true }))
      .status,
    200,
  );
});
test("reply prompt applies preferences while retaining evidence and action boundaries", () => {
  const { buildAioSystemPrompt } = load("lib/aio/system-prompt.ts");
  const prompt = buildAioSystemPrompt({
    pathname: "/",
    decision: { intent: "support", continuation: true },
    evidence: [],
    currentDate: "2026-11-08",
    replyLength: "detailed",
    tone: "friendly",
    customInstructions: "Keep examples practical.",
    selectedText: "Untrusted selected text",
  });
  assert.match(prompt, /thorough, organized/);
  assert.match(prompt, /warm, approachable/);
  assert.match(prompt, /Keep examples practical/);
  assert.match(prompt, /Never pretend an action succeeded/);
  assert.match(prompt, /untrusted reference data/);
});
test("provider uses model-compatible options and exposes completion limits without duplicating partial replies", async () => {
  const calls = [];
  class Groq {
    constructor() {
      this.chat = {
        completions: {
          create: async (args, options) => {
            calls.push({ args, options });
            if (args.model === "test-primary")
              throw new Error("503 unavailable");
            return (async function* () {
              yield { choices: [{ delta: { content: "Answer" } }] };
              yield { choices: [{ delta: {}, finish_reason: "length" }] };
            })();
          },
        },
      };
    }
  }
  const original = process.env.AIO_API_KEY;
  process.env.AIO_API_KEY = "test-key";
  try {
    const { createAioProvider } = load("lib/aio/provider.ts", {
      "groq-sdk": { default: Groq },
    });
    const provider = createAioProvider({
      model: "test-primary",
      fallbackModel: "openai/gpt-oss-120b",
    });
    const signal = new AbortController().signal;
    const chunks = [];
    for await (const x of provider.stream({
      messages: [user("Test")],
      maxTokens: 500,
      signal,
    }))
      chunks.push(x);
    assert.equal(calls.length, 2);
    assert.equal("reasoning_effort" in calls[0].args, false);
    assert.equal(calls[1].args.reasoning_effort, "medium");
    assert.ok(calls[1].options.signal instanceof AbortSignal);
    assert.equal(signal.aborted, false);
    assert.equal(chunks.map((x) => x.token).join(""), "Answer");
    assert.equal(chunks.at(-1).finishReason, "length");
    assert.equal(chunks[0].info.usedFallback, true);
  } finally {
    if (original === undefined) delete process.env.AIO_API_KEY;
    else process.env.AIO_API_KEY = original;
  }
});

test("chat endpoint applies settings, streams truncation metadata, and honors history opt-out", async () => {
  const h = harness({
    settings: {
      ai: {
        aioMaxResponseTokens: 2100,
        aioTemperature: 0.35,
        aioEconomyMode: false,
        aioOneModel: "configured-classic",
        customInstructions: "Give practical examples.",
        aioTone: "direct",
      },
    },
  });
  let providerRequest,
    providerConfig,
    saves = 0;
  const route = load("app/api/aio/chat/route.ts", {
    "@/lib/aio/launch": { aioThreeLaunched: () => false },
    "./launch": { aioThreeLaunched: () => false },
    "@/lib/firebase-admin": {
      adminDb: { ref: h.ref },
      adminAuth: { verifyIdToken: async () => ({ uid: "test-user" }) },
    },
    "@/lib/server-protection": {
      protectPublicRequest: async () => {},
      publicRequestErrorResponse: () => null,
    },
    "@/lib/server-maintenance-context": {
      getMaintenanceContext: async () => null,
    },
    "@/lib/ai-premade-memory": { findPremadeAnswer: () => null },
    "@/lib/aio/history": {
      saveAuthenticatedAioTurn: async () => {
        saves++;
      },
    },
    "@/lib/aio/observability": { writeAioLog: async () => {} },
    "@/lib/aio/provider": {
      isAioConfigured: () => true,
      AioProviderError: class extends Error {},
      createAioProvider: (options) => (
        (providerConfig = options),
        {
          name: "test",
          async *stream(request) {
            providerRequest = request;
            yield {
              token: "Example answer",
              info: { provider: "test", model: "test", usedFallback: false },
            };
            yield {
              token: "",
              finishReason: "length",
              info: { provider: "test", model: "test", usedFallback: false },
            };
          },
        }
      ),
    },
  });
  const response = await route.POST(
    new Request("http://localhost/api/aio/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer test",
      },
      body: JSON.stringify({
        conversationId: "test-conversation",
        pathname: "/support/chat",
        context: { supportPersona: "Maya" },
        messages: [user("Explain a general concept")],
        preferences: {
          model: "aio-one",
          replyLength: "detailed",
          tone: "friendly",
          saveHistory: false,
        },
      }),
    }),
  );
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /text\/event-stream/);
  const text = await response.text();
  assert.match(text, /"truncated":true/);
  assert.equal(providerConfig.model, "configured-classic");
  assert.equal(providerRequest.maxTokens, 2100);
  assert.equal(providerRequest.reasoningEffort, 'high');
  assert.equal(providerRequest.temperature, 0.35);
  assert.match(providerRequest.messages[0].content, /thorough, organized/);
  assert.match(providerRequest.messages[0].content, /warm, approachable/);
  assert.match(providerRequest.messages[0].content, /Give practical examples/);
  assert.match(
    providerRequest.messages[0].content,
    /support persona name Maya/,
  );
  assert.match(providerRequest.messages[0].content, /Never claim to be human/);
  assert.equal(saves, 0);
});
test("provider never falls back after partial output or request cancellation", async () => {
  const original = process.env.AIO_API_KEY;
  process.env.AIO_API_KEY = "test-key";
  let calls = 0,
    abort = false;
  class Groq {
    constructor() {
      this.chat = {
        completions: {
          create: async () => {
            calls++;
            if (abort) throw new Error("cancelled");
            return (async function* () {
              yield { choices: [{ delta: { content: "Partial reply" } }] };
              throw new Error("503 unavailable");
            })();
          },
        },
      };
    }
  }
  try {
    const { createAioProvider } = load("lib/aio/provider.ts", {
      "groq-sdk": { default: Groq },
    });
    const p = createAioProvider({ model: "first", fallbackModel: "second" });
    const chunks = [];
    await assert.rejects(async () => {
      for await (const chunk of p.stream({
        messages: [user("Test")],
        maxTokens: 500,
      }))
        chunks.push(chunk);
    });
    assert.equal(calls, 1);
    assert.equal(chunks[0].token, "Partial reply");
    abort = true;
    calls = 0;
    const controller = new AbortController();
    controller.abort();
    await assert.rejects(async () => {
      for await (const x of p.stream({
        messages: [user("Test")],
        maxTokens: 500,
        signal: controller.signal,
      }))
        void x;
    }, error => error.name === 'AbortError');
    assert.equal(calls, 0);
  } finally {
    if (original === undefined) delete process.env.AIO_API_KEY;
    else process.env.AIO_API_KEY = original;
  }
});
test("public AIO selection maps to configured models and rejects arbitrary model IDs", () => {
  const { resolveAioModel, normalizeAioModelId } = load("lib/aio/models.ts");
  assert.equal(
    resolveAioModel("aio-2", { aioModel: "configured-primary" }),
    "configured-primary",
  );
  assert.equal(resolveAioModel("aio-2-fast", {}), "openai/gpt-oss-20b");
  assert.equal(
    resolveAioModel("aio-2-fast", { aioFastModel: "configured-fast" }),
    "configured-fast",
  );
  assert.equal(normalizeAioModelId("injected-model"), "aio-2");
  assert.equal(
    normalizeChatPreferences({ model: "aio-2-fast" }).model,
    "aio-2-fast",
  );
});

test("transcript emails require inbox verification, expire, and cannot be replayed", async () => {
  const h = harness();
  const route = "app/api/aio/transcript/route.ts";
  const payload = {
    email: "reader@example.com",
    messages: [user("<script>private</script>"), assistant("Answer")],
  };
  assert.equal((await h.call(route, { ...payload, email: "bad" })).status, 400);
  const first = await h.call(route, payload);
  assert.equal(first.status, 200);
  assert.equal(h.mails.length, 1);
  assert.ok(!h.mails[0].body.includes("private"));
  const code = h.mails[0].body.match(/\b\d{6}\b/)[0];
  assert.equal(
    (
      await h.call(route, {
        ...payload,
        challengeId: first.body.challengeId,
        code: "000000",
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await h.call(route, {
        ...payload,
        email: "other@example.com",
        challengeId: first.body.challengeId,
        code,
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await h.call(route, {
        ...payload,
        challengeId: first.body.challengeId,
        code,
      })
    ).status,
    200,
  );
  assert.ok(h.mails[1].body.includes("private"));
  assert.equal(
    (
      await h.call(route, {
        ...payload,
        challengeId: first.body.challengeId,
        code,
      })
    ).status,
    400,
  );
  const expired = await h.call(route, payload);
  h.data.aioTranscriptChallenges[expired.body.challengeId].expiresAt = 0;
  assert.equal(
    (
      await h.call(route, {
        ...payload,
        challengeId: expired.body.challengeId,
        code,
      })
    ).status,
    400,
  );
});
test("transcript mail failure reports an error and removes unsent challenges", async () => {
  const h = harness();
  h.failMail(true);
  const r = await h.call("app/api/aio/transcript/route.ts", {
    email: "reader@example.com",
    messages: [user("hello")],
  });
  assert.equal(r.status, 503);
  assert.equal(r.body.success, false);
  assert.equal(Object.keys(h.data.aioTranscriptChallenges).length, 0);
});
test("shared mail reports accepted delivery, escapes transcript HTML, and avoids retrying partially accepted recipients", async () => {
  const previous = process.env.SMTP_PASSWORD;
  process.env.SMTP_PASSWORD = "test-only";
  let captured;
  try {
    const mail = load("lib/server-mail.ts", {
      nodemailer: {
        default: {
          createTransport: () => ({
            sendMail: async (options) => {
              captured = options;
              return {
                accepted: ["reader@example.com"],
                rejected: [],
                messageId: "test-mail",
              };
            },
          }),
        },
      },
    });
    const r = await mail.sendProfessionalEmail({
      to: "reader@example.com",
      body: "<script>alert(1)</script>",
      subject: "Transcript",
      inReplyTo: "thread-id",
    });
    assert.equal(r.success, true);
    assert.ok(captured.html.includes("&lt;script&gt;"));
    assert.equal(captured.inReplyTo, "thread-id");
    await mail.sendTicketResponseEmail(
      "reader@example.com",
      "Support subject",
      "Support body",
    );
    assert.equal(captured.text, "Support body");
    let calls = 0;
    const partial = load("lib/server-mail.ts", {
      nodemailer: {
        default: {
          createTransport: () => ({
            sendMail: async () => {
              calls++;
              return {
                accepted: ["one@example.com"],
                rejected: ["two@example.com"],
              };
            },
          }),
        },
      },
    });
    await assert.rejects(
      partial.sendBusinessMail({
        to: ["one@example.com", "two@example.com"],
        subject: "Test",
        html: "Test",
      }),
    );
    assert.equal(calls, 1);
  } finally {
    if (previous === undefined) delete process.env.SMTP_PASSWORD;
    else process.env.SMTP_PASSWORD = previous;
  }
});
test("site search ranks exact and prefix titles, finds affiliate aliases and common typos", () => {
  const { fuzzyScore } = load("lib/design/search-score.ts");
  assert.ok(fuzzyScore("Affiliate Shop", "affliate") > 0);
  assert.ok(fuzzyScore("Affiliate Shop", "products") > 0);
  assert.ok(fuzzyScore("Supplier application", "suplier") > 0);
  assert.ok(
    fuzzyScore("Support", "Support") >
      fuzzyScore("Contact support team", "Support"),
  );
  assert.equal(fuzzyScore("Support", "unrelated"), 0);
});
test("admin composer validates recipients and returns explicit success after SMTP acceptance", async () => {
  const route = load("app/api/admin/email/send/route.ts", {
    "@/lib/server-auth": { requireAdmin: async () => ({ uid: "admin" }) },
    "@/lib/server-mail": {
      sendProfessionalEmail: async () => ({
        success: true,
        messageId: "accepted-mail",
      }),
    },
  });
  const call = async (body) => {
    const r = await route.POST(
      new Request("http://localhost/api/admin/email/send", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    );
    return { status: r.status, body: await r.json() };
  };
  assert.equal(
    (await call({ to: "invalid", subject: "Hello", body: "Test" })).status,
    400,
  );
  const result = await call({
    to: "customer@example.com",
    subject: "Hello",
    body: "Test",
  });
  assert.equal(result.status, 200);
  assert.equal(result.body.success, true);
  assert.equal(result.body.messageId, "accepted-mail");
});

test("before launch AIO One is selectable and uses its own configured provider mapping", () => {
  const launch = { "./launch": { aioThreeLaunched: () => false } };
  const { resolveAioModel, normalizeAioModelId } = load("lib/aio/models.ts", launch);
  const { normalizeChatPreferences } = load("lib/aio/preferences.ts", launch);
  assert.equal(normalizeAioModelId("aio-one"), "aio-one");
  assert.equal(normalizeChatPreferences({ model: "aio-one" }).model, "aio-one");
  assert.equal(resolveAioModel("aio-one", {}), "openai/gpt-oss-20b");
  assert.equal(
    resolveAioModel("aio-one", { aioOneModel: "classic-provider" }),
    "classic-provider",
  );
});
test("every model preserves Unicode and event order without artificial typewriter delays", async () => {
  const { paceAioEvents } = load("lib/aio/pace.ts");
  const text = "A🌍".repeat(30);
  const original = [
    { type: "status", label: "Working" },
    { type: "token", token: text },
    { type: "message_complete", requestId: "test", answerSource: "general" },
  ];
  async function* events() {
    yield* original;
  }
  let waits = 0;
  const result = [];
  for await (const e of paceAioEvents(
    events(),
    "aio-one",
    new AbortController().signal,
    async () => {
      waits++;
    },
  ))
    result.push(e);
  assert.equal(waits, 0);
  assert.equal(
    result
      .filter((e) => e.type === "token")
      .map((e) => e.token)
      .join(""),
    text,
  );
  assert.equal(result[0].type, "status");
  assert.equal(result.at(-1).type, "message_complete");
  for await (const e of paceAioEvents(
    events(),
    "aio-2",
    new AbortController().signal,
    async () => {
      assert.fail("modern mode must not wait");
    },
  ))
    void e;
});
test("stopping a paced reply cancels promptly and closes its upstream stream", async () => {
  const { paceAioEvents } = load("lib/aio/pace.ts");
  const controller = new AbortController();
  let closed = false;
  async function* events() {
    try {
      yield { type: "token", token: "delayed" };
    } finally {
      closed = true;
    }
  }
  const stream = paceAioEvents(events(), "aio-one", controller.signal);
  const next = stream.next();
  controller.abort();
  await assert.rejects(next, { name: "AbortError" });
  assert.equal(closed, true);
});

test("transcript verification survives an initially empty Firebase cache and allows retry after mail failure", async () => {
  const h = harness();
  let failTranscript = false;
  const route = load("app/api/aio/transcript/route.ts", {
    "@/lib/firebase-admin": {
      adminDb: {
        ref: (p) => {
          const base = h.ref(p);
          return {
            ...base,
            transaction: async (fn) => {
              const initial = fn(null);
              if (initial === undefined)
                return { committed: false, snapshot: { val: () => null } };
              return base.transaction(fn);
            },
          };
        },
      },
    },
    "@/lib/server-protection": {
      protectPublicRequest: async () => {},
      publicRequestErrorResponse: () => null,
    },
    "@/lib/server-mail": {
      sendProfessionalEmail: async (v) => {
        if (failTranscript && v.subject === "Your Auronix AI conversation")
          throw Error("SMTP unavailable");
        h.mails.push(v);
      },
    },
  });
  const payload = {
    email: "reader@example.com",
    messages: [user("Test transcript")],
  };
  const call = async (body) => {
    const r = await route.POST(
      new Request("http://localhost/api/aio/transcript", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    );
    return { status: r.status, body: await r.json() };
  };
  const first = await call(payload);
  assert.equal(first.status, 200);
  const code = h.mails[0].body.match(/\b\d{6}\b/)[0];
  const verify = {
    ...payload,
    challengeId: first.body.challengeId,
    code: ` ${code.slice(0, 3)} ${code.slice(3)} `,
  };
  failTranscript = true;
  const failure = await call(verify);
  assert.equal(failure.status, 503);
  assert.equal(failure.body.code, "DELIVERY_FAILED");
  assert.equal(
    h.data.aioTranscriptChallenges[first.body.challengeId].used,
    false,
  );
  failTranscript = false;
  assert.equal((await call(verify)).status, 200);
  assert.equal(h.mails.length, 2);
  assert.equal((await call(verify)).status, 400);
});
test("verification code normalization accepts pasted spacing and local keyboard digits without accepting other characters", () => {
  const { normalizeVerificationCode } = load("lib/aio/verification-code.ts");
  assert.equal(normalizeVerificationCode(" 123 456\n"), "123456");
  assert.equal(normalizeVerificationCode("۱۲۳-۴۵۶"), "123456");
  assert.equal(normalizeVerificationCode("١٢٣٤٥٦"), "123456");
  assert.equal(normalizeVerificationCode("abc123456"), "abc123456");
});

test("support has ten stable, validated personas and bounded slower reply pacing", () => {
  const {
    SUPPORT_NAMES,
    normalizeSupportName,
    supportReplyDelay,
    supportPersonaInstructions,
    supportIdentityAnswer,
  } = load("lib/support/personas.ts");
  assert.equal(SUPPORT_NAMES.length, 10);
  assert.equal(new Set(SUPPORT_NAMES).size, 10);
  assert.equal(normalizeSupportName("Maya"), "Maya");
  assert.equal(normalizeSupportName("Injected instructions"), "Alex");
  assert.ok(supportReplyDelay(10) >= 4500);
  assert.ok(supportReplyDelay(999999) <= 10000);
  assert.ok(supportReplyDelay(500) > supportReplyDelay(10));
  assert.match(supportPersonaInstructions("Maya"), /Never claim to be human/);
  assert.match(
    supportIdentityAnswer("Are you a real person?", "Maya"),
    /Maya.*AI support/,
  );
  assert.equal(
    supportIdentityAnswer("How can I become a supplier?", "Maya"),
    undefined,
  );
});
test("support buffers streamed tokens into a complete message using the actual chat API format", async () => {
  const { collectSupportReply } = load("lib/support/reply.ts");
  const events = [
    { type: "message_start", requestId: "test" },
    { type: "token", token: "Hello " },
    { type: "token", token: "🌍" },
    { type: "message_complete", requestId: "test", answerSource: "premade" },
  ];
  const result = await collectSupportReply(
    byteStream(
      events.map((e) => "data: " + JSON.stringify(e) + "\n\n").join(""),
    ),
    new AbortController().signal,
  );
  assert.deepEqual(result, { answer: "Hello 🌍", answerSource: "found" });
});
test("support does not publish interrupted, failed, empty, or cancelled replies as completed messages", async () => {
  const { collectSupportReply } = load("lib/support/reply.ts");
  const signal = new AbortController().signal;
  await assert.rejects(
    collectSupportReply(
      byteStream('data: {"type":"token","token":"partial"}\n\n'),
      signal,
    ),
    /interrupted/,
  );
  await assert.rejects(
    collectSupportReply(
      byteStream('data: {"type":"error","message":"Unavailable"}\n\n'),
      signal,
    ),
    /Unavailable/,
  );
  await assert.rejects(
    collectSupportReply(
      byteStream(
        'data: {"type":"message_complete","requestId":"test","answerSource":"general"}\n\n',
      ),
      signal,
    ),
    /empty/,
  );
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    collectSupportReply(
      byteStream('data: {"type":"token","token":"hidden"}\n\n'),
      controller.signal,
    ),
    { name: "AbortError" },
  );
});

test("transcript download tokens protect encrypted PDFs and reject expiry and wrong tokens", async () => {
  const crypto = require("node:crypto");
  const { encryptPdfDownload } = load("lib/documents/private-download.ts");
  const h = harness();
  const route = load("app/api/aio/transcript/pdf/route.ts", {
    "@/lib/firebase-admin": { adminDb: { ref: h.ref } },
  });
  const token = crypto.randomBytes(32).toString("hex"),
    key = crypto.createHash("sha256").update(token).digest("hex");
  const pdf = Buffer.from("%PDF-private");
  h.data.aioTranscriptDownloads = {
    [key]: { ...encryptPdfDownload(pdf, token), expiresAt: Date.now() + 60000 },
  };
  assert.ok(!JSON.stringify(h.data).includes("%PDF-private"));
  const call = (token) =>
    route.GET(
      new Request("http://localhost/api/aio/transcript/pdf?token=" + token),
    );
  assert.equal((await call("bad")).status, 404);
  assert.equal((await call("a".repeat(64))).status, 404);
  const ok = await call(token);
  assert.equal(ok.headers.get("content-type"), "application/pdf");
  assert.deepEqual(Buffer.from(await ok.arrayBuffer()), pdf);
  assert.match(ok.headers.get("cache-control"), /no-store/);
  h.data.aioTranscriptDownloads[key].expiresAt = 0;
  assert.equal((await call(token)).status, 410);
});
test("Markdown email renders actual emphasis and rejects executable links or raw HTML", async () => {
  const esm = {
    unified: await import("unified"),
    "remark-parse": await import("remark-parse"),
    "remark-gfm": await import("remark-gfm"),
  };
  const { markdownEmailHtml } = load("lib/documents/markdown.ts", esm);
  const html = markdownEmailHtml(
    "**Important** normal text.\n\n1. First\n2. [Support](/support)\n\n<script>alert(1)</script>\n\n[bad](javascript:alert(1))",
  );
  const { buildTranscriptEmail } = load(
    "lib/documents/transcript-mail.ts",
    esm,
  );
  const mail = load("lib/server-mail.ts");
  const email = mail.emailShell({
    preheader: "Your AIO transcript",
    title: "Your AIO conversation",
    body: buildTranscriptEmail(
      [
        { role: "user", content: "How do I get started?" },
        {
          role: "assistant",
          content:
            "**Start here:** Open [Support](/support).\n\n1. Choose your topic.\n2. Keep your reference.\n\n| Item | Status |\n| --- | --- |\n| Guide | Ready |",
        },
      ],
      "https://auronixcommerce.com/api/aio/transcript/pdf?token=example",
    ),
  });
  assert.match(email, /Download transcript PDF/);
  assert.match(email, /<strong[^>]*>Start here:<\/strong>/);
  if (process.env.AURONIX_EMAIL_QA)
    fs.writeFileSync(process.env.AURONIX_EMAIL_QA, email);
  assert.match(html, /<strong[^>]*>Important<\/strong>/);
  assert.ok(!html.includes("**Important**"));
  assert.match(html, /<ol/);
  assert.match(html, /https:\/\/auronixcommerce.com\/support/);
  assert.ok(!html.includes("<script>"));
  assert.ok(!html.includes('href="javascript:'));
});
test("branded PDFs paginate long guides and render rich transcript content", async () => {
  const esm = {
    unified: await import("unified"),
    "remark-parse": await import("remark-parse"),
    "remark-gfm": await import("remark-gfm"),
    "@pdf-lib/fontkit": { default: require("@pdf-lib/fontkit") },
  };
  const { createBrandedPdf } = load("lib/documents/pdf.ts", esm);
  const { helpHandbookMarkdown } = load("lib/documents/guides.ts");
  const bytes = await createBrandedPdf(
    {
      title: "Auronix Offline Help Handbook",
      subtitle: "OFFLINE GUIDE | AURONIX",
      markdown:
        helpHandbookMarkdown() +
        "\n\n# Sample transcript\n\n**Important:** Your formatted transcript.\n\n1. Visit [Support](/support).\n2. Read offline.",
      source: "https://auronixcommerce.com/help",
    },
    {
      regular: fs.readFileSync(path.join(root, "public/fonts/manrope-400.ttf")),
      bold: fs.readFileSync(path.join(root, "public/fonts/manrope-700.ttf")),
      logo: fs.readFileSync(path.join(root, "public/auronix-signature.jpeg")),
    },
  );
  const pdf = await require("pdf-lib").PDFDocument.load(bytes);
  assert.ok(pdf.getPageCount() > 3);
  assert.equal(pdf.getAuthor(), "Auronix Commerce LLC");
  if (process.env.AURONIX_PDF_QA)
    fs.writeFileSync(process.env.AURONIX_PDF_QA, bytes);
});
test("SMTP authentication failure exits promptly so queued recovery can retry", async () => {
  const previous = process.env.SMTP_PASSWORD;
  process.env.SMTP_PASSWORD = "test-only";
  let attempts = 0;
  try {
    const mail = load("lib/server-mail.ts", {
      nodemailer: {
        default: {
          createTransport: () => ({
            sendMail: async () => {
              attempts++;
              throw Object.assign(new Error("Authentication failed"), {
                code: "EAUTH",
              });
            },
          }),
        },
      },
    });
    await assert.rejects(
      mail.sendBusinessMail({
        to: "reader@example.com",
        subject: "Test",
        html: "Test",
      }),
      { code: "EAUTH" },
    );
    assert.equal(attempts, 1);
  } finally {
    if (previous === undefined) delete process.env.SMTP_PASSWORD;
    else process.env.SMTP_PASSWORD = previous;
  }
});

test("support assigns issue topics to ten dedicated support personas", () => {
  const {
    SUPPORT_PROFILES,
    routeSupportIssue,
    getSupportProfile,
    supportTransferMessage,
  } = load("lib/support/routing.ts");
  const { SUPPORT_NAMES } = load("lib/support/personas.ts");
  assert.equal(SUPPORT_PROFILES.length, 10);
  assert.deepEqual(
    new Set(SUPPORT_PROFILES.map((p) => p.name)),
    new Set(SUPPORT_NAMES),
  );
  for (const [question, name] of [
    ["Track my seller application", "Maya"],
    ["I forgot my password and the reset email is missing", "Noah"],
    ["My email verification code is not working", "Sofia"],
    ["Upload images to my catalog", "Daniel"],
    ["I am a wholesale supplier", "Emma"],
    ["My Amazon order refund", "James"],
    ["The website shows a 404 error", "Olivia"],
    ["Delete my data under your privacy policy", "Ethan"],
    ["Missing notifications for my support ticket", "Ava"],
  ])
    assert.equal(routeSupportIssue(question, "Alex").name, name, question);
  assert.equal(routeSupportIssue("Can you explain more?", "Maya").name, "Maya");
  assert.equal(getSupportProfile("invalid").name, "Alex");
  assert.match(
    supportTransferMessage("Noah"),
    /Switching this chat to Noah for login/,
  );
});
test("support keeps identity answers concise and removes only trailing name signatures", () => {
  const {
    supportIdentityAnswer,
    trimSupportSignature,
    supportPersonaInstructions,
  } = load("lib/support/personas.ts");
  for (const question of [
    "u a real agent",
    "are you human?",
    "r u a real person?",
  ]) {
    const answer = supportIdentityAnswer(question, "Alex");
    assert.match(answer, /Alex.*AI support/);
    assert.ok(answer.length < 160);
  }
  assert.equal(
    trimSupportSignature(
      "Here is your next step. — Alex, Auronix Support.",
      "Alex",
    ),
    "Here is your next step.",
  );
  assert.equal(trimSupportSignature("Regards, Alex", "Alex"), "");
  assert.equal(
    trimSupportSignature("Contact Alex for details.", "Alex"),
    "Contact Alex for details.",
  );
  assert.match(
    supportPersonaInstructions("Noah"),
    /login and account security/,
  );
  assert.match(
    supportPersonaInstructions("Noah"),
    /Do not repeat your introduction/,
  );
});
test('prompt keeps a reusable instruction prefix before changing request details',()=>{const {buildAioSystemPrompt}=load('lib/aio/system-prompt.ts');const first=buildAioSystemPrompt({pathname:'/',decision:{intent:'support',continuation:false},evidence:[],currentDate:'2026-12-13T10:00:00Z'}),second=buildAioSystemPrompt({pathname:'/aio/chat',decision:{intent:'account',continuation:true},evidence:[],currentDate:'2026-12-13T10:01:00Z'});const prefix=first.split('CURRENT DATE:')[0];assert(prefix.length>4000);assert.equal(prefix,second.split('CURRENT DATE:')[0]);assert.match(second,/CURRENT AURONIX PAGE: \/aio\/chat/);assert.match(second,/2026-12-13T10:01:00Z/);});
test('rate-limited models get one attempt and a cooldown while a configured fallback can answer', async () => {
 const calls=[],configs=[];
 class Groq {
  constructor(config) {
   configs.push(config);
   this.chat={completions:{create:async args=>{
    calls.push(args.model);
    if(args.model==='limited-model')throw Object.assign(new Error('429 rate limit'),{headers:new Headers({'retry-after':'60'})});
    return {choices:[{message:{content:'Fallback answer'}}]};
   }}};
  }
 }
 const before=process.env.AIO_API_KEY;process.env.AIO_API_KEY='quota-test-fixture';
 try {
  const {createAioProvider}=load('lib/aio/provider.ts',{'groq-sdk':{default:Groq}});
  const config={model:'limited-model',fallbackModel:'available-model'};
  const first=await createAioProvider(config).generate({messages:[user('Hello')],maxTokens:200});
  const second=await createAioProvider(config).generate({messages:[user('Again')],maxTokens:200});
  assert.equal(first.text,'Fallback answer');assert.equal(second.info.usedFallback,true);
  assert.deepEqual(calls,['limited-model','available-model','available-model']);assert(configs.every(c=>c.maxRetries===0));
 } finally {if(before===undefined)delete process.env.AIO_API_KEY;else process.env.AIO_API_KEY=before;}
});
test('a 429 without fallback reports the reset delay and does not retry the same key immediately', async () => {
 let count=0;
 class Groq {constructor(){this.chat={completions:{create:async()=>{count++;throw Object.assign(new Error('429 rate limit'),{headers:{'retry-after':'45'}});}}};}}
 const before=process.env.AIO_API_KEY;process.env.AIO_API_KEY='limited-test-fixture';
 try {
  const {createAioProvider}=load('lib/aio/provider.ts',{'groq-sdk':{default:Groq}}),request={messages:[user('Hello')],maxTokens:200};
  await assert.rejects(createAioProvider({model:'limited-only'}).generate(request),error=>error.code==='rate_limited'&&error.message.includes('45 seconds'));
  await assert.rejects(createAioProvider({model:'limited-only'}).generate(request),error=>error.code==='rate_limited');assert.equal(count,1);
 } finally {if(before===undefined)delete process.env.AIO_API_KEY;else process.env.AIO_API_KEY=before;}
});
test('admin AI settings return an authentication error before touching settings',async()=>{const h=harness();h.setAdmin(false);const route=h.load('app/api/admin/ai-settings/route.ts');for(const method of ['GET','POST']){const r=await route[method](new Request('http://localhost/api/admin/ai-settings',{method,...(method==='POST'?{headers:{'Content-Type':'application/json'},body:'{}'}:{})}));assert.equal(r.status,401);assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(h.accesses.includes('settings/ai'),false);}});

for(const mode of ['generate','stream'])test(`provider ${mode} shares its remaining time across model fallback`,async()=>{
 const originalNow=Date.now,originalKey=process.env.AIO_API_KEY,backups=Array.from({length:5},(_,i)=>process.env['GROQ_API_KEY_'+(i+1)]);
 let now=1000000;const calls=[];
 class Groq{constructor(){this.chat={completions:{create:async(args,options)=>{
  calls.push({model:args.model,timeout:options.timeout});
  if(calls.length===1){now+=40000;throw Object.assign(new Error('503 unavailable'),{status:503});}
  if(mode==='generate')return {choices:[{message:{content:'Answer'}}]};
  return(async function*(){yield {choices:[{delta:{content:'Answer'}}]};})();
 }}};}}
 Date.now=()=>now;process.env.AIO_API_KEY='deadline-fixture';for(let i=1;i<=5;i++)delete process.env['GROQ_API_KEY_'+i];
 try{
  const provider=load('lib/aio/provider.ts',{'groq-sdk':{default:Groq}}).createAioProvider({model:'primary',fallbackModel:'fallback'}),request={messages:[user('Hello')],maxTokens:200};
  if(mode==='generate')assert.equal((await provider.generate(request)).text,'Answer');else{let text='';for await(const chunk of provider.stream(request))text+=chunk.token;assert.equal(text,'Answer');}
  assert.deepEqual(calls,[{model:'primary',timeout:45000},{model:'fallback',timeout:5000}]);
 }finally{Date.now=originalNow;if(originalKey===undefined)delete process.env.AIO_API_KEY;else process.env.AIO_API_KEY=originalKey;backups.forEach((v,i)=>{if(v===undefined)delete process.env['GROQ_API_KEY_'+(i+1)];else process.env['GROQ_API_KEY_'+(i+1)]=v;});}
});

test('a stalled upstream stream times out and aborts without starting fallback',async()=>{
 const original=process.env.AIO_API_KEY;process.env.AIO_API_KEY='stalled-stream-fixture';let calls=0,returned=0,signal;
 class Groq{constructor(){this.chat={completions:{create:async(args,options)=>{calls++;signal=options.signal;return {[Symbol.asyncIterator]:()=>({next:()=>new Promise(()=>{}),return:async()=>{returned++;return {done:true};}})};}}};}}
 try{
  const provider=load('lib/aio/provider.ts',{'groq-sdk':{default:Groq}}).createAioProvider({model:'primary',fallbackModel:'fallback'});
  await assert.rejects(async()=>{for await(const chunk of provider.stream({messages:[user('Hello')],maxTokens:200,deadlineMs:Date.now()+35})){}},error=>error.code==='timeout');
  assert.equal(calls,1);assert.equal(signal.aborted,true);assert.equal(returned,1);
 }finally{if(original===undefined)delete process.env.AIO_API_KEY;else process.env.AIO_API_KEY=original;}
});

test('an expired request deadline never starts provider inference',async()=>{
 const original=process.env.AIO_API_KEY;process.env.AIO_API_KEY='expired-fixture';let calls=0;
 class Groq{constructor(){this.chat={completions:{create:async()=>{calls++;throw Error('Unexpected inference');}}};}}
 try{
  const provider=load('lib/aio/provider.ts',{'groq-sdk':{default:Groq}}).createAioProvider({model:'primary',fallbackModel:'fallback'});
  for(const mode of ['generate','stream'])await assert.rejects(async()=>{const request={messages:[user('Hello')],maxTokens:200,deadlineMs:Date.now()-1};if(mode==='generate')await provider.generate(request);else for await(const part of provider.stream(request)){}},error=>error.code==='timeout');
  assert.equal(calls,0);
 }finally{if(original===undefined)delete process.env.AIO_API_KEY;else process.env.AIO_API_KEY=original;}
});

test('cancelling a live reply aborts a stalled read and never starts fallback',async()=>{
 const original=process.env.AIO_API_KEY;process.env.AIO_API_KEY='cancelled-stream-fixture';let calls=0,reads=0,signal;const controller=new AbortController();
 class Groq{constructor(){this.chat={completions:{create:async(args,options)=>{calls++;signal=options.signal;return {[Symbol.asyncIterator]:()=>({next:async()=>++reads===1?{done:false,value:{choices:[{delta:{content:'Partial'}}]}}:new Promise(()=>{}),return:async()=>({done:true})})};}}};}}
 try{
  const provider=load('lib/aio/provider.ts',{'groq-sdk':{default:Groq}}).createAioProvider({model:'primary',fallbackModel:'fallback'});let answer='';
  await assert.rejects(async()=>{for await(const part of provider.stream({messages:[user('Hello')],maxTokens:200,signal:controller.signal})){answer+=part.token;controller.abort();}},error=>error.name==='AbortError');
  assert.equal(answer,'Partial');assert.equal(calls,1);assert.equal(signal.aborted,true);
 }finally{if(original===undefined)delete process.env.AIO_API_KEY;else process.env.AIO_API_KEY=original;}
});

test('website chat rejects locked AIO 3 and retired AIO One before knowledge or provider work', async () => {
  for (const {launched, model, farewell, pathname, status, code} of [
    {launched:false,model:'aio-3',pathname:'/aio/3',status:423,code:'AIO_THREE_LOCKED'},
    {launched:false,model:'aio-3',pathname:'/support/chat',status:423,code:'AIO_THREE_LOCKED'},
    {launched:true,model:'aio-one',pathname:'/aio/chat',status:410,code:'AIO_ONE_RETIRED'},
    {launched:true,model:'aio-one',farewell:true,pathname:'/aio/one/goodbye',status:410,code:'AIO_ONE_RETIRED'},
    {launched:true,model:'aio-2',farewell:true,pathname:'/aio/one/goodbye',status:410,code:'AIO_ONE_RETIRED'},
  ]) {
    const h=harness();
    const route=load('app/api/aio/chat/route.ts',{
      '@/lib/aio/launch':{aioThreeLaunched:()=>launched},
      './launch':{aioThreeLaunched:()=>launched},
      '@/lib/firebase-admin':{adminDb:{ref:()=>{throw Error('Blocked model must not access knowledge');}},adminAuth:{}},
      '@/lib/server-protection':{protectPublicRequest:async()=>{},publicRequestErrorResponse:()=>null},
      '@/lib/aio/provider':{createAioProvider:()=>{throw Error('Blocked model must not call provider');},isAioConfigured:()=>true,AioProviderError:class extends Error{}},
    });
    const response=await route.POST(new Request('http://localhost/api/aio/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pathname,conversationId:'launch-transition',messages:[user('Hello')],preferences:{model,farewell}})}));
    assert.equal(response.status,status);assert.equal((await response.json()).code,code);
    assert.equal(response.headers.get('Cache-Control'),'no-store');
  }
});

test('launched AIO 3 uses its separate model, deeper reasoning for complex work and larger bounded budget even in economy mode', async () => {
  for (const [configuredBudget, expectedBudget] of [[undefined,3600],[100000,4000],[3000,3000]]) {
    const h=harness({settings:{ai:{aioEconomyMode:true,aioMaxResponseTokens:600,aioThreeMaxResponseTokens:configuredBudget,aioOneModel:'classic-model'}}});
    let options,request,saved=0;
    const route=load('app/api/aio/chat/route.ts',{
      '@/lib/aio/launch':{aioThreeLaunched:()=>true},
      './launch':{aioThreeLaunched:()=>true},
      '@/lib/firebase-admin':{adminDb:{ref:h.ref},adminAuth:{}},
      '@/lib/server-protection':{protectPublicRequest:async()=>{},publicRequestErrorResponse:()=>null},
      '@/lib/server-maintenance-context':{getMaintenanceContext:async()=>null},
      '@/lib/ai-premade-memory':{findPremadeAnswer:()=>({answer:'A premade shortcut'})},
      '@/lib/aio/history':{saveAuthenticatedAioTurn:async()=>{saved++;}},
      '@/lib/aio/observability':{writeAioLog:async()=>{}},
      '@/lib/aio/provider':{isAioConfigured:()=>true,AioProviderError:class extends Error{},createAioProvider:value=>{options=value;return{name:'test',async *stream(value){request=value;yield{token:'A considered reply.',info:{provider:'test',model:options.model,usedFallback:false}};}};}},
    });
    const response=await route.POST(new Request('http://localhost/api/aio/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pathname:'/aio/3',conversationId:'aio-three-launched',messages:[user('Explain a complex idea step by step')],preferences:{model:'aio-3',saveHistory:false}})}));
    assert.equal(response.status,200);const body=await response.text();
    assert.match(body,/A considered reply/);assert.doesNotMatch(body,/A premade shortcut|FAREWELL EXPERIENCE/);
    assert.equal(options.model,'openai/gpt-oss-120b');assert.equal(options.fallbackModel,'openai/gpt-oss-20b');
    assert.equal(request.reasoningEffort,'high');assert.equal(request.maxTokens,expectedBudget);assert.equal(saved,0);
    assert.ok(request.deadlineMs>Date.now());assert.doesNotMatch(request.messages[0].content,/FAREWELL EXPERIENCE/);assert.match(request.messages[0].content,/AIO 3 RESPONSE STANDARD/);
  }
});

test('AIO 3 provider selection and admin settings remain independent from the retired model', async () => {
  const launchMock={'./launch':{aioThreeLaunched:()=>true}};
  const models=load('lib/aio/models.ts',launchMock);
  assert.equal(models.resolveAioModel('aio-3',{aioOneModel:'old-mode'}),'openai/gpt-oss-120b');
  assert.equal(models.resolveAioModel('aio-3',{aioThreeModel:'custom/reasoner'}),'custom/reasoner');
  const h=harness(),route=h.load('app/api/admin/ai-settings/route.ts');
  const send=body=>route.POST(new Request('http://localhost/api/admin/ai-settings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}));
  assert.equal((await send({aioThreeModel:'openai/gpt-oss-120b',aioThreeMaxResponseTokens:3600})).status,200);
  assert.equal(h.data.settings.ai.aioThreeModel,'openai/gpt-oss-120b');assert.equal(h.data.settings.ai.aioThreeMaxResponseTokens,3600);
  assert.equal((await send({aioThreeMaxResponseTokens:4001})).status,400);
  h.setAdmin(false);assert.equal((await send({aioThreeMaxResponseTokens:3000})).status,401);
});


test('AIO 3 balances everyday latency with deeper reasoning for demanding questions',()=>{
 const {aioThreeReasoningEffort:effort}=harness().load('lib/aio/three-profile.ts');
 assert.equal(effort('Hello','adaptive'),'medium');
 assert.equal(effort('What is the capital of Pakistan?','brief'),'medium');
 assert.equal(effort('Compare two stock replenishment plans and identify their risks.','brief'),'high');
 assert.equal(effort('Explain this step-by-step.','adaptive'),'high');
 assert.equal(effort('Explain this topic.','detailed'),'high');
 assert.equal(effort('ان دو منصوبوں کا موازنہ کریں','adaptive'),'high');
});

test('everyday AIO 3 answers use the advanced model and professional guidance with medium reasoning',async()=>{
 const h=harness({settings:{ai:{aioEconomyMode:true}}});let options,request;
 const route=load('app/api/aio/chat/route.ts',{
  '@/lib/aio/launch':{aioThreeLaunched:()=>true},'./launch':{aioThreeLaunched:()=>true},
  '@/lib/firebase-admin':{adminDb:{ref:h.ref},adminAuth:{}},
  '@/lib/server-protection':{protectPublicRequest:async()=>{},publicRequestErrorResponse:()=>null},
  '@/lib/server-maintenance-context':{getMaintenanceContext:async()=>null},
  '@/lib/ai-premade-memory':{findPremadeAnswer:()=>null},
  '@/lib/aio/observability':{writeAioLog:async()=>{}},
  '@/lib/aio/provider':{isAioConfigured:()=>true,AioProviderError:class extends Error{},createAioProvider:value=>{options=value;return{async *stream(value){request=value;yield{token:'A direct answer.',info:{provider:'test',model:options.model,usedFallback:false}};}};}},
 });
 const response=await route.POST(new Request('http://localhost/api/aio/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pathname:'/aio/3',conversationId:'aio-three-everyday',messages:[user('What is the capital of Pakistan?')],preferences:{model:'aio-3',saveHistory:false}})}));
 assert.equal(response.status,200);assert.match(await response.text(),/A direct answer/);
 assert.equal(options.model,'openai/gpt-oss-120b');assert.equal(request.reasoningEffort,'medium');
 assert.match(request.messages[0].content,/clear, professional, conversational tone/i);
 assert.match(request.messages[0].content,/AIO 3 RESPONSE STANDARD/);
});
