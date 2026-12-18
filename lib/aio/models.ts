import {aioThreeLaunched} from './launch';
export const AIO_MODELS = [
  { id: "aio-one", name: "AIO One", label: "Considered · final chapter", description: "The original Auronix intelligence experience, designed for considered, concise answers. Retires from website chat on December 20, 2026." },
  { id: "aio-3", name: "AIO 3", label: "Advanced reasoning", description: "The next chapter of Auronix Intelligence, designed for deeper reasoning and more considered answers." },
  { id: "aio-2", name: "AIO 2", label: "Balanced", description: "Auronix’s balanced intelligence experience for explanations, comparisons, and thoughtful guidance." },
  { id: "aio-2-fast", name: "AIO 2 Fast", label: "Quick answers", description: "Auronix’s streamlined intelligence experience for quick questions, navigation, and everyday assistance." },
] as const;
export type AioModelId = (typeof AIO_MODELS)[number]["id"];
export function availableAioModels(launched:boolean){
 return AIO_MODELS.filter(model=>model.id!==(launched?'aio-one':'aio-3'));
}
export function normalizeAioModelId(value:unknown,launched=aioThreeLaunched()):AioModelId{
 if(value==='aio-one'||value==='aio-3')return launched?'aio-3':'aio-one';
 return value==='aio-2-fast'?'aio-2-fast':'aio-2';
}
export function resolveAioModel(value:unknown,settings:Record<string,unknown>,launched=aioThreeLaunched()):string|undefined{
 const mode=normalizeAioModelId(value,launched);
 const candidate=mode==='aio-3'?(settings.aioThreeModel||'openai/gpt-oss-120b'):mode==='aio-one'?(settings.aioOneModel||'openai/gpt-oss-20b'):mode==='aio-2-fast'?(settings.aioFastModel||'openai/gpt-oss-20b'):settings.aioModel;
 return typeof candidate==='string'&&candidate.trim()?candidate.trim():undefined;
}
