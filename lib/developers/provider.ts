import {
  CF_MODEL,
  cloudflareChat,
  cloudflareReady,
  canFailOver,
} from "@/lib/aio/cloudflare";
import type { ChatCompletion } from "groq-sdk/resources/chat/completions";
import type { AioAttempt } from "@/lib/aio/observability";
import { withGroqGatewayRecovery } from "@/lib/groq-gateway-recovery";
import { AIO_API_IDENTITY_PROMPT } from "@/lib/aio/api-identity";
import { adminDb } from "@/lib/firebase-admin";
import { resolveAioModel } from "@/lib/aio/models";
import { DeveloperError } from "./server";
import type { parseCompletion } from "./model";
export async function providerModel(model: string) {
  if (!process.env.GROQ_API_KEY?.trim())
    throw new DeveloperError(
      "The API provider is not configured. No credits were charged.",
      503,
      "provider_unavailable",
    );
  const settings = (await adminDb.ref("settings/ai").get()).val() || {};
  if (settings.enabled === false)
    throw new DeveloperError(
      "AIO is temporarily paused.",
      503,
      "provider_unavailable",
    );
  return (
    resolveAioModel(model, settings) ||
    process.env.GROQ_MODEL?.trim() ||
    "openai/gpt-oss-120b"
  );
}
export async function complete(
  input: ReturnType<typeof parseCompletion>,
  model: string,
  onAttempt?: (attempt: AioAttempt) => void,
  signal?: AbortSignal,
) {
  const messages = [
    { role: "system" as const, content: AIO_API_IDENTITY_PROMPT },
    ...input.messages,
  ];
  const enabled = cloudflareReady();
  // The pinned TypeScript DOM declarations predate Node 20.3 AbortSignal.any.
  const combine = (signals: AbortSignal[]) =>
    (
      AbortSignal as typeof AbortSignal & {
        any(values: AbortSignal[]): AbortSignal;
      }
    ).any(signals);
  const timer = AbortSignal.timeout(45000);
  const total = signal ? combine([signal, timer]) : timer;
  const primary = enabled
    ? combine([total, AbortSignal.timeout(12000)])
    : total;
  total.throwIfAborted();
  let result: ChatCompletion;
  let provider = "groq";
  try {
    result = await withGroqGatewayRecovery(
      process.env.GROQ_API_KEY?.trim() || "",
      enabled ? 12000 : 45000,
      (client, timeout) =>
        client.chat.completions.create(
          {
            model,
            messages,
            max_completion_tokens: input.maxTokens,
            ...(["openai/gpt-oss-20b", "openai/gpt-oss-120b"].includes(model)
              ? { reasoning_effort: "high" as const, include_reasoning: false }
              : {}),
            temperature: input.temperature,
            stream: false,
          },
          { timeout, signal: primary },
        ),
      primary,
      (attempt) => onAttempt?.({ ...attempt, model }),
    );
    const choice = result.choices?.[0];
    if (
      String(choice?.finish_reason) === "content_filter" ||
      (choice?.message && "refusal" in choice.message && choice.message.refusal)
    )
      throw Error("Content filter");
    if (!choice?.message?.content?.trim())
      throw Object.assign(Error("Empty response"), { code: "empty_response" });
  } catch (error) {
    if (!enabled || total.aborted || (!primary.aborted && !canFailOver(error)))
      throw error;
    provider = "cloudflare";
    result = await cloudflareChat(
      {
        messages,
        maxTokens: input.maxTokens,
        temperature: input.temperature,
        onAttempt,
      },
      false,
      total,
    );
  }
  const usage = result.usage,
    message = result.choices?.[0]?.message?.content;
  if (
    !usage ||
    !Number.isSafeInteger(usage.prompt_tokens) ||
    !Number.isSafeInteger(usage.completion_tokens) ||
    usage.prompt_tokens < 0 ||
    usage.completion_tokens < 0 ||
    usage.prompt_tokens > input.inputBound ||
    usage.completion_tokens > input.maxTokens ||
    !message?.trim()
  )
    throw new DeveloperError(
      "The provider did not return a billable response. Your credit hold will be released.",
      502,
      "provider_error",
    );
  return {
    provider,
    model: provider === "cloudflare" ? CF_MODEL : model,
    content: message,
    usage: {
      prompt_tokens: usage.prompt_tokens,
      completion_tokens: usage.completion_tokens,
    },
    finishReason: result.choices[0].finish_reason,
  };
}
