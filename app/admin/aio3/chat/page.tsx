'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {ArrowUp,Square,Plus,FlaskConical,Globe2,Loader2,Search,ChevronDown} from 'lucide-react';
import {AdminLayout} from '@/components/admin/admin-layout';
import {AIMessageContent} from '@/components/site/ai-message-content';
import {auth} from '@/lib/firebase';
import {readAioStream} from '@/lib/aio/stream';
import type {AioChatMessage,AioSource} from '@/lib/aio/types';
import '../lab.css';
import './chat.css';
type Turn={id:string;role:'user'|'assistant';content:string;state:'running'|'complete'|'error'|'stopped';status?:string;web?:'searching'|'complete'|'failed';webCount?:number;query?:string;sources:AioSource[];model?:string;fallback?:boolean;truncated?:boolean;firstMs?:number;totalMs?:number;error?:string};
function SiteIcon({url}:{url?:string}){const [failed,setFailed]=useState(false);let host='';try{host=new URL(url||'').hostname;}catch{}return host&&!failed?<Image unoptimized src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=32`} width={20} height={20} alt="" referrerPolicy="no-referrer" loading="lazy" onError={()=>setFailed(true)}/>:<Globe2 size={18} aria-hidden="true"/>;}
function sourceHost(source:AioSource){try{return source.url?new URL(source.url).hostname:source.route;}catch{return source.route||'Website';}}
function SourceCards({sources}:{sources:AioSource[]}){return <div className="aio3-chat-sources">{sources.map(source=><a key={source.id} href={source.url||source.route} target="_blank" rel="noopener noreferrer" className="aio3-chat-source"><SiteIcon url={source.url}/><span><strong>{source.id.startsWith('web:')?`[${source.id.slice(4)}] `:''}{source.title}</strong><small>{sourceHost(source)}</small>{source.excerpt&&<p>{source.excerpt}</p>}</span></a>)}</div>;}
export default function Aio3ChatPage(){return <AdminLayout><Chat/></AdminLayout>;}
function Chat(){
 const [turns,setTurns]=useState<Turn[]>([]),[prompt,setPrompt]=useState(''),[query,setQuery]=useState(''),[web,setWeb]=useState(true),[depth,setDepth]=useState('detailed'),[running,setRunning]=useState(false),[error,setError]=useState('');const abort=useRef<AbortController>(),generation=useRef(0),viewport=useRef<HTMLDivElement>(null),follow=useRef(true),input=useRef<HTMLTextAreaElement>(null);
 useEffect(()=>()=>{generation.current++;abort.current?.abort();},[]);
 useEffect(()=>{if(!running)input.current?.focus();},[running]);
 useEffect(()=>{if(follow.current&&viewport.current)viewport.current.scrollTop=viewport.current.scrollHeight;},[turns]);
 function stop(){generation.current++;abort.current?.abort();setRunning(false);setTurns(items=>items.map(item=>item.state==='running'?{...item,state:'stopped',status:'Stopped'}:item));}
 function reset(){stop();setTurns([]);setPrompt('');setQuery('');setError('');follow.current=true;input.current?.focus();}
 async function send(){
  if(running||!prompt.trim())return;const user=auth.currentUser;if(!user){setError('Administrator sign-in is required.');return;}
  const run=++generation.current,controller=new AbortController();abort.current=controller;const question=prompt.trim(),id=crypto.randomUUID(),requestId=crypto.randomUUID(),started=performance.now();const messages:AioChatMessage[]=[];
  for(let i=0;i<turns.length-1;i++){const a=turns[i],b=turns[i+1];if(a.role==='user'&&b.role==='assistant'&&b.state==='complete'&&!b.truncated)messages.push({role:'user',content:a.content.slice(0,6000)},{role:'assistant',content:b.content.slice(0,6000)});}
  const context=[...messages.slice(-16),{role:'user' as const,content:question}];
  setTurns(items=>[...items,{id:crypto.randomUUID(),role:'user',content:question,state:'complete',sources:[]},{id,role:'assistant',content:'',state:'running',status:'Connecting to AIO 3…',sources:[]}]);setPrompt('');setRunning(true);setError('');follow.current=true;
  const patch=(value:Partial<Turn>)=>{if(generation.current===run)setTurns(items=>items.map(item=>item.id===id?{...item,...value}:item));};
  try{
   const token=await user.getIdToken();const response=await fetch('/api/admin/aio3/chat',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({model:'aio-3',conversationId:`admin-full-chat-${requestId}`,requestId,messages:context,replyLength:depth,webSearch:web,searchQuery:query.trim()||undefined})});
   if(!response.ok){const body=await response.json().catch(()=>null);throw Error(body?.error||`The request failed (${response.status}).`);}if(!response.body)throw Error('No response stream was received.');
   let text='',firstMs:number|undefined,complete=false;const sources:AioSource[]=[];
   for await(const event of readAioStream(response.body)){
    if(controller.signal.aborted||generation.current!==run)break;
    if(event.type==='status')patch({status:event.label});
    if(event.type==='web_search')patch({web:event.phase,webCount:event.sources.length,query:event.query,...(event.phase==='failed'?{error:event.message}:{} )});
    if(event.type==='source'){if(!sources.some(source=>source.id===event.source.id))sources.push(event.source);patch({sources:[...sources]});}
    if(event.type==='token'){text+=event.token;if(firstMs===undefined&&event.token.trim())firstMs=performance.now()-started;patch({content:text,firstMs});}
    if(event.type==='error')throw Error(event.message);
    if(event.type==='message_complete'){complete=true;patch({model:event.model,fallback:event.usedFallback,truncated:event.truncated,...(event.finalText?{content:event.finalText}:{})});}
   }
   if(controller.signal.aborted||generation.current!==run)return;if(!complete||!text.trim())throw Error('The response ended before a complete answer was received.');patch({state:'complete',status:'Complete',totalMs:performance.now()-started});
  }catch(err){if(!controller.signal.aborted&&generation.current===run){patch({state:'error',status:'Failed',error:err instanceof Error?err.message:'AIO could not complete this answer.'});setPrompt(question);}}
  finally{if(generation.current===run){setRunning(false);input.current?.focus();}}
 }
 return <div className="aio-lab aio3-chat"><header className="aio3-chat-header"><div className="aio3-chat-wordmark">AIO <span>3</span><small>PRIVATE CHAT PREVIEW</small></div><nav aria-label="AIO 3 tools"><Link href="/admin/aio3"><FlaskConical size={16}/> Test lab</Link><button type="button" onClick={reset}><Plus size={17}/> New chat</button></nav></header>
  <div className="aio3-chat-toolbar"><span><Image unoptimized src="/snuzeiiii/mark.svg" width={22} height={22} alt="Snuzeiiii logo"/> Snuzeiiii web search</span><label><input type="checkbox" aria-label="Use Snuzeiiii web search" checked={web} disabled={running} onChange={event=>setWeb(event.target.checked)}/> {web?'Enabled':'Disabled'}</label><label>Response<select value={depth} disabled={running} onChange={event=>setDepth(event.target.value)}><option value="detailed">Detailed</option><option value="adaptive">Adaptive</option><option value="brief">Brief</option></select></label></div>
  <div className="aio3-chat-frame"><div className="aio3-chat-thread" ref={viewport} role="log" aria-label="AIO 3 conversation" aria-live="off" onScroll={()=>{const el=viewport.current;if(el)follow.current=el.scrollHeight-el.scrollTop-el.clientHeight<100;}}>
   {!turns.length&&<div className="aio3-chat-welcome"><div className="aio3-chat-orb">3</div><span>THINK DEEPER. CHECK THE SOURCES.</span><h1>What would you like to explore?</h1><p>Ask a detailed question, compare ideas or research the web. AIO 3 brings the answer together with Snuzeiiii search results.</p><div>{['Find recent official NASA Artemis updates and distinguish confirmed facts from plans.','Compare two practical packing workflows for a small retail store. State assumptions.','Research a topic from official sources and explain where the evidence is incomplete.'].map(item=><button type="button" key={item} onClick={()=>{setPrompt(item);input.current?.focus();}}>{item}<Search size={15}/></button>)}</div></div>}
   {turns.map(turn=><article key={turn.id} className={`aio3-chat-turn ${turn.role}`}><div className="aio3-chat-turn-label">{turn.role==='user'?'You':'AIO 3'}{turn.role==='assistant'&&turn.state==='running'&&<span role="status"><Loader2 size={13} className="aio-lab-spin"/>{turn.status}</span>}</div>
    {turn.role==='user'?<p className="aio3-chat-user-text">{turn.content}</p>:<>{turn.web&&<div className={`aio3-chat-search ${turn.web}`}><Image unoptimized src="/snuzeiiii/mark.svg" width={26} height={26} alt="Snuzeiiii logo"/><div><strong>{turn.web==='searching'?'Searching the web with Snuzeiiii':turn.web==='failed'?'Snuzeiiii search unavailable':turn.webCount===0?'Search completed · no results returned':'Snuzeiiii search results retrieved'}</strong><p>{turn.query}</p></div>{turn.web==='searching'&&<Loader2 size={16} className="aio-lab-spin"/>}</div>}
     {turn.content&&<AIMessageContent content={turn.content}/>}{!turn.content&&turn.state==='running'&&<div className="aio3-chat-thinking" aria-hidden="true"><i/><i/><i/></div>}
     {turn.error&&<p role="alert" className="aio-lab-error">{turn.error}</p>}{turn.truncated&&<p className="aio-lab-error">This answer reached its token limit. Ask a focused follow-up to continue.</p>}{turn.state==='stopped'&&<p className="aio-lab-muted">Generation stopped. This partial answer is excluded from subsequent context.</p>}
     {turn.sources.filter(source=>source.id.startsWith('web:')).length>0&&<details className="aio3-chat-source-panel" open><summary><Globe2 size={15}/> Web sources · {turn.sources.filter(source=>source.id.startsWith('web:')).length}<ChevronDown size={14}/></summary><p>Search-result snippets returned by Snuzeiiii. These pages were not opened in full. Check the originals to verify claims.</p><SourceCards sources={turn.sources.filter(source=>source.id.startsWith('web:'))}/></details>}
     {turn.sources.some(source=>!source.id.startsWith('web:'))&&<details className="aio3-chat-source-panel"><summary>Auronix website context <ChevronDown size={14}/></summary><SourceCards sources={turn.sources.filter(source=>!source.id.startsWith('web:'))}/></details>}
     {turn.state==='complete'&&<p className="aio3-chat-timing">{turn.model||'Local website response'}{turn.fallback?' · Fallback used':''} · First text {turn.firstMs===undefined?'—':`${(turn.firstMs/1000).toFixed(2)}s`} · Total {turn.totalMs===undefined?'—':`${(turn.totalMs/1000).toFixed(2)}s`}</p>}
    </>}
   </article>)}
  </div><form className="aio3-chat-composer" onSubmit={event=>{event.preventDefault();void send();}}><details><summary>Focused search query <ChevronDown size={13}/></summary><label>Optional query for Snuzeiiii<input value={query} maxLength={300} disabled={running||!web} onChange={event=>setQuery(event.target.value)} placeholder="Leave blank to search your question"/></label><p>Search queries use up to 300 characters and 60 words. AIO still receives your full question and recent conversation.</p></details><label className="sr-only" htmlFor="aio3-full-prompt">Message AIO 3</label><div><textarea id="aio3-full-prompt" ref={input} value={prompt} rows={3} maxLength={6000} disabled={running} onChange={event=>setPrompt(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.nativeEvent.isComposing){event.preventDefault();void send();}}} placeholder="Ask AIO 3 a detailed question…"/>{running?<button className="aio3-chat-send" type="button" onClick={stop} aria-label="Stop generating"><Square size={18}/></button>:<button className="aio3-chat-send" type="submit" disabled={!prompt.trim()} aria-label="Send message"><ArrowUp size={20}/></button>}</div>{error&&<p role="alert" className="aio-lab-error">{error}</p>}<p className="aio3-chat-disclaimer">Private admin preview · No account chat history saved · AI can make mistakes. Web results may be incomplete or outdated. Verify important information at the source.</p></form></div>
 </div>;
}
