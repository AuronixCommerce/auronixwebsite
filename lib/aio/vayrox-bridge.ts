import { createHash, timingSafeEqual } from 'node:crypto';

export type VayroxAioInput = {prompt:string;context:string;memory:string;experience?:'video-drafts';webSearch?:boolean};
export type VayroxSource={title:string;url:string};
export type VayroxAnswer={text:string;sources?:VayroxSource[]};
export type BridgeDeps = {
  secret?:string;
  enabled:()=>Promise<boolean>;
  reserve:()=>Promise<boolean>;
  generate:(input:VayroxAioInput,signal:AbortSignal)=>Promise<string|VayroxAnswer>;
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
 const {prompt,context='',memory='',experience,webSearch}=body as Partial<VayroxAioInput>;
 if(typeof prompt!=='string'||!prompt.trim()||prompt.length>4000||typeof context!=='string'||context.length>300||typeof memory!=='string'||memory.length>12000)throw new VayroxBridgeError(400,'Invalid AI input.');
 if(experience!==undefined&&experience!=='video-drafts')throw new VayroxBridgeError(400,'Invalid experience.');
 if(webSearch!==undefined&&typeof webSearch!=='boolean')throw new VayroxBridgeError(400,'Invalid search preference.');
 return {prompt:prompt.trim(),context,memory,...(experience?{experience}:{}),...(webSearch===undefined?{}:{webSearch})};
}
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
  if(!(await deps.reserve()))throw new VayroxBridgeError(429,'VAYROX AI is busy. Please try again after the daily usage window resets.');
  const generated=await deps.generate(input,req.signal);const answer=(typeof generated==='string'?generated:generated.text).trim();if(!answer)throw new VayroxBridgeError(502,'Auronix Intelligence returned no answer.');
  const sources=typeof generated==='string'?[]:generated.sources||[];return json({text:answer,engine:'Auronix Intelligence',...(sources.length?{sources}:{})},200);
 }catch(error){
  if(error instanceof VayroxBridgeError)return json({error:error.message},error.status,error.retryAfter?{'Retry-After':String(error.retryAfter)}:{});
  return json({error:'Auronix Intelligence is temporarily unavailable.'},503);
 }
}
