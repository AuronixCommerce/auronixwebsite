export type TicketMessageView = {
  role: "customer" | "admin" | "ai";
  content: string;
  createdAt: number;
  automated?: boolean;
  source?: string;
  autoReplyAllowed?: boolean;
  attachmentNames?: string[];
};
export type AdminTicketView = {
  id: string;
  name: string;
  email: string;
  category: string;
  subject: string;
  message: string;
  status: string;
  createdAt: number;
  updatedAt: number;
  automatedResponse?: boolean;
  lastResponse?: string;
  respondedAt?: number;
  messages: Record<string, TicketMessageView>;
  handoff?: { summary:string; messages:Array<{role:string;content:string}>; consentedAt:number };
};
const string=(v:unknown)=>typeof v==="string"?v:"";
const number=(v:unknown)=>{const n=Number(v);return Number.isFinite(n)&&n>=0?n:0;};
const record=(v:unknown):Record<string,unknown>|null=>v!==null&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:null;
export const validTicketId=(id:unknown):id is string=>typeof id==="string"&&/^[a-zA-Z0-9_-]{1,160}$/.test(id)&&!["constructor","prototype","__proto__"].includes(id);
function ticketMessages(value:unknown,staff:boolean):Record<string,TicketMessageView>{
  const result:Record<string,TicketMessageView>=Object.create(null);
  for(const [id,raw] of Object.entries(record(value)||{})){
    const m=record(raw);
    if(!m||!validTicketId(id)||!string(m.content).trim()||(!staff&&m.visibility==="internal"))continue;
    const role=m.role==="ai"?"ai":m.role==="admin"||m.role==="agent"?"admin":"customer";
    result[id]={role,content:string(m.content),createdAt:number(m.createdAt),
      ...(typeof m.automated==="boolean"?{automated:m.automated}:{}),
      ...(staff&&typeof m.source==="string"?{source:m.source}:{}),
      ...(staff&&typeof m.autoReplyAllowed==="boolean"?{autoReplyAllowed:m.autoReplyAllowed}:{}),
      ...(staff&&Array.isArray(m.attachmentNames)?{attachmentNames:m.attachmentNames.filter((x):x is string=>typeof x==="string")}:{}),
    };
  }
  return result;
}
export function projectAdminTicket(id:string,value:unknown):AdminTicketView|null{
  const t=record(value);if(!t||!validTicketId(id))return null;
  const handoff=record(t.handoff);
  return {id,name:string(t.name),email:string(t.email),category:string(t.category),subject:string(t.subject),
    message:string(t.message),status:string(t.status)||"unknown",createdAt:number(t.createdAt),updatedAt:number(t.updatedAt),
    ...(typeof t.automatedResponse==="boolean"?{automatedResponse:t.automatedResponse}:{}),
    ...(typeof t.lastResponse==="string"?{lastResponse:t.lastResponse}:{}),
    ...(t.respondedAt!=null?{respondedAt:number(t.respondedAt)}:{}),
    messages:ticketMessages(t.messages,true),
    ...(handoff&&Array.isArray(handoff.messages)?{handoff:{summary:string(handoff.summary),consentedAt:number(handoff.consentedAt),messages:handoff.messages.flatMap(raw=>{const m=record(raw);return m&&typeof m.content==="string"?[{role:string(m.role),content:m.content}]:[]})}}:{}),
  };
}
export function projectAdminTickets(raw:unknown):AdminTicketView[]{
  return Object.entries(record(raw)||{}).flatMap(([id,value])=>{const ticket=projectAdminTicket(id,value);return ticket?[ticket]:[]})
    .sort((a,b)=>(b.updatedAt||b.createdAt)-(a.updatedAt||a.createdAt)||a.id.localeCompare(b.id));
}
export function projectSellerTicket(id:string,value:unknown,uid:string){
  const t=record(value);if(!t||t.sellerUid!==uid||!validTicketId(id))return null;
  const admin=projectAdminTicket(id,t);if(!admin)return null;
  // No reply token hashes, mail threading identifiers, internal notes or automation state cross this boundary.
  const {handoff:_,messages:__,...base}=admin;
  return {...base,sellerUid:uid,...(typeof t.sellerEmail==="string"?{sellerEmail:t.sellerEmail}:{}),
    ...(typeof t.priority==="string"?{priority:t.priority}:{}),
    ...(typeof t.rating==="number"?{rating:t.rating}:{}),
    messages:ticketMessages(t.messages,false)};
}
export function projectCustomerMessages(value:unknown){
  return Object.entries(ticketMessages(value,false)).map(([id,message])=>({...message,id})).sort((a,b)=>a.createdAt-b.createdAt);
}
const reply=(body:Record<string,unknown>,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store","Vary":"Authorization, Cookie"}});
export async function handleAdminTicketRead(request:Request,deps:{
  authorize:(request:Request)=>Promise<unknown>;
  readTickets:()=>Promise<unknown>;
}){
  if(request.headers.get("sec-fetch-site")==="cross-site")return reply({error:"Invalid origin."},403);
  try{await deps.authorize(request);}catch{return reply({error:"Admin access with a valid security session is required."},401);}
  try{
    const view=new URL(request.url).searchParams.get("view")||"list";
    if(view!=="list"&&view!=="count")return reply({error:"Invalid ticket view."},400);
    const raw=await deps.readTickets();
    if(view==="count")return reply({count:Object.keys(record(raw)||{}).length});
    return reply({tickets:projectAdminTickets(raw)});
  }catch{return reply({error:"Unable to load support tickets. Please refresh and retry."},503);}
}
