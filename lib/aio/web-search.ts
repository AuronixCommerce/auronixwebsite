import {containsPrivateSearchData} from '@/lib/search-privacy';
import {suppressesWebSearch} from './files/schema';
import type {AioSource} from './types';
import {SNUZEIIII_SEARCH_URL} from '@/lib/snuzeiiii';
export function webSearchQuery(value:string){return value.replace(/[\u0000-\u001f]/g,' ').trim().slice(0,300).split(/\s+/).slice(0,60).join(' ');}
export function publicWebUrl(value:unknown):string|null{
 if(typeof value!=='string'||value.length>2000)return null;
 try{const url=new URL(value),host=url.hostname.toLowerCase();if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.port||!host.includes('.')||host.endsWith('.local')||host.endsWith('.internal')||/^localhost\.?$|^(?:127|10|0|169\.254|192\.168)\.|^172\.(?:1[6-9]|2\d|3[01])\.|^\[/.test(host))return null;return url.href;}catch{return null;}
}
export function normalizeWebResults(value:unknown):AioSource[]{
 if(!value||typeof value!=='object'||!Array.isArray((value as {results?:unknown}).results))throw Error('Invalid search response');
 const seen=new Set<string>();const sources:AioSource[]=[];
 for(const item of (value as {results:unknown[]}).results.slice(0,10)){
  if(!item||typeof item!=='object')continue;const row=item as Record<string,unknown>,url=publicWebUrl(row.url);if(!url||seen.has(url)||typeof row.title!=='string')continue;seen.add(url);
  sources.push({id:`web:${sources.length+1}`,title:row.title.slice(0,240),url,sourceType:'website',excerpt:typeof row.description==='string'?row.description.slice(0,1400):''});
 }
 return sources;
}
/** Best matches first, at most two pages per site, ids renumbered to match citations. */
export function rankWebResults(query:string,sources:AioSource[]):AioSource[]{
 const clean=(text='')=>text.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#0?39;/g,"'").replace(/\s+/g,' ').trim();
 const terms=Array.from(new Set(query.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[]));
 const perHost=new Map<string,number>();
 return sources.map((source,rank)=>{
  const title=clean(source.title),excerpt=clean(source.excerpt);
  const score=terms.reduce((sum,term)=>sum+(title.toLowerCase().includes(term)?3:0)+(excerpt.toLowerCase().includes(term)?1:0),0)+(excerpt?2:0)-rank*.5;
  return {source:{...source,title,excerpt},score};
 }).sort((a,b)=>b.score-a.score).map(item=>item.source).filter(source=>{
  const host=new URL(source.url!).hostname.replace(/^www\./,''),count=perHost.get(host)||0;
  perHost.set(host,count+1);return count<2;
 }).map((source,index)=>({...source,id:`web:${index+1}`}));
}
export async function searchSnuzeiiii(query:string,signal:AbortSignal,fetcher:typeof fetch=fetch){
 if(containsPrivateSearchData(query))throw Error('Private search query');
 const controller=new AbortController(),stop=()=>controller.abort();if(signal.aborted)controller.abort();signal.addEventListener('abort',stop,{once:true});const timer=setTimeout(stop,10000);
 try{
  const url=new URL('/api/search',SNUZEIIII_SEARCH_URL);url.search=new URLSearchParams({q:webSearchQuery(query),type:'web',page:'1',safe:'strict'}).toString();
  const request=()=>fetcher(url,{signal:controller.signal,cache:'no-store',redirect:'error',headers:{Accept:'application/json'}});
  // One more try for a dropped connection or a server error.
  let response=await request().catch(error=>{if(controller.signal.aborted)throw error;return null;});
  if(!response||response.status>=500)response=await request();
  if(!response.ok||!response.body)throw Error('Search unavailable');
  const reader=response.body.getReader(),chunks:Uint8Array[]=[];let size=0;
  try{while(true){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>300000)throw Error('Search response too large');chunks.push(part.value);}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
  const bytes=new Uint8Array(size);let offset=0;for(const part of chunks){bytes.set(part,offset);offset+=part.length;}
  return rankWebResults(query,normalizeWebResults(JSON.parse(new TextDecoder().decode(bytes))));
 }finally{clearTimeout(timer);signal.removeEventListener('abort',stop);}
}
export function webEvidence(sources:AioSource[]){return JSON.stringify(sources.map((source,index)=>({citation:index+1,title:source.title,url:source.url,snippet:source.excerpt})));}

// Web access is a permission, not a command to send every message to search.
export function privateSearchTurn(text:string){
 return containsPrivateSearchData(text)
   || /\b(?:ACL|AX-T)-[A-Z0-9_-]{4,96}\b|\b(?:my|our)\s+(?:application|ticket|password|account|order|address|email|invoice|phone|private|bank|api key)\b/i.test(text)
   || /\b(?:otp|passcode|password|secret|api[ _-]?key|access token)\s+(?:is\s+)?\S+|\b(?:\d[ .()-]*){10,15}\b/i.test(text);
}

