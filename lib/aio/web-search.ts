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

/** Public AIO 3 can retrieve external facts without acquiring preview permissions. */
export function publicAioSearchRequired(question:string,options:{mode:string;enabled?:boolean;file?:boolean;auronixTopic?:boolean}){
 if(options.mode!=='aio-3'||options.enabled===false||suppressesWebSearch(question)||containsPrivateSearchData(question))return false;
 const explicit=/\b(?:search|research|look up|browse|latest|current|recent|today|news|web|online)\b|تازہ|تلاش|سرچ/i.test(question);
 if(explicit)return true;
 if(options.file||options.auronixTopic)return false;
 if(/^(?:hi|hello|hey|thanks?|thank you|ok|continue|go on|yes|no)[!. ?]*$/i.test(question))return false;
 if(/\b(?:write|rewrite|translate|draft|poem|story|code|debug|calculate|solve)\b/i.test(question))return false;
 return /\b(?:who|what|when|where|why|how|explain|compare|tell me about|information)\b|\?|کیا|کون|کیسے/i.test(question);
}
