import {CF_MODEL,cloudflareChat,cloudflareReady,canFailOver} from "./cloudflare";
import { withGroqGatewayRecovery } from "@/lib/groq-gateway-recovery";
import {createHash} from "node:crypto";
import type { AioProviderInfo, AioProviderRequest } from "@/lib/aio/types";

export interface AIProvider {
  readonly name: string;
  readonly supportsTools: boolean;
  readonly supportsVision: boolean;
  generate(
    request: AioProviderRequest,
  ): Promise<{ text: string; info: AioProviderInfo }>;
  stream(
    request: AioProviderRequest,
  ): AsyncGenerator<{
    token: string;
    info: AioProviderInfo;
    finishReason?: string | null;
  }>;
}

export class AioProviderError extends Error {
  constructor(
    message: string,
    public code:
      | "not_configured"
      | "rate_limited"
      | "unavailable"
      | "auth"
      | "timeout"
      | "context_too_long"
      | "request_too_large"
      | "empty_response"
      | "stream_interrupted"
      | "unknown" = "unknown",
    public retryAfterMs?: number,
  ) {
    super(message);
  }
}

// One deadline covers credential recovery, model fallback and streamed content.
// Race reads as well as requests: an upstream stream can stall after its headers.
function providerBudget(request: AioProviderRequest) {
  const deadline = Math.min(request.deadlineMs ?? Infinity, Date.now() + 45000);
  const controller = new AbortController();
  const timeout = () => new AioProviderError('AIO took too long to respond. Please retry.', 'timeout');
  const cancel = () => controller.abort(request.signal?.reason);
  if (request.signal?.aborted) cancel();
  else request.signal?.addEventListener('abort', cancel, {once: true});
  const timer = setTimeout(() => controller.abort(timeout()), Math.max(0, deadline - Date.now()));
  function check() {
    if (!controller.signal.aborted && Date.now() >= deadline) controller.abort(timeout());
    if (controller.signal.aborted) throw controller.signal.reason;
  }
  function run<T>(operation: PromiseLike<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      const finish = (action: (value: any) => void, value: unknown) => {
        controller.signal.removeEventListener('abort', aborted);
        action(value);
      };
      const aborted = () => finish(reject, controller.signal.reason);
      controller.signal.addEventListener('abort', aborted, {once: true});
      // Attach both handlers even if already aborted, so late failures are consumed.
      Promise.resolve(operation).then(value => {
        try {check(); finish(resolve, value);} catch (error) {finish(reject, error);}
      }, error => finish(reject, error));
      try {check();} catch (error) {finish(reject, error);}
    });
  }
  return {
    signal: controller.signal,
    remaining() {check(); return deadline - Date.now();},
    check,
    run,
    dispose() {
      clearTimeout(timer);
      request.signal?.removeEventListener('abort', cancel);
      controller.abort();
    },
  };
}

async function* timedChunks<T>(source: AsyncIterable<T>, budget: ReturnType<typeof providerBudget>) {
  const iterator = source[Symbol.asyncIterator]();
  try {
    while (true) {
      budget.check();
      const next = await budget.run(iterator.next());
      if (next.done) return;
      yield next.value;
    }
  } finally {
    // Do not wait on a return queued behind a stalled upstream read.
    void Promise.resolve(iterator.return?.()).catch(() => undefined);
  }
}

// Best-effort per-instance backpressure. Never store prompts, answers or raw keys.
const modelCooldowns=new Map<string,number>();
function retryDelay(error:unknown){
 const headers=(error as {headers?:Headers|Record<string,string>})?.headers;
 const value=headers&&typeof (headers as Headers).get==='function'?(headers as Headers).get('retry-after'):(headers as Record<string,string>|undefined)?.['retry-after'];
 const seconds=value&&/^\d+(?:\.\d+)?$/.test(value)?Number(value):value?(Date.parse(value)-Date.now())/1000:15;
 return Math.min(86400,Math.max(1,Math.ceil(Number.isFinite(seconds)?seconds:15)));
}

type ProviderConfig = {
  provider: string;
  apiKey: string;
  model: string;
  fallbackModel?: string;
};

function safeModel(value: string | undefined, fallback: string) {
  const normalized = value?.trim();
  if (
    !normalized ||
    normalized.length > 160 ||
    !/^[a-zA-Z0-9._:/-]+$/.test(normalized)
  ) {
    return fallback;
  }
  return normalized;
}

