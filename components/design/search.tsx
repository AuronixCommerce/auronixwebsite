"use client";
import {useEffect,useId,useMemo,useRef,useState,type CSSProperties} from 'react';
import {useRouter} from 'next/navigation';
import {ArrowRight,ArrowUpRight,BookOpen,Code2,FileText,Search,X,ExternalLink,Sparkles,Globe,CheckCircle2,CornerDownLeft} from 'lucide-react';
import {Dialog,DialogContent,DialogTitle,DialogDescription,DialogClose} from '@/components/ui/dialog';
import {AuronixMark} from '@/components/site/auronix-mark';
import {rankSite,SITE_SEARCH_ITEMS,uniqueSearchItems,type SiteSearchItem} from '@/lib/design/site-search';
import {openAio} from '@/lib/aio-selection';
import {containsPrivateSearchData as privateQuery} from '@/lib/search-privacy';
const categories=['All','Pages','Services','Answers','Policies'];
const suggestions=['Where do I track my supplier application?','How can I get an API key?','When does AIO 3 launch?','I forgot my password'];
type AiResult={key:string;mode:'ai'|'local';ids:string[]};
export function CommandPalette({initialQuery='',onClose}:{initialQuery?:string;onClose?:()=>void}){
 const [open,setOpen]=useState(true),[query,setQuery]=useState(initialQuery),[category,setCategory]=useState('All'),[managed,setManaged]=useState<SiteSearchItem[]>([]),[selected,setSelected]=useState(0),[viewport,setViewport]=useState<{height:number;top:number}|null>(null);
 const [ai,setAi]=useState<AiResult|null>(null),[pending,setPending]=useState(''),[force,setForce]=useState(0);
 const router=useRouter(),listId=useId(),panel=useRef<HTMLDivElement>(null),inputRef=useRef<HTMLInputElement>(null),cache=useRef(new Map<string,AiResult>());
 const ranked=useMemo(()=>rankSite(query,category,managed),[query,category,managed]);
 const key=category+'|'+query.trim().toLowerCase();
 const strong=Boolean(ranked[0]?.score>=16&&ranked[0].score-(ranked[1]?.score||0)>=6);
 const eligible=query.trim().length>=3&&!privateQuery(query)&&(!strong||force>0);
 const activeAi=ai?.key===key?ai:null;
 const aiFinding=pending===key;
 const results=useMemo(()=>{
  const local=ranked.slice(0,40).map(x=>x.item);
  if(!activeAi?.ids.length)return local;
  const items=uniqueSearchItems([...SITE_SEARCH_ITEMS,...managed]).filter(x=>category==='All'||x.category===category);
  const preferred=activeAi.ids.flatMap(id=>{const item=items.find(x=>x.id===id);return item?[item]:[];});
  return uniqueSearchItems([...preferred,...local]).slice(0,40);
 },[ranked,activeAi,category,managed]);
 function close(){setOpen(false);onClose?.();}
 function choose(item:SiteSearchItem){close();if(item.href.startsWith('https://'))window.location.assign(item.href);else router.push(item.href);}
 function changeQuery(value:string){setQuery(value);setForce(0);setSelected(0);}
 useEffect(()=>{const abort=new AbortController();const timeout=setTimeout(()=>abort.abort(),6000);fetch('/api/site-search',{signal:abort.signal}).then(r=>r.ok?r.json():null).then(data=>{if(!abort.signal.aborted&&Array.isArray(data?.items))setManaged(data.items.filter((r:any)=>r&&typeof r.title==='string'&&typeof r.description==='string'&&typeof r.href==='string'&&r.href.startsWith('/faq#faq-')&&r.category==='Answers'));}).catch(()=>undefined).finally(()=>clearTimeout(timeout));return()=>{abort.abort();clearTimeout(timeout);};},[]);
 useEffect(()=>{
  if(!eligible){setPending('');return;}
  const existing=cache.current.get(key);
  if(existing){setAi(existing);setPending('');return;}
  const abort=new AbortController();let timeout:ReturnType<typeof setTimeout>;
  const debounce=setTimeout(async()=>{
   if(abort.signal.aborted)return;
   setPending(key);timeout=setTimeout(()=>abort.abort(),9000);
   try{
    const res=await fetch('/api/site-search',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',signal:abort.signal,body:JSON.stringify({query:query.trim(),category,force:force>0})});
    if(!res.ok)throw Error('Search unavailable');
    const data=await res.json();
    if(abort.signal.aborted)return;
    const value:AiResult={key,mode:data.mode==='ai'?'ai':'local',ids:Array.isArray(data.ids)?data.ids.filter((id:unknown):id is string=>typeof id==='string').slice(0,8):[]};
    if(value.mode==='ai'){if(cache.current.size>=24)cache.current.clear();cache.current.set(key,value);}
    setAi(value);setSelected(0);
   }catch{if(!abort.signal.aborted)setAi({key,mode:'local',ids:[]});}
   finally{clearTimeout(timeout);setPending(p=>p===key?'':p);}
  },force>0?0:1050);
  return()=>{clearTimeout(debounce);clearTimeout(timeout);abort.abort();};
 },[key,eligible,force,query,category]);
 useEffect(()=>{setSelected(0);},[query,category]);
 useEffect(()=>{panel.current?.querySelector<HTMLElement>(`[data-search-index="${selected}"]`)?.scrollIntoView({block:'nearest'});},[selected]);
 useEffect(()=>{if(!open)return;document.documentElement.dataset.acSearchOpen='true';const visual=window.visualViewport;function update(){setViewport({height:visual?.height||window.innerHeight,top:visual?.offsetTop||0});}update();visual?.addEventListener('resize',update);visual?.addEventListener('scroll',update);window.addEventListener('resize',update);return()=>{delete document.documentElement.dataset.acSearchOpen;visual?.removeEventListener('resize',update);visual?.removeEventListener('scroll',update);window.removeEventListener('resize',update);};},[open]);
 const style=viewport?{'--search-vh':`${viewport.height}px`,'--search-top':`${viewport.top}px`} as CSSProperties:undefined;
 const status=aiFinding?'AIO is comparing pages…':activeAi?.mode==='ai'?'AI matching complete':query.trim()?'Website matches ready':'Explore Auronix';
 const aiMatched=activeAi?.mode==='ai'&&activeAi.ids.length>0;
 return <Dialog open={open} onOpenChange={value=>{if(!value)close();}}><DialogContent ref={panel} className="ax-search-dialog ax-intelligent-search" style={style} aria-describedby={`${listId}-description`}>
  <header className="ax-search-heading"><span className="ax-search-brand"><AuronixMark/><i aria-hidden="true"/></span><div><span className="ax-search-eyebrow">AURONIX / INTELLIGENT SEARCH</span><DialogTitle>Find anything.</DialogTitle><DialogDescription id={`${listId}-description`}>Search by topic, page name, or ask where to go. AI matching may send search terms to Groq; avoid private details.</DialogDescription></div><DialogClose asChild><button type="button" aria-label="Close search"><X size={20}/></button></DialogClose></header>
  <div className="ax-search-input-wrap"><Search size={22}/><input ref={inputRef} autoFocus type="search" role="combobox" aria-label="Search Auronix website" aria-autocomplete="list" aria-expanded={true} aria-controls={listId} aria-activedescendant={results[selected]?`${listId}-${selected}`:undefined} placeholder="What are you looking for?" value={query} maxLength={200} onChange={e=>changeQuery(e.target.value)} onKeyDown={e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setSelected(n=>results.length?(n+(e.key==='ArrowDown'?1:-1)+results.length)%results.length:0);}else if(e.key==='Enter'){e.preventDefault();if(results[selected])choose(results[selected]);else if(query.trim())setForce(x=>x+1);}}}/>{query&&<button type="button" aria-label="Clear search" onClick={()=>{changeQuery('');inputRef.current?.focus();}}><X size={17}/></button>}</div>
  <div className="ax-search-intelligence" data-searching={aiFinding} data-matched={aiMatched}>
   <span className="ax-search-orb" aria-hidden="true"><i/><Sparkles size={16}/></span><div><strong role="status">{status}</strong><small>{aiFinding?'Ranking relevant destinations from the website index':activeAi?.mode==='ai'?(activeAi.ids.length?'Ranked by AIO from verified destinations':'No additional AI matches found'):query.trim()?'Instant keyword and intent matching':'Powered by AIO and the website index'}</small></div>
   {aiFinding?<span className="ax-search-dots" aria-hidden="true"><i/><i/><i/></span>:query.trim()&&!aiMatched&&!privateQuery(query)?<button type="button" onClick={()=>setForce(x=>x+1)}><Sparkles size={13}/> AI match</button>:activeAi?.mode==='ai'?<CheckCircle2 size={17}/>:<Globe size={17}/>}
   {aiFinding&&<span className="ax-search-scanline" aria-hidden="true"/>}
  </div>
  {!query.trim()&&<div className="ax-search-suggestions">{suggestions.map(q=><button type="button" key={q} onClick={()=>{changeQuery(q);inputRef.current?.focus();}}><Sparkles size={12}/>{q}</button>)}</div>}
  <div className="ax-search-filters" role="group" aria-label="Search category">{categories.map(c=><button key={c} type="button" aria-pressed={category===c} onClick={()=>{setCategory(c);setForce(0);}}>{c}</button>)}</div>
  <div className="ax-search-results-head"><span>{query?aiMatched?'Closest matches · AI ranked':'Matching destinations':category==='All'?'Popular destinations':category}</span><span>{results.length} {results.length===1?'result':'results'}</span></div>
  <div id={listId} role="listbox" aria-label="Search results" className="ax-search-results" data-native-scroll>{results.map((item,index)=>{const Icon=item.category==='Answers'?BookOpen:item.category==='Policies'?FileText:item.href.startsWith('/aio')?Code2:Globe;const best=Boolean(query.trim()&&index===0);return <button type="button" role="option" aria-selected={selected===index} id={`${listId}-${index}`} data-search-index={index} data-best={best} key={item.href} tabIndex={-1} onMouseEnter={()=>setSelected(index)} onClick={()=>choose(item)}><span className="ax-search-result-icon"><Icon size={18}/></span><span className="ax-search-result-copy"><span className="ax-search-result-category">{best?(aiMatched?'AIO top match':'Top match')+' · ':''}{item.category}</span><strong>{item.title}</strong><span className="ax-search-excerpt">{item.description}</span><span className="ax-search-result-path">{item.href}</span></span>{item.href.startsWith('https://')?<ExternalLink size={15}/>:<ArrowUpRight size={17}/>}</button>;})}{!results.length&&<div className="ax-search-empty"><Search size={28}/><strong>{aiFinding?'Looking for the closest page…':'No matching pages found'}</strong><p>{aiFinding?'Your search is being compared with the site index.':'Try a different phrase, or ask AIO for guidance.'}</p><button type="button" onClick={()=>{changeQuery('');setCategory('All');}}>Explore popular pages</button></div>}</div>
  <footer className="ax-search-footer"><button type="button" disabled={privateQuery(query)} onClick={()=>{const prompt=query.trim();if(privateQuery(prompt))return;close();requestAnimationFrame(()=>openAio(prompt?`Help me find Auronix information about: ${prompt}`:'Help me find the right Auronix page.'));}}><AuronixMark/><span>{privateQuery(query)?'Remove private details to continue.':'Need an answer instead?'}<strong>Ask AIO <ArrowRight size={12}/></strong></span></button><span><kbd>↑</kbd> <kbd>↓</kbd> Browse <kbd><CornerDownLeft size={12}/></kbd> Open</span></footer>
 </DialogContent></Dialog>;
}
