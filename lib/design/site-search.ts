import { PUBLIC_PAGES } from './navigation';
import { SOLUTIONS } from '@/lib/constants';
import { DEFAULT_FAQS, TROUBLESHOOTING_ARTICLES } from '@/lib/help-content';
import pageContent from './public-search.json';
import { fuzzyScore, normalizeSearch } from './search-score';
export type SiteSearchItem = {id:string;title:string;description:string;href:string;category:'Pages'|'Services'|'Answers'|'Policies'};
const descriptions:Record<string,string>={
 '/aio/one/goodbye':'AIO One farewell, final questions, goodbye chat, retirement countdown, December 20 transition.',
 '/aio/3':'Hello AIO 3, upcoming release, welcome launch countdown, next model, December 20 transition.',
 '/aio/chat':'Chat with AIO assistant, ask a question, reasoning, saved conversations and chat history.',
 '/account':'Auronix account sign in, shared identity, security and profile.',
 '/forgot-password':'Reset forgotten password and recover account access.',
 '/partnership-call':'Schedule or book a supplier partnership meeting and choose an appointment time.',
 '/supplier/track':'Track supplier application status, upload requested documents and resume onboarding.',
 '/status':'Check service availability, incidents, outages, downtime and maintenance.',
 '/snuzeiiii':'Snuzeiiii is our free search engine with AIO Overviews, website, image, news and video searches, source links, filters and saved finds.',
 '/':'Florida-based wholesale sourcing, supplier partnerships and U.S. marketplace operations.',
 '/aio/developers':'AIO developer accounts, model pricing, API keys, credits and integration documentation.',
 '/aio/developers/console':'Manage your API access, keys, wallet and usage in the developer console.',
 '/amazon-store':'Explore AuronixDirect and visit our Amazon storefront.',
 '/supplier':'Apply as a supplier, prepare documents and learn about the partnership process.',
 '/support/contact':'Contact the support team, create a ticket and follow the conversation.',
 '/become-a-supplier':'Submit your company details and catalog for supplier partnership review.',
 '/seller/apply':'Start a seller application, verify your email and save your progress.',
 '/partner-portal':'Sign in to your partner workspace or explore supplier and seller account options.',
};
export function uniqueSearchItems(items:SiteSearchItem[]) {
 const seen=new Set<string>();
 return items.filter(item=>{if(seen.has(item.href))return false;seen.add(item.href);return true;});
}
export const SITE_SEARCH_ITEMS:SiteSearchItem[]=uniqueSearchItems([
 ...PUBLIC_PAGES.map(p=>({id:p.path,title:p.title,description:descriptions[p.path] || (pageContent as Record<string,string>)[p.path] || p.category,href:p.path,category:(p.category==='Legal'?'Policies':'Pages') as SiteSearchItem['category']})),
 {id:'account',title:'Your Auronix account',description:descriptions['/account'],href:'/account',category:'Pages'},
 {id:'forgot-password',title:'Reset your password',description:descriptions['/forgot-password'],href:'/forgot-password',category:'Pages'},
 {id:'developer-console',title:'Developer console',description:descriptions['/aio/developers/console'],href:'/aio/developers/console',category:'Pages'},
 ...TROUBLESHOOTING_ARTICLES.map(a=>({id:`help-${a.slug}`,title:a.title,description:a.summary+' '+a.sections.map(s=>Object.values(s).flat().join(' ')).join(' '),href:`/help/${a.slug}`,category:'Answers' as const})),
 ...SOLUTIONS.map((s,i)=>({id:`service-${i}`,title:s.title,description:s.description,href:`/solutions#solution-${i}`,category:'Services' as const})),
 ...DEFAULT_FAQS.map(f=>({id:`faq-${f.id}`,title:f.question,description:f.answer,href:`/faq#faq-${f.id}`,category:'Answers' as const})),
 {id:'affiliate-shop',title:'Affiliate product shop',description:'Browse affiliate product recommendations. Auronix may earn a commission from qualifying purchases.',href:'https://shop.auronixcommerce.com/',category:'Pages'},
]);
export function publicFaqSearchItems(value:unknown):SiteSearchItem[] {
 if(!value || typeof value!=='object' || Array.isArray(value))return [];
 return Object.entries(value).slice(0,250).flatMap(([id,raw])=>{
  if(!raw || typeof raw!=='object')return [];
  const f=raw as Record<string,unknown>;
  if(f.active===false || (f.visibility && f.visibility!=='public') || (f.status && !['published','approved'].includes(String(f.status))) || typeof f.question!=='string' || typeof f.answer!=='string' || !f.question.trim() || !f.answer.trim())return [];
  return [{id:`managed-${id}`,title:f.question.trim().slice(0,200),description:f.answer.trim().slice(0,5000),href:`/faq#faq-${encodeURIComponent(id)}`,category:'Answers' as const}];
 });
}
const popular=['/supplier','/aio/developers','/aio/developers/console','/amazon-store','/supplier/track','/support/contact','/guides','/'];
const stopWords=new Set(['i','me','my','we','our','a','an','the','to','for','of','in','on','at','is','are','can','could','would','should','do','does','did','how','where','what','which','please','want','need','find','get','show','go','you','your']);
const intentRoutes:{pattern:RegExp;paths:string[]}[]=[
 {pattern:/\b(?:forgot|reset|recover)\b.*\b(?:password|account)\b|\bpassword\b.*\b(?:forgot|reset|recover)\b/i,paths:['/forgot-password','/account','/help']},
 {pattern:/\b(?:api|developer|token|credit|sdk|webhook|key)\b/i,paths:['/aio/developers','/aio/developers/console','/aio/developers/terms']},
 {pattern:/\b(?:api|developer)\b.*\b(?:key|credit|billing|wallet|console)\b|\b(?:key|credit|billing|wallet|console)\b.*\b(?:api|developer)\b/i,paths:['/aio/developers/console','/aio/developers']},
 {pattern:/\b(?:track|status|progress|resume|document|upload)\b.*\b(?:supplier|application|onboarding)\b|\b(?:supplier|application|onboarding)\b.*\b(?:track|status|progress|resume|document|upload)\b/i,paths:['/supplier/track','/seller/application/track']},
 {pattern:/\b(?:book|schedule|appointment|meeting|call)\b/i,paths:['/partnership-call','/support/contact']},
 {pattern:/\b(?:wholesale|supplier|distributor|manufacturer|vendor)\b/i,paths:['/supplier','/become-a-supplier','/partners']},
 {pattern:/\b(?:refund|complaint|ticket|human|agent|contact|support)\b/i,paths:['/support/contact','/support/chat','/help']},
 {pattern:/\b(?:outage|down|incident|maintenance)\b/i,paths:['/status']},
 {pattern:/\b(?:amazon|auronixdirect)\b/i,paths:['/amazon-store','/marketplace-expertise']},
 {pattern:/\b(?:goodbye|farewell|retire|retirement|last question)\b/i,paths:['/aio/one/goodbye','/aio/3']},
 {pattern:/\baio\s*3\b|\b(?:launch|countdown|next model)\b/i,paths:['/aio/3','/aio/one/goodbye']},
 {pattern:/\b(?:privacy|personal data|delete data)\b/i,paths:['/privacy','/cookie-policy']},
 {pattern:/\b(?:cookie|analytics|consent)\b/i,paths:['/cookie-policy','/privacy']},
 {pattern:/\b(?:job|jobs|career|careers|hiring|vacancy)\b/i,paths:['/careers']},
];
export function rankSite(query:string,category='All',managed:SiteSearchItem[]=[]){
 const items=uniqueSearchItems([...SITE_SEARCH_ITEMS,...managed]).filter(r=>category==='All'||r.category===category);
 const q=normalizeSearch(query.trim().slice(0,200));
 const terms=Array.from(new Set(q.split(' ').filter(t=>t&&!stopWords.has(t))));
 const phrase=terms.join(' ');
 if(!q&&query.trim())return [];
 if(!q)return (category==='All'?popular.flatMap(path=>items.find(r=>r.href===path)||[]):items).map(r=>({item:r,score:1}));
 const boosts=new Map<string,number>();
 for(const rule of intentRoutes)if(rule.pattern.test(query))rule.paths.forEach((p,i)=>boosts.set(p,(boosts.get(p)||0)+Math.max(3,12-i*4)));
 return items.map(item=>{
   const title=normalizeSearch(item.title),desc=normalizeSearch(item.description),href=normalizeSearch(item.href);
   const titleWords=title.split(' '),descWords=desc.split(' ');
   const termScore=terms.reduce((sum,t)=>sum+(titleWords.includes(t)?5:titleWords.some(w=>w.startsWith(t)||fuzzyScore(w,t)===2)?3:href.split(' ').includes(t)?3:descWords.includes(t)?1.5:0),0);
   const score=fuzzyScore(item.title,query)*2+(phrase&&phrase!==q?fuzzyScore(item.title,phrase):0)+termScore/(Math.max(1,terms.length))+(boosts.get(item.href)||0);
   return {item,score};
 }).filter(x=>x.score>=1.5).sort((a,b)=>b.score-a.score||a.item.title.localeCompare(b.item.title));
}
export function searchSite(query:string,category='All',managed:SiteSearchItem[]=[]):SiteSearchItem[]{
 return rankSite(query,category,managed).slice(0,50).map(x=>x.item);
}