export function getAioProviderConfig(overrides?: {
  model?: string;
  fallbackModel?: string;
}): ProviderConfig {
  const provider = (process.env.AIO_PROVIDER || "groq").trim().toLowerCase();
  const apiKey = (
    process.env.AIO_API_KEY ||
    process.env.GROQ_API_KEY ||
    ""
  ).trim();
  const defaultModel = safeModel(
    process.env.AIO_MODEL || process.env.GROQ_MODEL,
    "openai/gpt-oss-120b",
  );

  const model = safeModel(overrides?.model, defaultModel);
  const fallbackCandidate =
    overrides?.fallbackModel || process.env.AIO_FALLBACK_MODEL || "";
  const fallbackModel = fallbackCandidate
    ? safeModel(fallbackCandidate, "")
    : undefined;

  return {
    provider,
    apiKey,
    model,
    fallbackModel:
      fallbackModel && fallbackModel !== model ? fallbackModel : undefined,
  };
}

function normalizeProviderError(error: unknown): AioProviderError {
  if(error instanceof AioProviderError)return error;
  const message = error instanceof Error ? error.message : String(error || "");
  const lower = message.toLowerCase();

  if((error as {status?:unknown}|null)?.status===413)return new AioProviderError('This request exceeds the provider input or token limit. Shorten the question, use fewer sources, or choose a brief response.','request_too_large');
  if(lower.includes('empty stream')||lower.includes('empty response'))return new AioProviderError('The model returned no visible answer within its response budget. Try a narrower question or a brief response.','empty_response');
  if ((error as {status?:unknown}|null)?.status===429 || lower.includes("429") || lower.includes("rate limit")) {
    return new AioProviderError(
      `AIO is temporarily busy. Please try again in ${retryDelay(error)} seconds.`,
      "rate_limited",
      retryDelay(error)*1000,
    );
  }
  if (
    lower.includes("401") ||
    lower.includes("403") ||
    lower.includes("api key") ||
    lower.includes("authentication")
  ) {
    return new AioProviderError("AIO is temporarily unavailable.", "auth");
  }
  if (lower.includes("timeout") || lower.includes("timed out")) {
    return new AioProviderError(
      "AIO took too long to respond. Please retry.",
      "timeout",
    );
  }
  if (
    lower.includes("context") &&
    (lower.includes("long") || lower.includes("length"))
  ) {
    return new AioProviderError(
      "This conversation is too long to process in one request.",
      "context_too_long",
    );
  }
  if (
    lower.includes("503") ||
    lower.includes("502") ||
    lower.includes("504") ||
    lower.includes("unavailable")
  ) {
    return new AioProviderError(
      "AIO is temporarily unavailable. Please try again.",
      "unavailable",
    );
  }

  return new AioProviderError(
    "AIO is temporarily unable to respond. Please try again.",
    "unknown",
  );
}

class GroqAioProvider implements AIProvider {
  readonly name = "groq";
  readonly supportsTools = false;
  readonly supportsVision = false;

  private apiKey: string;
  private quotaScope: string;
  private model: string;
  private fallbackModel?: string;

  constructor(config: ProviderConfig) {
    if (!config.apiKey) {
      throw new AioProviderError("AIO is not configured.", "not_configured");
    }

    // The model fallback below owns retries; avoid the SDK retrying a 429 first.
    this.apiKey = config.apiKey;
    this.quotaScope=createHash('sha256').update(config.apiKey).digest('hex').slice(0,24);
    this.model = config.model;
    this.fallbackModel = config.fallbackModel;
  }

  private coolingDown(model:string){
    const key=this.quotaScope+':'+model,until=modelCooldowns.get(key)||0;
    if(until<=Date.now()){modelCooldowns.delete(key);return null;}
    return new AioProviderError(`AIO is temporarily busy. Please try again in ${Math.ceil((until-Date.now())/1000)} seconds.`,'rate_limited',until-Date.now());
  }
  private failed(model:string,error:unknown){
    const normalized=normalizeProviderError(error);
    if(cloudflareReady() && !canFailOver(error)){
      if(normalized.code==="context_too_long"||normalized.code==="request_too_large")return normalized;
      return new AioProviderError("AIO cannot complete this request.","unknown");
    }
    if(canFailOver(error)&&normalized.code==="unknown")return new AioProviderError("AIO temporarily unavailable.","unavailable");
    if(normalized.code==='rate_limited'){
      if(modelCooldowns.size>128)modelCooldowns.forEach((until,key)=>{if(until<=Date.now())modelCooldowns.delete(key);});
      if(modelCooldowns.size<256)modelCooldowns.set(this.quotaScope+':'+model,Date.now()+(normalized.retryAfterMs ?? retryDelay(error)*1000));
    }
    return normalized;
  }

