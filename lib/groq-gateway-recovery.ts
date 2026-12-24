import Groq from "groq-sdk";

/** Server-side gateway recovery; never rotate credentials on quota errors. */
export function groqGatewayKeys(primary: string): string[] {
  return Array.from(new Set([primary, ...Array.from({ length: 5 }, (_, i) =>
    process.env["GROQ_API_KEY_" + (i + 1)] || ""
  )].map(key => key.trim()).filter(Boolean)));
}

export function isGroqGatewayError(error: unknown): boolean {
  const status = (error as { status?: unknown } | null)?.status;
  return status === 502 || status === 503 || status === 504;
}

/**
 * Retry only explicit upstream gateway/service failures before a result is
 * returned. Respect quota and authentication responses without switching keys.
 * The total timeout budget is shared across attempts.
 */
// Try the next key when this one is broken or the service fails.
// Rate limits (429) and bad requests still stop here.
function shouldTryNextKey(error: unknown): boolean {
  const status = (error as { status?: unknown } | null)?.status;
  return error instanceof Groq.APIConnectionError || status === 401 || status === 403 ||
    (typeof status === "number" && status >= 500);
}

export async function withGroqGatewayRecovery<T>(
  primary: string,
  timeoutMs: number,
  run: (client: Groq, remainingMs: number) => Promise<T>,
  signal?: AbortSignal,
  onAttempt?: (attempt: {slot:number;status:number;durationMs:number}) => void,
): Promise<T> {
  if (!primary.trim()) throw new Error("Primary Groq credential is not configured.");
  const keys = groqGatewayKeys(primary);
  const deadline = Date.now() + timeoutMs;
  let lastError: unknown;
  for (let index=0; index<keys.length; index++) {
    const key=keys[index];
    const slot=key===primary.trim()?1: Array.from({length:5},(_,i)=>process.env['GROQ_API_KEY_'+(i+1)]?.trim()).indexOf(key)+2;
    if (signal?.aborted) throw signal.reason ?? new Error("Request cancelled.");
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    const start=Date.now();
    try {
      // Share the time left, so one stalled key cannot use it all.
      const share=Math.ceil(remaining/(keys.length-index));
      const limit=Math.min(remaining,Math.max(share,5000));
      const result=await run(new Groq({ apiKey: key, maxRetries: 0, timeout: limit }), remaining);
      onAttempt?.({slot,status:200,durationMs:Date.now()-start});
      return result;
    } catch (error) {
      lastError = error;
      onAttempt?.({slot,status:Number((error as {status?:unknown}|null)?.status)||0,durationMs:Date.now()-start});
      if (signal?.aborted || !shouldTryNextKey(error)) throw error;
    }
  }
  throw lastError ?? new Error("Groq gateway request timed out.");
}
