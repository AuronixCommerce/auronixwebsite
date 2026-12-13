import {aioThreeLaunched} from './launch';
export const AIO_MODELS = [
  { id: "aio-one", name: "AIO One", label: "Considered · final chapter", description: "More preparation and a focused answer. Retires from website chat on December 20, 2026." },
  { id: "aio-3", name: "AIO 3", label: "Advanced reasoning", description: "A more considered website chat mode with high reasoning effort and a larger bounded response budget." },
  { id: "aio-2", name: "AIO 2", label: "Balanced", description: "For explanations, comparisons, and thoughtful guidance." },
  { id: "aio-2-fast", name: "AIO 2 Fast", label: "Quick answers", description: "For navigation, short questions, and everyday support." },
] as const;
export type AioModelId = (typeof AIO_MODELS)[number]["id"];
export function availableAioModels(launched:boolean){
 return AIO_MODELS.filter(model=>model.id!==(launched?'aio-one':'aio-3'));
}
export function normalizeAioModelId(value:unknown,launched=aioThreeLaunched()):AioModelId{
 if(value==='aio-one'||value==='aio-3')return launched?'aio-3':'aio-one';
 return value==='aio-2-fast'?'aio-2-fast':'aio-2';
}
export function resolveAioModel(value:unknown,settings:Record<string,unknown>):string|undefined{
 const mode=normalizeAioModelId(value);
 const candidate=mode==='aio-3'?(settings.aioOneModel||'openai/gpt-oss-20b'):mode==='aio-one'?(settings.aioOneModel||'openai/gpt-oss-20b'):mode==='aio-2-fast'?(settings.aioFastModel||'openai/gpt-oss-20b'):settings.aioModel;
 return typeof candidate==='string'&&candidate.trim()?candidate.trim():undefined;
}
