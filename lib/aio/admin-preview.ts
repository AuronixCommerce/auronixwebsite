import {FILE_FORMATS} from './files/schema';
import {canAccessAioThree,samePreviewOrigin,previewProtectionRequest} from './preview-access';
import {protectPublicRequest} from '@/lib/server-protection';
import {requireAdmin} from '@/lib/server-auth';
import {availableAioModels,type AioModelId} from './models';
import {aioThreeLaunched} from './launch';
export const AIO_LAB_MODES=['aio-3','aio-2','aio-2-fast','aio-one'] as const;
// This marker exists only inside the server process. HTTP fields cannot forge it.
const verifiedPreviews=new WeakMap<Request,{mode:AioModelId;webSearch:boolean;query?:string;kind:'admin'|'early'}>();
export class AioPreviewInputError extends Error {}
export function adminAioPreviewMode(request:Request){return verifiedPreviews.get(request)?.mode;}
export function adminAioWebPreview(request:Request){const preview=verifiedPreviews.get(request);return preview?.webSearch?preview:undefined;}
export function isAdministratorAioPreview(request:Request){return verifiedPreviews.get(request)?.kind==='admin';}
export async function createAdminAioPreview(request:Request){return createPreviewRequest(request,'admin');}
export class AioPreviewAccessError extends Error {}
export async function createAccessAioPreview(request:Request){return createPreviewRequest(request,'early');}
async function createPreviewRequest(request:Request,kind:'admin'|'early'){
 if(kind==='admin')await requireAdmin(request);
 else if(!samePreviewOrigin(request)||!canAccessAioThree(request))throw new AioPreviewAccessError('Early access is required.');
 let input;
 try{const text=await request.text();if(text.length>260000)throw Error();input=JSON.parse(text);}catch{throw new AioPreviewInputError('Enter a valid test message.');}
 if(!input||typeof input!=='object'||Array.isArray(input))throw new AioPreviewInputError('Enter a valid test message.');
 if(kind==='early')await protectPublicRequest(previewProtectionRequest(request),'aio3-early-chat',input,{limit:30,windowMs:15*60000});
 const requested=input.model===undefined?'aio-3':input.model;
 const launched=aioThreeLaunched();
 const model=kind==='early'&&!launched?'aio-3':requested;
 if(!AIO_LAB_MODES.includes(model))throw new AioPreviewInputError('Choose an available AIO test mode.');
 if(kind==='early'&&launched&&!availableAioModels(true).some(item=>item.id===model))throw new AioPreviewInputError('Choose an available AIO model.');
 if(input.fileFormat!==undefined&&!FILE_FORMATS.includes(input.fileFormat))throw new AioPreviewInputError('Choose a supported file format.');
 const child=new Request(request.url,{method:'POST',headers:request.headers,signal:request.signal,body:JSON.stringify({
  pathname:'/aio/3',conversationId:input.conversationId,requestId:input.requestId,messages:input.messages,
  preferences:{model,fileFormat:input.fileFormat,tone:'professional',replyLength:input.replyLength==='brief'||input.replyLength==='detailed'?input.replyLength:'adaptive',saveHistory:false,shareDiagnostics:false,generateTitle:false},
  context:{pageTitle:'Private AIO model evaluation'},
 })});
 verifiedPreviews.set(child,{kind,mode:model,webSearch:input.webSearch===true,query:typeof input.searchQuery==='string'?input.searchQuery.slice(0,300):undefined});return child;
}
