import { PUBLIC_PAGES } from './navigation';
import { SOLUTIONS } from '@/lib/constants';
import { DEFAULT_FAQS, TROUBLESHOOTING_ARTICLES } from '@/lib/help-content';
import pageContent from './public-search.json';
import { fuzzyScore, normalizeSearch } from './search-score';
export type SiteSearchItem = {id:string;title:string;description:string;href:string;category:'Pages'|'Services'|'Answers'|'Policies'};
const descriptions:Record<string,string>={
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
export function searchSite(query:string,category='All',managed:SiteSearchItem[]=[]):SiteSearchItem[] {
 const items=uniqueSearchItems([...SITE_SEARCH_ITEMS,...managed]).filter(r=>category==='All'||r.category===category);
 const q=normalizeSearch(query.trim().slice(0,200));
 if(!q && category==='All')return popular.flatMap(path=>items.find(r=>r.href===path)||[]);
 return items.map(r=>({r,score:fuzzyScore(r.title,query)+(q&&q.split(' ').every(t=>normalizeSearch(r.description).includes(t))?2:0)})).filter(r=>r.score>0).sort((a,b)=>b.score-a.score).slice(0,50).map(x=>x.r);
}