  private commonArgs(request: AioProviderRequest, model: string) {
    return {
      model,
      messages: request.messages,
      temperature: Math.min(Math.max(request.temperature ?? 0.2, 0), 1),
      max_completion_tokens: Math.min(Math.max(request.maxTokens, 120), 4000),
      ...(model.startsWith("openai/gpt-oss-")
        ? { reasoning_effort: request.reasoningEffort || "medium" as const, include_reasoning: false }
        : {}),
    };
  }

  async generate(request: AioProviderRequest) {
    const budget = providerBudget(request);
    try {
    const models = [
      request.model || this.model,
      request.fallbackModel || this.fallbackModel,
    ].filter(
      (value, index, list): value is string =>
        Boolean(value) && list.indexOf(value) === index,
    );

    let lastError: unknown = null;

    for (let index = 0; index < models.length; index += 1) {
      const model = models[index];
      const cooldown=this.coolingDown(model);if(cooldown){lastError=cooldown;continue;}
      try {
        const completion = await budget.run(withGroqGatewayRecovery(
          this.apiKey, budget.remaining(),
          (client, timeout) => client.chat.completions.create(
            { ...this.commonArgs(request, model), stream: false },
            { signal: budget.signal, timeout },
          ),
          budget.signal,
          attempt=>request.onAttempt?.({...attempt,model}),
        ));
        if ("choices" in completion) {
          const choice=completion.choices?.[0];
          if(String(choice?.finish_reason)==="content_filter" || (choice?.message && "refusal" in choice.message && choice.message.refusal))throw Error("Content filter");
          const text = completion.choices?.[0]?.message?.content?.trim() || "";
          if (text) {
            return {
              text,
              info: {
                provider: this.name,
                model,
                fallbackModel: this.fallbackModel,
                usedFallback: index > 0,
              },
            };
          }
        }
        lastError = new Error("Provider returned an empty response.");
      } catch (error) {
        budget.check();
        lastError = this.failed(model,error);
        if((lastError as AioProviderError).code==='auth')break;
      }
    }

    throw normalizeProviderError(lastError);
    } finally {budget.dispose();}
  }

  async *stream(request: AioProviderRequest) {
    const budget = providerBudget(request);
    try {
    const models = [
      request.model || this.model,
      request.fallbackModel || this.fallbackModel,
    ].filter(
      (value, index, list): value is string =>
        Boolean(value) && list.indexOf(value) === index,
    );

    let lastError: unknown = null;

    for (let index = 0; index < models.length; index += 1) {
      const model = models[index];
      const cooldown=this.coolingDown(model);if(cooldown){lastError=cooldown;continue;}
      let emitted = false;

      try {
        const stream = await budget.run(withGroqGatewayRecovery(
          this.apiKey, budget.remaining(),
          (client, timeout) => client.chat.completions.create(
            { ...this.commonArgs(request, model), stream: true },
            { signal: budget.signal, timeout },
          ),
          budget.signal,
          attempt=>request.onAttempt?.({...attempt,model}),
        ));

        for await (const chunk of timedChunks(stream, budget)) {
          const token = chunk.choices?.[0]?.delta?.content || "";
          const finishReason = chunk.choices?.[0]?.finish_reason;
          const delta=chunk.choices?.[0]?.delta;
          if(String(finishReason)==="content_filter" || (delta && "refusal" in delta && delta.refusal))throw Error("Content filter");
          if(!emitted && !token.trim())continue;
          if (!token && !finishReason) continue;
          if (token) emitted = true;
          yield {
            token,
            finishReason,
            info: {
              provider: this.name,
              model,
              fallbackModel: this.fallbackModel,
              usedFallback: index > 0,
            },
          };
        }

        if (emitted) return;
        lastError = new Error("Provider returned an empty stream.");
      } catch (error) {
        budget.check();
        lastError = this.failed(model,error);
        if (emitted) {
          if((lastError as AioProviderError).code==='unknown')throw new AioProviderError('The reply stream was interrupted. Continue from the partial answer or retry.','stream_interrupted');
          throw lastError;
        }
        if((lastError as AioProviderError).code==='auth')break;
      }
    }

    throw normalizeProviderError(lastError);
    } finally {budget.dispose();}
  }
}

