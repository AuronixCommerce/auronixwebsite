import type { AioKnowledgeRecord } from './types';
export function isSnuzeiiiiTopic(value:string){return /\b(?:snuze[i]*|scout)\b/i.test(value);}
export function isPartnerTopic(value:string){return /\b(?:chohan\s*space|partners|partnerships|partner directory|technology partner|(?:your|our|auronix) partner)\b/i.test(value);}
export function isEcosystemTopic(value:string){return isSnuzeiiiiTopic(value)||isPartnerTopic(value);}
function publicText(value:unknown,max:number){return typeof value==='string'?value.trim().slice(0,max):'';}
function publicWebsite(value:unknown){try{const url=new URL(publicText(value,500));return ['https:','http:'].includes(url.protocol)&&!url.username&&!url.password?url.href:'';}catch{return '';}}
export function publicPartnerKnowledge(value:unknown,updatedAt=new Date().toISOString()):AioKnowledgeRecord[]{
 const rows=value&&typeof value==='object'?Object.entries(value as Record<string,unknown>):[];
 const records:AioKnowledgeRecord[]=rows.slice(0,200).flatMap(([id,raw])=>{
  if(!raw||typeof raw!=='object')return [];
  const item=raw as Record<string,unknown>;if(item.active!==true)return [];
  const name=publicText(item.name,180);if(!name)return [];
  const category=publicText(item.category,100),description=publicText(item.description,2500),website=publicWebsite(item.website);
  const content=[`${name} is an active public listing on the Auronix Partners page.`,category?`Published category: ${category}.`:'',description?`Published description: ${description}`:'',website?`Published website: ${website}`:'','A listing does not establish ownership, exclusivity, investment, staff roles or commercial guarantees.'].filter(Boolean).join('\n');
  return [{id:`live:partner:${id.replace(/[^a-zA-Z0-9_-]/g,'').slice(0,100)}`,title:name+' — Auronix partner listing',content,summary:[name,category,description].filter(Boolean).join(' · '),sourceType:'database' as const,route:'/partners',visibility:'public' as const,category:'partners',priority:5,lastUpdated:updatedAt}];
 });
 return [{id:'live:partner-directory',title:'Current public Auronix partners',content:`The active public partner directory was read for this turn. ${records.length} published listing(s) are available. Names: ${records.map(r=>r.title.replace(' — Auronix partner listing','')).join(', ')||'none'}. For named partners, use only the supplied active public listing details. If a company is absent, its current listing is not verified.`,sourceType:'database',route:'/partners',visibility:'public',category:'partners',priority:4,lastUpdated:updatedAt},...records];
}