function smallTalk(text:string){
 const words=text.toLowerCase().replace(/[’']/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 // Match the entire utterance so "hey, how do satellites work?" still searches.
 const rest=words.split(' ').filter(word=>!['hey','hi','heya','hello','hii','yo','bro','dude','mate','buddy','there','aio','salam','salaam','please','pls','thanks','ok','okay','sir','bhai','yaar'].includes(word)).join(' ');
 return !rest || /^(?:how (?:are|r) (?:you|u)(?: doing| today| doing today)?|how (?:you|u) doing|hows it going|how do you feel|whats up|sup|good (?:morning|afternoon|evening|night)|thank you(?: so much)?|thank u|yes|no|continue|go on|keep going|tell me more|more|next|done|cool|nice|sorry|bye|goodbye|help(?: me)?|can (?:you|u) help(?: me)?|who (?:are|r) (?:you|u)|what can (?:you|u) do|what is your name|whats your name|are (?:you|u)(?: there| online| real| available)?|how (?:r|are) (?:u|you) (?:feeling|doing) (?:now|today)|how have you been|how is your day|hru|wyd|whats (?:going on|new with you)|kaise ho|kese ho|kya haal hai|kia hal h|kya haal h|kia haal ha|kia haal hai|kaisy ho|kesy ho|assalam(?: o)? alaikum|کیسے ہو|آپ کیسے ہیں|السلام علیکم)$/.test(rest);
}

export function publicAioSearchRequired(question:string,options:{
 mode:string;enabled?:boolean;file?:boolean;auronixTopic?:boolean;focusedQuery?:string;
}){
 const text=question.trim().replace(/\s+/g,' ').replace(/’/g,"'");
 if(options.mode!=='aio-3'||options.enabled===false||!text||privateSearchTurn(text)||suppressesWebSearch(text))return false;
 if(/\b(?:don['’]?t|do not|never|no need to)\s+(?:use|check|look up|go)\b.{0,32}\b(?:online|internet|sources|(?:snuze[i]+|scout)|web)\b|\b(?:search mat|search na|bina search)\b/i.test(text))return false;
 const focused=options.focusedQuery?.trim();
 if(smallTalk(text))return false;
 if(focused)return !privateSearchTurn(focused);
 if(/\b(?:search(?: the web)? for|web search|research|look up|browse|search (?:using|with|on)|find sources|cite sources|check online|search karo)\b|تلاش|سرچ/i.test(text))return true;
 if(/^(?:(?:hey|hi|bro|can you|please|pls|could you)\W+)*(?:rewrite|translate|proofread|summari[sz]e|paraphrase|rephrase|debug|fix|calculate|solve|format|continue|draft|compose|write|draw|design|edit|convert|generate|refactor|shorten|simplify|correct)\b/i.test(text)
    && !/\b(?:latest|recent|current|news|research|sources)\b/i.test(text))return false;
 if(/^(?:(?:what is|what\x27s|whats|solve|calculate)\s+)?(?:[\d\s.,()+*/%=^-]+[?]?)$/i.test(text)||/\x60\x60\x60|\b(?:this|my|the following) (?:code|text|passage|document|email|paragraph|file)\b/i.test(text))return false;
 if(/\b(?:search|latest|current|recent|today|news|online|yesterday|tomorrow|live scores?|weather|forecast|trending|updates?|as of)\b|تازہ/i.test(text))return true;
 if(options.file||options.auronixTopic)return false;
 if(/\b(?:poem|joke|short story|song lyrics|bedtime story|roleplay|brainstorm|write me|a caption)\b/i.test(text))return false;
 if(/\b(?:what|who|when|which|where|why|how|explain|compar(?:e|ing|ison|isons)|describe|define|list|recommend|suggest|find|tell me about|information|examples of|difference|versus|vs|prices?|pricing|costs?|rates?|specs|best|top|reviews?|history|facts|pros and cons|benefits|requirements|meaning|kya|kia|kaise|kon|kitna|batao|btao)\b|کیا|کون|کیسے|قیمت|[?؟]/i.test(text))return true;
 // Short topical queries, e.g. "NASA Artemis missions" or "Pakistan GDP 2025".
 return text.split(' ').length<=12 && /\p{L}/u.test(text)
   && !/\b(?:i|i'm|me|my|we|our|you|your|it|this|that|make|create|do|send|add|give|help|again|code|continue|thanks|thank|great|okay|nice|fine|good|love|sorry)\b/i.test(text)
   && (/\b(?:19|20)\d{2}\b/.test(text)||/\b[A-Z]{2,}\b/.test(text)&&text.includes(' ')||/^[A-Z][a-z]+ [A-Z][\p{L} -]+$/u.test(text));
}
