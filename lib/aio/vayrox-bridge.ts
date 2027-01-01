import { createHash, timingSafeEqual } from 'node:crypto';

export type VayroxAioInput = {prompt:string;context:string;memory:string;experience?:'video-drafts';webSearch?:boolean;stream?:boolean;newThread?:boolean;ownerExempt?:boolean};
export type VayroxProgress={stage:'searching'|'generating'}|{stage:'search_complete';count:number};
export type VayroxSource={title:string;url:string};
export type VayroxAnswer={text:string;sources?:VayroxSource[]};
export type BridgeDeps = {
  secret?:string;
  enabled:()=>Promise<boolean>;
  reserve:(input:VayroxAioInput)=>Promise<boolean>;
  generate:(input:VayroxAioInput,signal:AbortSignal,progress?:(event:VayroxProgress)=>void)=>Promise<string|VayroxAnswer>;
};
export class VayroxBridgeError extends Error {
  status:number;retryAfter?:number;
  constructor(status:number,message:string,retryAfter?:number){super(message);this.status=status;this.retryAfter=retryAfter;}
}
const json = (value:unknown,status:number,extra:Record<string,string>={}) => new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...extra}});
const digest=(s:string)=>createHash('sha256').update(s).digest();
export function trustedVayroxService(authorization:string|null,secret:string|undefined):boolean{
 if(!secret||!/^[a-f0-9]{64}$/.test(secret)||!authorization?.startsWith('Bearer '))return false;
 const token=authorization.slice(7);return /^[a-f0-9]{64}$/.test(token)&&timingSafeEqual(digest(token),digest(secret));
}
export function parseVayroxInput(body:unknown):VayroxAioInput {
 if(!body||typeof body!=='object'||Array.isArray(body))throw new VayroxBridgeError(400,'Invalid request.');
 const {prompt,context='',memory='',experience,webSearch,stream,newThread,ownerExempt}=body as Partial<VayroxAioInput>;
 if(typeof prompt!=='string'||!prompt.trim()||prompt.length>4000||typeof context!=='string'||context.length>300||typeof memory!=='string'||memory.length>12000)throw new VayroxBridgeError(400,'Invalid AI input.');
 if(experience!==undefined&&experience!=='video-drafts')throw new VayroxBridgeError(400,'Invalid experience.');
 if(webSearch!==undefined&&typeof webSearch!=='boolean')throw new VayroxBridgeError(400,'Invalid search preference.');
 if(stream!==undefined&&typeof stream!=='boolean')throw new VayroxBridgeError(400,'Invalid streaming preference.');
 if(newThread!==undefined&&typeof newThread!=='boolean')throw new VayroxBridgeError(400,'Invalid new thread preference.');
 if(ownerExempt!==undefined&&typeof ownerExempt!=='boolean')throw new VayroxBridgeError(400,'Invalid owner preference.');
 return {prompt:prompt.trim(),context,memory,...(experience?{experience}:{}),...(webSearch===undefined?{}:{webSearch}),...(stream===undefined?{}:{stream}),...(newThread===undefined?{}:{newThread}),...(ownerExempt===true?{ownerExempt:true}:{})};
}
export function splitThreadTitle(value:string,newThread:boolean|undefined){const trimmed=value.trim();if(!newThread)return {text:trimmed};const marker=/^CHAT_TITLE:[ \t]*([^\r\n]*)\r?\n?/i.exec(trimmed);if(!marker)return {text:trimmed};const raw=marker[1].trim(),text=trimmed.slice(marker[0].length).trim();const words=raw.split(/ +/).filter(Boolean);const valid=raw.length<=60&&words.length>=2&&words.length<=6&&/^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} ’'&–-]*$/u.test(raw);return {text,...(valid?{title:raw}:{})};}
function resultOf(generated:string|VayroxAnswer,input:VayroxAioInput){const {text,title}=splitThreadTitle(typeof generated==='string'?generated:generated.text,input.newThread);if(!text)throw new VayroxBridgeError(502,'Auronix Intelligence returned no answer.');const sources=typeof generated==='string'?[]:generated.sources||[];return {text,engine:'Auronix Intelligence',...(title?{title}:{}),...(sources.length?{sources}:{})};}
function streamAnswer(req:Request,input:VayroxAioInput,deps:BridgeDeps):Response{const encoder=new TextEncoder(),abort=new AbortController();let closed=false;const stop=()=>abort.abort(req.signal.reason);if(req.signal.aborted)stop();else req.signal.addEventListener('abort',stop,{once:true});const cleanup=()=>req.signal.removeEventListener('abort',stop);const body=new ReadableStream<Uint8Array>({start(controller){const send=(event:unknown)=>{if(!closed&&!abort.signal.aborted)controller.enqueue(encoder.encode(JSON.stringify(event)+'\n'));};void(async()=>{try{if(abort.signal.aborted)return;const generated=await deps.generate(input,abort.signal,event=>send({type:'status',...event}));send({type:'result',...resultOf(generated,input)});}catch(error){if(error instanceof VayroxBridgeError)send({type:'error',error:error.message,status:error.status,...(error.retryAfter?{retryAfter:error.retryAfter}:{})});else send({type:'error',error:'Auronix Intelligence is temporarily unavailable.',status:503});}finally{cleanup();if(!closed){closed=true;controller.close();}}})();},cancel(){closed=true;abort.abort();cleanup();}});return new Response(body,{headers:{'Content-Type':'application/x-ndjson; charset=utf-8','Cache-Control':'no-store','X-Accel-Buffering':'no'}});}
// Keep prompts out of diagnostics and never accept client-provided system instructions.
export async function handleVayroxBridge(req:Request,deps:BridgeDeps):Promise<Response>{
 if(!trustedVayroxService(req.headers.get('authorization'),deps.secret))return json({error:'Unauthorized.'},401);
 try{
  const length=Number(req.headers.get('content-length')||0);
  if(length>100000)throw new VayroxBridgeError(413,'Request too large.');
  const raw=await req.text();if(raw.length>50000)throw new VayroxBridgeError(413,'Request too large.');
  let body:unknown;try{body=JSON.parse(raw)}catch{throw new VayroxBridgeError(400,'Invalid JSON.');}
  const input=parseVayroxInput(body);
  if(!(await deps.enabled()))throw new VayroxBridgeError(503,'Auronix Intelligence is temporarily unavailable.');
  if(!(await deps.reserve(input)))throw new VayroxBridgeError(429,'VAYROX AI is busy. Please try again after the daily usage window resets.');
  if(input.stream===true)return streamAnswer(req,input,deps);return json(resultOf(await deps.generate(input,req.signal),input),200);
 }catch(error){
  if(error instanceof VayroxBridgeError)return json({error:error.message},error.status,error.retryAfter?{'Retry-After':String(error.retryAfter)}:{});
  return json({error:'Auronix Intelligence is temporarily unavailable.'},503);
 }
}
