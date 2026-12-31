import Groq from "groq-sdk";
import type {
  ChatCompletion,
  ChatCompletionChunk,
} from "groq-sdk/resources/chat/completions";
import type { Stream } from "groq-sdk/core/streaming";
import { adminDb } from "@/lib/firebase-admin";
import type { AioProviderRequest } from "./types";

export const CF_MODEL = "@cf/openai/gpt-oss-20b";
const DAY = 86400000;
export function cloudflareReady() {
  return (
    /^[a-f0-9]{32}$/i.test(process.env.CLOUDFLARE_ACCOUNT_ID?.trim() || "") &&
    !!process.env.CLOUDFLARE_API_TOKEN?.trim() &&
    process.env.CLOUDFLARE_AI_MODEL?.trim() === CF_MODEL
  );
}

export function canFailOver(error: unknown) {
  const e = error as {
    status?: number;
    code?: string;
    message?: string;
    error?: { code?: string };
  };
  if (
    /content.filter|safety|policy.violation|moderation|guardrail|blocked.prompt/i.test(
      [e?.message, e?.code, e?.error?.code].join(" "),
    )
  )
    return false;
  if (e?.status) return [401, 408, 429].includes(e.status) || e.status >= 500;
  return (
    error instanceof Groq.APIConnectionError ||
    [
      "rate_limited",
      "unavailable",
      "timeout",
      "empty_response",
      "auth",
    ].includes(e?.code || "")
  );
}

// Pessimistic UTF-8 input bound and rounded-up per-token costs.
// Reserve before inference so interrupted streams never free consumed capacity.
export function reserveDaily(current: any, units: number, now: number) {
  const used = current?.reserved ?? 0;
  if (
    !Number.isSafeInteger(used) ||
    used < 0 ||
    !Number.isSafeInteger(units) ||
    units <= 0 ||
    used + units > 9000 ||
    (current?.blockedUntil ?? 0) > now
  )
    return;
  return {
    ...current,
    reserved: used + units,
    requests: (current?.requests ?? 0) + 1,
  };
}
export function cloudflareChat(
  input: AioProviderRequest,
  stream: true,
  signal: AbortSignal,
): Promise<Stream<ChatCompletionChunk>>;
export function cloudflareChat(
  input: AioProviderRequest,
  stream: false,
  signal: AbortSignal,
): Promise<ChatCompletion>;
export async function cloudflareChat(
  input: AioProviderRequest,
  stream: boolean,
  signal: AbortSignal,
) {
  if (!cloudflareReady()) throw Error("Fallback not configured");
  signal.throwIfAborted();
  const now = Date.now(),
    day = Math.floor(now / DAY);
  const bytes = input.messages.reduce(
    (n, m) => n + Buffer.byteLength(m.content) + 128,
    512,
  );
  const units = Math.ceil((bytes * 20 + input.maxTokens * 30) / 1000);
  const ref = adminDb.ref("aioProviderUsage/cloudflare/" + day);
  const reservation = await ref.transaction(
    (s) => (signal.aborted ? undefined : reserveDaily(s, units, Date.now())),
    undefined,
    false,
  );
  signal.throwIfAborted();
  if (!reservation.committed || Math.floor(Date.now() / DAY) !== day)
    throw Error("Fallback capacity unavailable");
  // Reuse only the OpenAI-compatible transport and SSE parser.
  const client = new Groq({
    baseURL:
      "https://api.cloudflare.com/client/v4/accounts/" +
      process.env.CLOUDFLARE_ACCOUNT_ID!.trim() +
      "/ai/v1",
    apiKey: process.env.CLOUDFLARE_API_TOKEN!.trim(),
    maxRetries: 0,
    logLevel: "off",
    fetchOptions: { redirect: "error", cache: "no-store" },
  });
  let status = 0;
  try {
    const response = await client.post<
      ChatCompletion | Stream<ChatCompletionChunk>
    >("/chat/completions", {
      body: {
        model: CF_MODEL,
        messages: input.messages,
        max_tokens: input.maxTokens,
        temperature: input.temperature ?? 0.2,
        stream,
      },
      stream,
      signal,
      timeout: 45000,
    });
    status = 200;
    return response;
  } catch (err) {
    const e = err as { status?: number; headers?: Headers; message?: string };
    status = e.status || 0;
    const denied = status === 401 || status === 403;
    const exhausted =
      status === 402 ||
      /neuron|daily.limit|quota.exceeded/i.test(e.message || "");
    if (denied || exhausted || status === 429) {
      const retry = e.headers?.get?.("retry-after") || "";
      const delay =
        Number(retry) * 1000 || Date.parse(retry) - Date.now() || 60000;
      const until =
        denied || exhausted
          ? (day + 1) * DAY
          : Date.now() + Math.max(1000, delay);
      await ref
        .transaction((s) => ({
          ...s,
          blockedUntil: Math.max(s?.blockedUntil || 0, until),
        }))
        .catch(() => undefined);
      if (denied) console.error("[AIO] Cloudflare credentials rejected.");
    }
    throw Error("Fallback temporarily unavailable");
  } finally {
    input.onAttempt?.({
      model: CF_MODEL,
      slot: 0,
      status,
      durationMs: Date.now() - now,
    });
  }
}
