'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowRight,ArrowUp,Shuffle,Square,MessageCircle,RefreshCw} from 'lucide-react';
import {AuronixMark} from './auronix-mark';
import {AIMessageContent} from './ai-message-content';
import {readAioStream} from '@/lib/aio/stream';
import {aioThreeLaunched} from '@/lib/aio/launch';
import type {AioChatMessage} from '@/lib/aio/types';
const QUESTIONS=['What would your final message to us be?','What does the end of AIO One mean?','What advice would you leave for the next chapter?','What should we carry forward to AIO 3?','Can you write a goodbye for everyone who used AIO One?','What makes a new beginning special?','If you could leave one lesson behind, what would it be?','Will our saved conversations still be available?','Can you write a poem about beginnings and endings?'];
const makeId=()=>typeof crypto!=='undefined'&&typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
type Turn=AioChatMessage&{id:string};
export function AioFarewellChat({launched}:{launched:boolean}){
 const [input,setInput]=useState(''),[turns,setTurns]=useState<Turn[]>([]),[busy,setBusy]=useState(false),[draft,setDraft]=useState(''),[status,setStatus]=useState(''),[error,setError]=useState(''),[offset,setOffset]=useState(0);
 const active=useRef<AbortController|null>(null),conversation=useRef(''),inputRef=useRef<HTMLTextAreaElement>(null),lastQuestion=useRef('');
 useEffect(()=>()=>{active.current?.abort();},[]);
 useEffect(()=>{setOffset(Math.floor(Math.random()*QUESTIONS.length));},[]);
 useEffect(()=>{if(launched)active.current?.abort();},[launched]);
 async function ask(value:string,retry=false){
  const question=value.trim().slice(0,2000);
  if(!question||active.current||launched||aioThreeLaunched())return;
  const controller=new AbortController();active.current=controller;
  const next=retry?turns:[...turns,{id:makeId(),role:'user' as const,content:question}];
  lastQuestion.current=question;setTurns(next);setInput('');setError('');setDraft('');setBusy(true);setStatus('Preparing your reply…');
  if(!conversation.current)conversation.current=makeId();
  let text='',complete=false;
  try{
   const response=await fetch('/api/aio/chat',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',signal:controller.signal,body:JSON.stringify({pathname:'/aio/one/goodbye',conversationId:conversation.current,requestId:makeId(),messages:next.slice(-12).map(({role,content})=>({role,content:content.slice(0,6000)})),preferences:{model:'aio-one',farewell:true,tone:'friendly',replyLength:'brief',saveHistory:false,shareDiagnostics:false}})});
   if(!response.ok){const data=await response.json().catch(()=>null);throw new Error(typeof data?.error==='string'?data.error:'AIO One is temporarily unavailable.');}
   if(!response.body)throw new Error('The reply stream is unavailable.');
   for await(const event of readAioStream(response.body)){
    if(controller.signal.aborted)break;
    if(event.type==='status')setStatus(event.label);
    if(event.type==='token'){text+=event.token;setDraft(text);}
    if(event.type==='error')throw new Error(event.message);
    if(event.type==='message_complete'){complete=true;break;}
   }
   if(controller.signal.aborted)return;
   if(!complete||!text.trim())throw new Error('The reply was interrupted. You can try your question again.');
   setTurns([...next,{id:makeId(),role:'assistant',content:text.trim()}]);
  }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:'Something went wrong. Please try again.');}
  finally{if(active.current===controller){active.current=null;setBusy(false);setDraft('');setStatus('');}}
 }
 function reset(){active.current?.abort();active.current=null;conversation.current='';lastQuestion.current='';setTurns([]);setDraft('');setError('');setBusy(false);setStatus('');setInput('');}
 return <section className="ax-wrap aio-farewell-interactive" id="last-questions" aria-labelledby="last-questions-title">
  <div className="aio-farewell-intro"><span className="ax-kicker">03 / A MOMENT TO REFLECT</span><h2 id="last-questions-title">{launched?'A chapter to remember.':'Before we turn the page.'}</h2><p>{launched?'The final conversation has closed, but everything you learned and created along the way is still yours.':'There is still a little time for one more conversation. Ask a question, share a reflection, or simply say goodbye. Every new beginning starts with something worth carrying forward.'}</p><blockquote>“The most meaningful part of any answer is what you do with it next.”<cite>A note from the Auronix team</cite></blockquote></div>
  {launched?<div className="aio-farewell-console"><h3>Thank you for being part of AIO One.</h3><p>The farewell chat is closed. Continue with AIO 3.</p><Link className="ax-btn" href="/aio/chat">Open AIO chat <ArrowRight size={16}/></Link></div>:
  <div className="aio-farewell-console">
   <header className="aio-farewell-head"><AuronixMark/><div><strong>AIO One</strong><small>Final conversations · AI assistant</small></div>{turns.length>0&&<button type="button" aria-label="Start over" onClick={reset}><RefreshCw size={17}/></button>}</header>
   <div className="aio-farewell-messages" data-native-scroll>
    {!turns.length&&<div className="aio-farewell-opening"><MessageCircle size={23}/><h3>One more question?</h3><p>Thank you for exploring AIO One. What would you like to ask before this chapter ends?</p></div>}
    {turns.map(turn=><div key={turn.id} className={'aio-farewell-message '+turn.role}><small>{turn.role==='user'?'You':'AIO One'}</small>{turn.role==='user'?<p>{turn.content}</p>:<AIMessageContent content={turn.content}/>}</div>)}
    {busy&&<div className="aio-farewell-message assistant"><small>AIO One</small>{draft?<AIMessageContent content={draft}/>:<p role="status">{status}</p>}</div>}
   </div>
   {error&&<div className="aio-farewell-error" role="alert">{error}{lastQuestion.current&&<button type="button" disabled={busy} onClick={()=>void ask(lastQuestion.current,true)}>Try again</button>}</div>}
   <div className="aio-farewell-suggestions"><div><span>Something to ask</span><button type="button" disabled={busy} onClick={()=>setOffset(n=>(n+3)%QUESTIONS.length)}><Shuffle size={14}/> More questions</button></div><div className="aio-farewell-chips">{Array.from({length:3},(_,i)=>QUESTIONS[(offset+i)%QUESTIONS.length]).map(q=><button type="button" disabled={busy} key={q} onClick={()=>{setInput(q);inputRef.current?.focus();}}>{q}<ArrowRight size={14}/></button>)}</div></div>
   <form className="aio-farewell-form" onSubmit={e=>{e.preventDefault();void ask(input);}}><label htmlFor="farewell-input" className="sr-only">Ask AIO One a final question</label><textarea ref={inputRef} id="farewell-input" value={input} maxLength={2000} rows={2} placeholder="Ask AIO One anything before we say goodbye…" onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void ask(input);}}}/>{busy?<button type="button" onClick={()=>active.current?.abort()} aria-label="Stop reply"><Square size={18}/></button>:<button type="submit" disabled={!input.trim()} aria-label="Send question"><ArrowUp size={21}/></button>}</form>
   <p className="aio-farewell-note">AI-generated replies · This panel does not save conversations to account history. <Link href="/privacy">Privacy</Link></p>
  </div>}
 </section>;
}
