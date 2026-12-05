import type { AioModelId } from './models';
import type { AioStreamEvent } from './types';
/** Preparation happens at the provider. Never simulate it by delaying visible characters. */
export async function* paceAioEvents(events:AsyncIterable<AioStreamEvent>,_model:AioModelId,signal:AbortSignal,_wait?:unknown):AsyncGenerator<AioStreamEvent> {
  for await(const event of events){
    if(signal.aborted)throw new DOMException('Aborted','AbortError');
    yield event;
  }
}