export function createAioProvider(overrides?: {
  model?: string;
  fallbackModel?: string;
}): AIProvider {
  const config = getAioProviderConfig(overrides);

  if (config.provider !== "groq") {
    throw new AioProviderError(
      `Unsupported AIO provider: ${config.provider}`,
      "not_configured",
    );
  }

  if (!cloudflareReady()) return new GroqAioProvider(config);
  return new FailoverProvider(new GroqAioProvider({...config,fallbackModel:undefined}));
}

export function isAioConfigured() {
  const config = getAioProviderConfig();
  return config.provider === "groq" && Boolean(config.apiKey);
}

// Reserve time for Cloudflare only until the first visible Groq token.
// Keep the caller's original deadline and abort signal throughout.
function primaryWindow(
  request: AioProviderRequest,
  budget: ReturnType<typeof providerBudget>,
) {
  const controller = new AbortController();
  const cancel = () => controller.abort(budget.signal.reason);
  const remaining = budget.remaining();
  budget.signal.addEventListener("abort", cancel, { once: true });
  const timer = setTimeout(
    () =>
      controller.abort(new AioProviderError("Primary timed out.", "timeout")),
    Math.min(12000, remaining * 0.6),
  );
  return {
    request: {
      ...request,
      signal: controller.signal,
      fallbackModel: undefined,
    },
    started() {
      clearTimeout(timer);
    },
    dispose() {
      clearTimeout(timer);
      budget.signal.removeEventListener("abort", cancel);
      controller.abort();
    },
  };
}
const fallbackInfo = {
  provider: "cloudflare",
  model: CF_MODEL,
  fallbackModel: CF_MODEL,
  usedFallback: true,
};
function fallbackInput(request: AioProviderRequest) {
  return {
    ...request,
    maxTokens: Math.min(4000, Math.max(120, request.maxTokens)),
    temperature: Math.min(1, Math.max(0, request.temperature ?? 0.2)),
  };
}
class FailoverProvider implements AIProvider {
  readonly name = "groq";
  readonly supportsTools = false;
  readonly supportsVision = false;
  constructor(private primary: AIProvider) {}
  async generate(request: AioProviderRequest) {
    const budget = providerBudget(request);
    try {
      const window = primaryWindow(request, budget);
      try {
        return await this.primary.generate(window.request);
      } catch (error) {
        budget.check();
        if (!canFailOver(error)) throw error;
      } finally {
        window.dispose();
      }
      try {
        const response = await budget.run(
          cloudflareChat(fallbackInput(request), false, budget.signal),
        );
        const text = response.choices?.[0]?.message?.content?.trim();
        if (!text) throw Error("Empty response");
        return { text, info: fallbackInfo };
      } catch (error) {
        budget.check();
        throw normalizeProviderError(error);
      }
    } finally {
      budget.dispose();
    }
  }
  async *stream(request: AioProviderRequest) {
    const budget = providerBudget(request);
    try {
      const window = primaryWindow(request, budget);
      let emitted = false;
      try {
        for await (const part of this.primary.stream(window.request)) {
          window.started();
          emitted = true;
          yield part;
        }
        return;
      } catch (error) {
        budget.check();
        if (emitted || !canFailOver(error)) throw error;
      } finally {
        window.dispose();
      }
      try {
        const stream = await budget.run(
          cloudflareChat(fallbackInput(request), true, budget.signal),
        );
        let finished = false;
        for await (const chunk of timedChunks(stream, budget)) {
          const choice = chunk.choices?.[0];
          const token = choice?.delta?.content || "";
          const finishReason = choice?.finish_reason;
          if (finishReason) finished = true;
          if (!emitted && !token.trim()) continue;
          if (!token && !finishReason) continue;
          emitted = true;
          yield { token, finishReason, info: fallbackInfo };
        }
        if (!emitted) throw Error("Empty stream");
        if (!finished) throw Error("Interrupted stream");
      } catch (error) {
        budget.check();
        if (emitted)
          throw new AioProviderError(
            "Reply interrupted. Please retry.",
            "stream_interrupted",
          );
        throw normalizeProviderError(error);
      }
    } finally {
      budget.dispose();
    }
  }
}
