const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const root = path.resolve(__dirname, "../..");
function harness(initial = {}) {
  const data = structuredClone(initial),
    accesses = [],
    mails = [];
  let generationFailure = false;
  let sequence = 0,
    code = "",
    admin = true,
    mailFailure = false,
    passwordResetFailure = false,
    passwordResetFallbackFailure = false,
    authUser = null,
    authFailure = null;
  const read = (p) =>
    p
      .split("/")
      .filter(Boolean)
      .reduce((v, k) => v?.[k], data);
  const write = (p, v) => {
    const parts = p.split("/").filter(Boolean),
      key = parts.pop();
    let obj = data;
    for (const part of parts) obj = obj[part] ??= {};
    if (v === null) delete obj[key];
    else obj[key] = structuredClone(v);
  };
  const snap = (p) => ({
    exists: () => read(p) != null,
    val: () => structuredClone(read(p) ?? null),
  });
  function ref(p = "") {
    accesses.push(p);
    return {
      child: (child) => ref(p + "/" + child),
      key: p.split("/").pop(),
      get: async () => snap(p),
      set: async (v) => write(p, v),
      update: async (v) => {
        for (const [key, value] of Object.entries(v))
          write(p + "/" + key, value);
      },
      remove: async () => write(p, null),
      push: () => ref(p + "/test-" + ++sequence),
      transaction: async (fn) => {
        const value = fn(structuredClone(read(p) ?? null));
        if (value !== undefined) write(p, value);
        return { committed: value !== undefined, snapshot: snap(p) };
      },
      limitToLast: (count) => ({get:async()=>({val:()=>Object.fromEntries(Object.entries(read(p)||{}).sort(([a],[b])=>a.localeCompare(b)).slice(-count))})}),
      orderByChild: (field) => ({
        limitToLast: (count) => ({ get: async () => ({ val: () => Object.fromEntries(Object.entries(read(p) || {}).sort(([, a], [, b]) => a[field] - b[field]).slice(-count)) }) }),
        endAt: (value) => ({
          limitToFirst: (count) => ({ get: async () => ({ val: () => Object.fromEntries(Object.entries(read(p) || {}).filter(([, v]) => v[field] <= value).sort(([, a], [, b]) => a[field] - b[field]).slice(0, count)) }) }),
        }),
        equalTo: (value) => ({
          limitToFirst: (count) => ({
            get: async () => {
              const found = Object.fromEntries(
                Object.entries(read(p) || {})
                  .filter(([, v]) => v[field] === value)
                  .slice(0, count),
              );
              return {
                exists: () => Object.keys(found).length > 0,
                val: () => found,
              };
            },
          }),
        }),
      }),
    };
  }
  const backgroundTasks = [];
  const mocks = {
    "next/server": { ...require("next/server"), after: task => backgroundTasks.push(task) },
    "@/lib/documents/server": {
      serverPdf: async () => Buffer.from("%PDF-test"),
    },
    "@/lib/documents/transcript-mail": {
      transcriptPlainText: (m) => m.map((x) => x.content).join("\n"),
      transcriptMarkdown: (m) => m.map((x) => x.content).join("\n"),
      buildTranscriptEmail: () => "<p>Transcript</p>",
    },
    "@/lib/firebase-admin": {
      adminDb: { ref },
      adminAuth: {
        getUserByEmail: async () => {
          if (authFailure) throw authFailure;
          if (authUser) return authUser;
          throw Object.assign(new Error("No account"), {
            code: "auth/user-not-found",
          });
        },
        generatePasswordResetLink: async (email) => {
          if (generationFailure)
            throw Error("Test link generation unavailable");
          return `https://identity.example.test/action?mode=resetPassword&oobCode=reset-code-for-${encodeURIComponent(email)}`;
        },
      },
    },
    "@/lib/server-auth": {
      requireAdmin: async () => {
        if (!admin) throw Error("Admin access required");
        return { uid: "test-admin" };
      },
    },
    "@/lib/server-seller-invitations": {
      normalizeEmail: (v) =>
        String(v || "")
          .trim()
          .toLowerCase(),
    },
    "@/lib/server-protection": {
      protectPublicRequest: async () => {},
      publicRequestErrorResponse: () => null,
    },
    "@/lib/server-mail": {
      sendSellerEmailVerification: async (value) => {
        code = value.code;
      },
      sendSellerResumeIdEmail: async () => {},
      sendPasswordResetEmail: async (value) => {
        if (passwordResetFailure) throw Error("Test reset mail unavailable");
        mails.push({ type: "password-reset", ...value });
      },
      sendPasswordResetFallback: async (value) => {
        if (passwordResetFallbackFailure)
          throw Error("Test reset fallback unavailable");
        const result = {
          type: "password-reset-fallback",
          ...value,
          messageId: "fallback-test-message",
        };
        mails.push(result);
        return result;
      },
      sendProfessionalEmail: async (value) => {
        if (mailFailure) throw Error("Test mail unavailable");
        mails.push(value);
      },
    },
  };
  const cache = {};
  function load(file) {
    if (cache[file]) return cache[file];
    const output = ts.transpileModule(
      fs.readFileSync(path.join(root, file), "utf8"),
      {
        compilerOptions: {
          module: ts.ModuleKind.CommonJS,
          target: ts.ScriptTarget.ES2020,
        },
      },
    ).outputText;
    const mod = { exports: {} };
    const local = (id) => {
      if (mocks[id]) return mocks[id];
      if (id.endsWith('.json')) return { __esModule:true, default:JSON.parse(fs.readFileSync(path.resolve(root, id.startsWith('@/') ? id.slice(2) : path.join(path.dirname(file), id)), 'utf8')) };
      if (id.startsWith("@/") || id.startsWith("."))
        return load(
          (id.startsWith("@/")
            ? id.slice(2)
            : path.join(path.dirname(file), id)) + ".ts",
        );
      return require(id);
    };
    new Function("require", "module", "exports", output)(
      local,
      mod,
      mod.exports,
    );
    return (cache[file] = mod.exports);
  }
  const call = async (file, body) => {
    const response = await load(file).POST(
      new Request("http://localhost/api/test", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    );
    return { status: response.status, body: await response.json() };
  };
  return {
    data,
    backgroundTasks,
    flushBackground: async () => { while(backgroundTasks.length) await backgroundTasks.shift()(); },
    accesses,
    mails,
    ref,
    call,
    load,
    mocks,
    getCode: () => code,
    setAdmin: (value) => {
      admin = value;
    },
    failMail: (value) => {
      mailFailure = value;
    },
    failPasswordResetMail: (value) => {
      passwordResetFailure = value;
    },
    failPasswordResetFallback: (value) => {
      passwordResetFallbackFailure = value;
    },
    failResetGeneration: (value) => {
      generationFailure = value;
    },
    setAuthUser: (value) => {
      authUser = value;
    },
    failAuth: (value) => {
      authFailure = value;
    },
  };
}
module.exports = { harness };
