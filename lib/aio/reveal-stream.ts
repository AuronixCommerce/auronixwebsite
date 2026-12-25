import type { AioStreamEvent } from './types';

/** Preserve SSE order and exact text, but reveal complete words rather than arbitrary chunks. */
export async function* revealAioWords(events: AsyncIterable<AioStreamEvent>, signal: AbortSignal, interval = 55): AsyncGenerator<AioStreamEvent> {
  const reduced = typeof window !== 'undefined' && (window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.acReduceMotion === 'true');
  if (reduced) { for await (const event of events) { yield event; } return; }
  let pending = '';
  let last = 0;
  const wait = async (ms: number) => {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
    if (ms <= 0) return;
    await new Promise<void>((resolve, reject) => {
      const abort = () => { clearTimeout(timer); signal.removeEventListener('abort', abort); reject(new DOMException('Aborted', 'AbortError')); };
      const timer = setTimeout(() => { signal.removeEventListener('abort', abort); resolve(); }, ms);
      signal.addEventListener('abort', abort, { once: true });
    });
  };
  async function* flush(final: boolean): AsyncGenerator<AioStreamEvent> {
    const pieces: string[] = pending.match(/\S+\s+|^\s+/gu) || [];
    const consumed = pieces.join('').length;
    if (final && consumed < pending.length) pieces.push(pending.slice(consumed));
    pending = final ? '' : pending.slice(consumed);
    // Bound the animation backlog for large chunks while preserving every character.
    const batch = Math.max(1, Math.ceil(pieces.length / 24));
    for (let i = 0; i < pieces.length; i += batch) {
      await wait(Math.max(0, interval - (Date.now() - last)));
      last = Date.now();
      yield { type: 'token', token: pieces.slice(i, i + batch).join('') };
    }
  }
  for await (const event of events) {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
    if (event.type === 'token') { pending += event.token; yield* flush(false); }
    else if (event.type === 'message_complete') { yield* flush(true); if (last) await wait(Math.max(0, 550 - (Date.now() - last))); yield event; }
    else yield event;
  }
  yield* flush(true);
}
