'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowRight,ArrowUp,ArrowUpRight,Shuffle,Square,RefreshCw,Quote,Sparkles,Lock,ChevronDown} from 'lucide-react';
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
 const active=useRef<AbortController|null>(null),conversation=useRef(''),inputRef=useRef<HTMLTextAreaElement>(null),lastQuestion=useRef(''),messagesRef=useRef<HTMLDivElement>(null),followRef=useRef(true);
 const [following,setFollowing]=useState(true);
 useEffect(()=>()=>{active.current?.abort();},[]);
 useEffect(()=>{setOffset(Math.floor(Math.random()*QUESTIONS.length));},[]);
 useEffect(()=>{if(launched)active.current?.abort();},[launched]);
 useEffect(()=>{const el=messagesRef.current;if(el&&followRef.current)el.scrollTop=el.scrollHeight;},[turns,draft,busy]);
 async function ask(value:string,retry=false){
  const question=value.trim().slice(0,2000);
  if(!question||active.current||launched||aioThreeLaunched())return;
  const controller=new AbortController();active.current=controller;
  const next=retry?turns:[...turns,{id:makeId(),role:'user' as const,content:question}];
  lastQuestion.current=question;followRef.current=true;setFollowing(true);setTurns(next);setInput('');setError('');setDraft('');setBusy(true);setStatus('Preparing your reply…');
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
 function reset(){followRef.current=true;setFollowing(true);active.current?.abort();active.current=null;conversation.current='';lastQuestion.current='';setTurns([]);setDraft('');setError('');setBusy(false);setStatus('');setInput('');}
 return <section className="aio-farewell-interactive aio-farewell-v2" id="last-questions" aria-labelledby="last-questions-title">
  <div className="ax-wrap aio-reflection-wrap">
   <div className="aio-reflection-masthead"><span><span className="aio-reflection-dot"/> THE FAREWELL EDITION</span><span>AURONIX INTELLIGENCE / 01</span></div>
   <div className="aio-reflection-intro">
    <div><span className="aio-reflection-kicker">01 — A FINAL CONVERSATION</span><h2 id="last-questions-title">{launched?<>A chapter<br/>to <em>remember.</em></>:<>One more<br/> <em>conversation.</em></>}</h2></div>
    <div><p>{launched?'AIO One has retired. The ideas you explored, the things you learned, and your saved conversations are still yours.':'Not every goodbye needs a speech. Sometimes, one last question is enough. Take a moment to reflect, ask something meaningful, or simply say goodbye.'}</p><span className="aio-reflection-signature"><AuronixMark/> A note from Auronix</span></div>
   </div>
   <div className="aio-reflection-desk">
    <aside className="aio-reflection-letter">
     <div className="aio-letter-top"><span>THE LAST PAGE</span><span>01</span></div>
     <div className="aio-letter-art" aria-hidden="true"><div/><div/><div/><span><AuronixMark/></span></div>
     <Quote size={24} strokeWidth={1.3}/><blockquote>Every answer was only a beginning.</blockquote>
     <p>Thank you for bringing your curiosity to AIO One. Whatever comes next, keep asking good questions.</p>
     <div className="aio-letter-signoff"><span>AURONIX</span><small>With appreciation, the Auronix team.</small></div>
    </aside>
    {launched?<div className="aio-farewell-console aio-reflection-closed"><AuronixMark/><span className="aio-reflection-kicker">THE CHAPTER IS CLOSED</span><h3>Thank you for being part of AIO One.</h3><p>The farewell conversation has ended. A new chapter awaits with AIO 3.</p><Link className="aio-reflection-next" href="/aio/chat">Continue with AIO <ArrowRight size={17}/></Link></div>:
    <div className="aio-farewell-console aio-reflection-chat">
     <header className="aio-farewell-head"><span className="aio-reflection-avatar"><AuronixMark/></span><div><strong>AIO One</strong><small>Farewell conversation · AI assistant</small></div><span className="aio-reflection-status"><i/> OPEN UNTIL RETIREMENT</span>{turns.length>0&&<button type="button" aria-label="Start a fresh conversation" title="Start over" onClick={reset}><RefreshCw size={17}/></button>}</header>
     <div className="aio-reflection-transcript">
      <div className="aio-farewell-messages" ref={messagesRef} data-native-scroll onScroll={e=>{const el=e.currentTarget;const f=el.scrollHeight-el.scrollTop-el.clientHeight<48;followRef.current=f;setFollowing(f);}}>
       {!turns.length&&<div className="aio-farewell-opening"><span className="aio-reflection-opening-mark"><Sparkles size={25} strokeWidth={1.35}/></span><h3>What would you like to ask?</h3><p>A question, a thought, or a few words to close this chapter.</p></div>}
       {turns.map(turn=><div key={turn.id} className={'aio-farewell-message '+turn.role}><small>{turn.role==='user'?'You':'AIO One'}</small>{turn.role==='user'?<p>{turn.content}</p>:<AIMessageContent content={turn.content}/>}</div>)}
       {busy&&<div className="aio-farewell-message assistant"><small>AIO One</small>{draft?<AIMessageContent content={draft}/>:<div className="aio-reflection-thinking" role="status"><span aria-hidden="true"><i/><i/><i/></span>{status}</div>}</div>}
      </div>
      {!following&&<button className="aio-reflection-scroll" type="button" aria-label="Jump to latest reply" onClick={()=>{followRef.current=true;setFollowing(true);const el=messagesRef.current;if(el)el.scrollTop=el.scrollHeight;}}><ChevronDown size={18}/></button>}
     </div>
     {error&&<div className="aio-farewell-error" role="alert">{error}{lastQuestion.current&&<button type="button" disabled={busy} onClick={()=>void ask(lastQuestion.current,true)}>Try again</button>}</div>}
     <div className="aio-reflection-composer">
      <div className="aio-farewell-suggestions"><div><span>NEED A LITTLE INSPIRATION?</span><button type="button" disabled={busy} onClick={()=>setOffset(n=>(n+3)%QUESTIONS.length)}><Shuffle size={14}/> Shuffle</button></div><div className="aio-farewell-chips">{Array.from({length:3},(_,i)=>QUESTIONS[(offset+i)%QUESTIONS.length]).map(q=><button type="button" disabled={busy} key={q} onClick={()=>void ask(q)}><span>{q}</span><ArrowUpRight size={15}/></button>)}</div></div>
      <form className="aio-farewell-form" onSubmit={e=>{e.preventDefault();void ask(input);}}><label htmlFor="farewell-input" className="sr-only">Ask AIO One a final question</label><textarea ref={inputRef} id="farewell-input" value={input} maxLength={2000} rows={2} placeholder="Write your final question…" onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();void ask(input);}}}/>{busy?<button type="button" onClick={()=>active.current?.abort()} aria-label="Stop reply"><Square size={18}/></button>:<button type="submit" disabled={!input.trim()} aria-label="Send question"><ArrowUp size={21}/></button>}</form>
      <p className="aio-farewell-note"><Lock size={12}/><span>AI-generated replies · Not saved to account history.</span><Link href="/privacy">Privacy</Link></p>
     </div>
    </div>}
   </div>
  </div>
 </section>;
}
