import {requireAdmin} from '@/lib/server-auth';
import type {AioModelId} from './models';
export const AIO_LAB_MODES=['aio-3','aio-2','aio-2-fast','aio-one'] as const;
// This marker exists only inside the server process. HTTP fields cannot forge it.
const verifiedPreviews=new WeakMap<Request,{mode:AioModelId;webSearch:boolean;query?:string}>();
export class AioPreviewInputError extends Error {}
export function adminAioPreviewMode(request:Request){return verifiedPreviews.get(request)?.mode;}
export function adminAioWebPreview(request:Request){const preview=verifiedPreviews.get(request);return preview?.webSearch?preview:undefined;}
export async function createAdminAioPreview(request:Request){
 await requireAdmin(request);
 let input;
 try{const text=await request.text();if(text.length>260000)throw Error();input=JSON.parse(text);}catch{throw new AioPreviewInputError('Enter a valid test message.');}
 if(!input||typeof input!=='object'||Array.isArray(input))throw new AioPreviewInputError('Enter a valid test message.');
 const model=input.model===undefined?'aio-3':input.model;
 if(!AIO_LAB_MODES.includes(model))throw new AioPreviewInputError('Choose an available AIO test mode.');
 const child=new Request(request.url,{method:'POST',headers:request.headers,signal:request.signal,body:JSON.stringify({
  pathname:'/aio/3',conversationId:input.conversationId,requestId:input.requestId,messages:input.messages,
  preferences:{model,tone:'professional',replyLength:input.replyLength==='brief'||input.replyLength==='detailed'?input.replyLength:'adaptive',saveHistory:false,shareDiagnostics:false,generateTitle:false},
  context:{pageTitle:'Private AIO model evaluation'},
 })});
 verifiedPreviews.set(child,{mode:model,webSearch:input.webSearch===true,query:typeof input.searchQuery==='string'?input.searchQuery.slice(0,300):undefined});return child;
}
