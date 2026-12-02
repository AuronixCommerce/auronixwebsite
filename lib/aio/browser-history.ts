export const BROWSER_HISTORY_EVENT='aio-browser-history-updated';
export const LEGACY_CHAT_STORAGE_KEY='auronix-ai-local-memory-v1';
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
export type BrowserChatMessage={id:string;role:'user'|'assistant';content:string;[key:string]:any};
export type BrowserConversation={id:string;title:string;titleSource:'ai'|'manual'|'pending';titleTurns:number;createdAt:number;updatedAt:number;lastMessageAt:number;messages:BrowserChatMessage[]};
const active=new Map<string,BrowserConversation>();
const key=(owner:string)=>`auronix-aio-history-v2:${encodeURIComponent(owner)}`;
const id=()=>globalThis.crypto.randomUUID();
function cleanMessages(value:unknown):BrowserChatMessage[]{
 if(!Array.isArray(value))return [];
 return value.filter(m=>m&&['user','assistant'].includes(m.role)&&typeof m.content==='string'&&m.content.trim()&&!m.sessionBoundary).slice(-100).map(m=>{
  const safe:any={id:typeof m.id==='string'?m.id.slice(0,160):id(),role:m.role,content:m.content.slice(0,16000)};
  for(const field of ['answerSource','requestId','customerAction'])if(typeof m[field]==='string')safe[field]=m[field].slice(0,160);
  for(const field of ['interrupted','truncated','pinned'])if(typeof m[field]==='boolean')safe[field]=m[field];
  for(const field of ['sources','actions'])if(Array.isArray(m[field]))safe[field]=m[field].slice(0,8).filter((item:any)=>item&&typeof item==='object').map((item:any)=>Object.fromEntries(['id','title','sourceType','excerpt','route','url','lastUpdated','label','href','kind'].flatMap(k=>typeof item[k]==='string'?[[k,item[k].slice(0,k==='excerpt'?2000:500)]]:[])));
  return safe;
 });
}
export function readBrowserConversations(storage:Store,owner:string):BrowserConversation[]{
 try{const items=JSON.parse(storage.getItem(key(owner))||'[]');if(!Array.isArray(items))return [];
  return items.filter(c=>c&&typeof c.id==='string'&&typeof c.title==='string').map(c=>({...c,title:c.title.slice(0,100),titleSource:['ai','manual'].includes(c.titleSource)?c.titleSource:'pending',titleTurns:Number(c.titleTurns)||0,messages:cleanMessages(c.messages)})).filter(c=>c.messages.length).sort((a,b)=>b.lastMessageAt-a.lastMessageAt).slice(0,30);
 }catch{return [];}
}
function write(storage:Store,owner:string,items:BrowserConversation[]){
 try{const rows=items.filter(c=>c.messages.length).sort((a,b)=>b.lastMessageAt-a.lastMessageAt).slice(0,30);let json=JSON.stringify(rows);while(json.length>1800000){if(rows.length>1)rows.pop();else if(rows[0]?.messages.length>2)rows[0]={...rows[0],messages:rows[0].messages.slice(2)};else break;json=JSON.stringify(rows);}storage.setItem(key(owner),json);return true;}catch{return false;}
}
export function freshBrowserConversation(owner:string):BrowserConversation {
 const now=Date.now(),conversation:BrowserConversation={id:id(),title:'New conversation',titleSource:'pending',titleTurns:0,createdAt:now,updatedAt:now,lastMessageAt:now,messages:[]};active.set(owner,conversation);return conversation;
}
/** Document memory survives client navigation; a browser refresh creates a fresh document and chat. */
export function activeBrowserConversation(owner:string){return active.get(owner)||freshBrowserConversation(owner);}
export function rememberBrowserConversation(storage:Store,owner:string,conversation:BrowserConversation,persist=true){
 const item={...conversation,messages:cleanMessages(conversation.messages),updatedAt:Date.now(),lastMessageAt:Date.now()};active.set(owner,item);
 if(persist&&item.messages.length){const rows=readBrowserConversations(storage,owner).filter(c=>c.id!==item.id);write(storage,owner,[item,...rows]);}
}
export function updateBrowserConversationTitle(storage:Store,owner:string,conversationId:string,title:string,source:'ai'|'manual',turns=0){
 const rows=readBrowserConversations(storage,owner);for(const c of rows)if(c.id===conversationId&&(source==='manual'||c.titleSource!=='manual')){c.title=title.slice(0,100);c.titleSource=source;c.titleTurns=turns||c.titleTurns;}
 const current=active.get(owner);if(current?.id===conversationId&&(source==='manual'||current.titleSource!=='manual'))active.set(owner,{...current,title:title.slice(0,100),titleSource:source,titleTurns:turns||current.titleTurns});write(storage,owner,rows);
}
export function forgetBrowserConversation(storage:Store,owner:string,conversationId:string){write(storage,owner,readBrowserConversations(storage,owner).filter(c=>c.id!==conversationId));}
export function clearBrowserConversations(storage:Store,owner:string){try{storage.removeItem(key(owner));}catch{}}
export function migrateLegacyBrowserConversations(storage:Store,owner:string){
 try{const raw=JSON.parse(storage.getItem(LEGACY_CHAT_STORAGE_KEY)||'null');if(!Array.isArray(raw))return;
  const groups:any[][]=[[]];for(const m of raw){if(m?.sessionBoundary)groups.push([]);else groups[groups.length-1].push(m);}
  const old=readBrowserConversations(storage,owner);const now=Date.now();const imported=groups.map((messages,index)=>({id:id(),title:'Previous conversation',titleSource:'pending' as const,titleTurns:0,createdAt:now-groups.length+index,updatedAt:now-groups.length+index,lastMessageAt:now-groups.length+index,messages:cleanMessages(messages)})).filter(c=>c.messages.length);
  if(write(storage,owner,[...old,...imported]))storage.removeItem(LEGACY_CHAT_STORAGE_KEY);
 }catch{}
}
