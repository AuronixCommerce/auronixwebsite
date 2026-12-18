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
export async function searchSnuzeiiii(query:string,signal:AbortSignal,fetcher:typeof fetch=fetch){
 const controller=new AbortController(),stop=()=>controller.abort();if(signal.aborted)controller.abort();signal.addEventListener('abort',stop,{once:true});const timer=setTimeout(stop,10000);
 try{
  const url=new URL('/api/search',SNUZEIIII_SEARCH_URL);url.search=new URLSearchParams({q:webSearchQuery(query),type:'web',page:'1',safe:'strict'}).toString();
  const response=await fetcher(url,{signal:controller.signal,cache:'no-store',redirect:'error',headers:{Accept:'application/json'}});
  if(!response.ok||!response.body)throw Error('Search unavailable');
  const reader=response.body.getReader(),chunks:Uint8Array[]=[];let size=0;
  try{while(true){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>300000)throw Error('Search response too large');chunks.push(part.value);}}finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
  const bytes=new Uint8Array(size);let offset=0;for(const part of chunks){bytes.set(part,offset);offset+=part.length;}
  return normalizeWebResults(JSON.parse(new TextDecoder().decode(bytes)));
 }finally{clearTimeout(timer);signal.removeEventListener('abort',stop);}
}
export function webEvidence(sources:AioSource[]){return JSON.stringify(sources.map((source,index)=>({citation:index+1,title:source.title,url:source.url,snippet:source.excerpt})));}
