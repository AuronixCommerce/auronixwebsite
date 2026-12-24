'use client';
import { revealAioWords } from '@/lib/aio/reveal-stream';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import Link from 'next/link';
import {ArrowRight,ArrowUp,Shuffle,Square,RefreshCw,Quote,Lock,ChevronDown,ArrowDownRight,Ban} from 'lucide-react';
import {AuronixMark} from './auronix-mark';
import {AIMessageContent} from './ai-message-content';
import {readAioStream} from '@/lib/aio/stream';
import {aioThreeLaunched} from '@/lib/aio/launch';
import type {AioChatMessage} from '@/lib/aio/types';
const FAREWELL_QUESTIONS=['What would your final message to us be?','What does the end of AIO One mean?','What advice would you leave for the next chapter?','What should we carry forward to AIO 3?','Can you write a goodbye for everyone who used AIO One?','What makes a new beginning special?','If you could leave one lesson behind, what would it be?','Will our saved conversations still be available?','Can you write a poem about beginnings and endings?'];
const FAREWELL_TOPICS=['A final message','Looking back','Looking ahead','Next chapter','A farewell','New beginnings','One lesson','Your history','A little poetry'];
function freshQuestions(exclude:number[]=[]){
 const pool=FAREWELL_QUESTIONS.map((_,i)=>i).filter(i=>!exclude.includes(i));
 for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
 return pool;
}
const makeId=()=>typeof crypto!=='undefined'&&typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
type Turn=AioChatMessage&{id:string};
export function AioFarewellChat({launched,kind='farewell',lockDetails}:{launched:boolean;kind?:'farewell'|'welcome';lockDetails?:ReactNode}){
 const welcome=kind==='welcome',locked=welcome?!launched:launched,modelName=welcome?'AIO 3':'AIO One';
 const unavailable=()=>welcome?!aioThreeLaunched():aioThreeLaunched();
 const QUESTIONS=welcome?['Help me think through a difficult decision.','Explain a complex idea step by step.','What can AIO 3 help me do?','Compare two approaches to solving a problem.','How can I become an Auronix supplier?','Help me plan my next project.','Review the logic behind an idea.','How can I explore my saved conversations?','Write a creative opening for a story.']:FAREWELL_QUESTIONS;
 const PROMPT_TOPICS=welcome?['A decision','Step by step','Explore AIO 3','Compare ideas','For suppliers','A project','Reason it out','Your history','Get creative']:FAREWELL_TOPICS;
 const [input,setInput]=useState(''),[turns,setTurns]=useState<Turn[]>([]),[busy,setBusy]=useState(false),[draft,setDraft]=useState(''),[status,setStatus]=useState(''),[error,setError]=useState(''),[suggested,setSuggested]=useState<number[]>([0,2,8]),[flying,setFlying]=useState(false),[landing,setLanding]=useState(0);
 const active=useRef<AbortController|null>(null),conversation=useRef(''),inputRef=useRef<HTMLTextAreaElement>(null),lastQuestion=useRef(''),messagesRef=useRef<HTMLDivElement>(null),followRef=useRef(true);
 const [following,setFollowing]=useState(true);
 const flightRef=useRef<{animation:Animation;node:HTMLElement}|null>(null);
 const mounted=useRef(false);
 useEffect(()=>{mounted.current=true;setSuggested(freshQuestions().slice(0,3));return()=>{mounted.current=false;active.current?.abort();flightRef.current?.animation.cancel();flightRef.current?.node.remove();flightRef.current=null;};},[]);
 useEffect(()=>{if(locked){active.current?.abort();flightRef.current?.animation.cancel();flightRef.current?.node.remove();flightRef.current=null;setFlying(false);}},[locked]);
 useEffect(()=>{const el=messagesRef.current;if(el&&followRef.current)el.scrollTop=el.scrollHeight;},[turns,draft,busy]);
 async function ask(value:string,retry=false){
  const question=value.trim().slice(0,2000);
  if(!question||active.current||flightRef.current||locked||unavailable())return;
  const controller=new AbortController();active.current=controller;
  const next=retry?turns:[...turns,{id:makeId(),role:'user' as const,content:question}];
  lastQuestion.current=question;followRef.current=true;setFollowing(true);setTurns(next);setInput('');setError('');setDraft('');setBusy(true);setStatus('Preparing your reply…');
  if(!conversation.current)conversation.current=makeId();
  let text='',complete=false;
  try{
   const response=await fetch('/api/aio/chat',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',signal:controller.signal,body:JSON.stringify({pathname:welcome?'/aio/3':'/aio/one/goodbye',conversationId:conversation.current,requestId:makeId(),messages:next.slice(-12).map(({role,content})=>({role,content:content.slice(0,6000)})),preferences:{model:welcome?'aio-3':'aio-one',farewell:!welcome,tone:welcome?'professional':'friendly',replyLength:welcome?'adaptive':'brief',saveHistory:false,shareDiagnostics:false}})});
   if(!response.ok){const data=await response.json().catch(()=>null);throw new Error(typeof data?.error==='string'?data.error:modelName+' is temporarily unavailable.');}
   if(!response.body)throw new Error('The reply stream is unavailable.');
   for await(const event of revealAioWords(readAioStream(response.body), controller.signal)){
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
 function selectSuggestion(index:number,source:HTMLButtonElement){
  if(busy||flightRef.current||locked||unavailable())return;
  const questionId=suggested[index],question=QUESTIONS[questionId],target=inputRef.current;
  const replace=()=>setSuggested(current=>current.map((id,i)=>i===index?(freshQuestions(current)[0]??id):id));
  const settle=()=>{if(!mounted.current||unavailable())return;setInput(current=>{const base=current.trim();return (!base||QUESTIONS.includes(base)?question:base+'\n'+question).slice(0,2000);});setLanding(n=>n+1);setFlying(false);target?.focus({preventScroll:true});};
  if(!target||typeof source.animate!=='function'||window.matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.acReduceMotion==='true'){replace();settle();return;}
  const from=source.getBoundingClientRect(),to=target.getBoundingClientRect();
  const node=document.createElement('div');node.className='aio-prompt-flight';node.textContent=question;node.setAttribute('aria-hidden','true');
  Object.assign(node.style,{left:from.left+'px',top:from.top+'px',width:from.width+'px',height:from.height+'px'});
  document.body.appendChild(node);
  const x=to.left+8-from.left,y=to.top+7-from.top,sx=Math.max(.35,Math.min(1.7,(to.width-16)/Math.max(1,from.width))),sy=Math.max(.35,Math.min(.85,36/Math.max(1,from.height)));
  let animation:Animation;
  try{animation=node.animate([{transform:'translate(0,0) scale(1)',opacity:1,offset:0},{transform:'translate(0,-12px) scale(1.035)',opacity:1,offset:.21},{transform:'translate('+x+'px,'+y+'px) scale('+sx+','+sy+')',opacity:.93,offset:.83},{transform:'translate('+x+'px,'+y+'px) scale('+sx+','+sy+')',opacity:0,offset:1}],{duration:560,easing:'cubic-bezier(.22,.72,.24,1)',fill:'forwards'});}
  catch{node.remove();replace();settle();return;}
  const flight={animation,node};flightRef.current=flight;setFlying(true);replace();
  const finish=()=>{node.remove();if(flightRef.current!==flight)return;flightRef.current=null;settle();};
  void animation.finished.then(finish,finish);
 }
 function reset(){flightRef.current?.animation.cancel();flightRef.current?.node.remove();flightRef.current=null;setFlying(false);followRef.current=true;setFollowing(true);active.current?.abort();active.current=null;conversation.current='';lastQuestion.current='';setTurns([]);setDraft('');setError('');setBusy(false);setStatus('');setInput('');}
 return <section className="aio-farewell-interactive aio-farewell-v2" id={welcome?"aio-three-chat":"last-questions"} aria-labelledby={welcome?"aio-three-chat-title":"last-questions-title"}>
  <div className="ax-wrap aio-reflection-wrap">
   <div className="aio-reflection-masthead"><span><span className="aio-reflection-dot"/> {welcome?'THE NEXT CONVERSATION':'THE FAREWELL EDITION'}</span><span>AURONIX INTELLIGENCE / {welcome?'03':'01'}</span></div>
   <div className="aio-reflection-intro">
    <div><span className="aio-reflection-kicker">{welcome?'03 — CHAT WITH AIO 3':'01 — A FINAL CONVERSATION'}</span><h2 id={welcome?'aio-three-chat-title':'last-questions-title'}>{welcome?<>A little more<br/><em>thought.</em></>:launched?<>A chapter<br/>to <em>remember.</em></>:<>One more<br/> <em>conversation.</em></>}</h2></div>
    <div><p>{welcome?(launched?'Bring a question, explore an idea, or think through your next step with AIO 3.':'Bring a question, explore an idea, or think through your next step. AIO 3 opens here at the shared launch time.'):launched?'AIO One has retired. The ideas you explored, the things you learned, and your saved conversations are still yours.':'Not every goodbye needs a speech. Sometimes, one last question is enough. Take a moment to reflect, ask something meaningful, or simply say goodbye.'}</p><span className="aio-reflection-signature"><AuronixMark/> A note from Auronix</span></div>
   </div>
   <div className="aio-reflection-desk">
    <aside className="aio-reflection-letter">
     <div className="aio-letter-top"><span>{welcome?'THE NEXT PAGE':'THE LAST PAGE'}</span><span>{welcome?'03':'01'}</span></div>
     <div className="aio-letter-art" aria-hidden="true"><div/><div/><div/><span><AuronixMark/></span></div>
     <Quote size={24} strokeWidth={1.3}/><blockquote>{welcome?'Make room for a better answer.':'Every answer was only a beginning.'}</blockquote>
     <p>{welcome?(launched?'Deeper reasoning, relevant context, and time to consider your question. Your next conversation starts here.':'Deeper reasoning, relevant context, and time to consider your question. The conversation begins when the countdown reaches zero.'):'Thank you for bringing your curiosity to AIO One. Whatever comes next, keep asking good questions.'}</p>
     <div className="aio-letter-signoff"><span>AURONIX</span><small>With appreciation, the Auronix team.</small></div>
    </aside>
    <div className="aio-farewell-console aio-model-console" data-locked={locked} aria-disabled={locked}>
    <fieldset className="aio-model-controls aio-reflection-chat" disabled={locked} aria-label={modelName+' conversation'}>
     <header className="aio-farewell-head"><span className="aio-reflection-avatar"><AuronixMark/></span><div><strong>{modelName}</strong><small>{welcome?'Considered answers · AI assistant':'Farewell conversation · AI assistant'}</small></div><span className="aio-reflection-status"><i/> {locked?(welcome?'LOCKED UNTIL LAUNCH':'DISCONTINUED'):welcome?'AVAILABLE NOW':'OPEN UNTIL RETIREMENT'}</span>{turns.length>0&&<button type="button" aria-label="Start a fresh conversation" title="Start over" onClick={reset}><RefreshCw size={17}/></button>}</header>
     <div className="aio-reflection-transcript">
      <div className="aio-farewell-messages" ref={messagesRef} data-native-scroll onScroll={e=>{const el=e.currentTarget;const f=el.scrollHeight-el.scrollTop-el.clientHeight<48;followRef.current=f;setFollowing(f);}}>
       {!turns.length&&<div className="aio-farewell-opening"><span className="aio-reflection-opening-mark aio-one-brand" role="img" aria-label={modelName}><span className="aio-one-brand-ring"/><AuronixMark/><span className="aio-one-brand-name">{welcome?'3':'One'}</span></span><h3>What would you like to ask?</h3><p>{welcome?'Ask a question worth thinking through.':'A question, a thought, or a few words to close this chapter.'}</p></div>}
       {turns.map(turn=><div key={turn.id} className={'aio-farewell-message '+turn.role}><small>{turn.role==='user'?'You':modelName}</small>{turn.role==='user'?<p>{turn.content}</p>:<AIMessageContent content={turn.content}/>}</div>)}
       {busy&&<div className="aio-farewell-message assistant"><small>{modelName}</small>{draft?<AIMessageContent content={draft} streaming/>:<div className="aio-reflection-thinking" role="status"><span aria-hidden="true"><i/><i/><i/></span><span className="aio-thinking-text">{status}</span></div>}</div>}
      </div>
      {!following&&<button className="aio-reflection-scroll" type="button" aria-label="Jump to latest reply" onClick={()=>{followRef.current=true;setFollowing(true);const el=messagesRef.current;if(el)el.scrollTop=el.scrollHeight;}}><ChevronDown size={18}/></button>}
     </div>
     {error&&<div className="aio-farewell-error" role="alert">{error}{lastQuestion.current&&<button type="button" disabled={busy} onClick={()=>void ask(lastQuestion.current,true)}>Try again</button>}</div>}
     <div className="aio-reflection-composer">
      <div className="aio-farewell-suggestions aio-prompt-deck">
       <div className="aio-prompt-deck-head"><span>START WITH A THOUGHT</span><button type="button" disabled={busy||flying} onClick={()=>setSuggested(current=>freshQuestions(current).slice(0,3))}><Shuffle size={14}/> New questions</button></div>
       <div className="aio-farewell-chips" data-native-scroll>{suggested.map((id,index)=><button type="button" disabled={busy||flying} key={index} onClick={e=>selectSuggestion(index,e.currentTarget)} aria-label={'Use question: '+QUESTIONS[id]}><span className="aio-prompt-content" key={id}><span className="aio-prompt-meta">{PROMPT_TOPICS[id]}<ArrowDownRight size={15}/></span><span className="aio-prompt-text">{QUESTIONS[id]}</span></span></button>)}</div>
      </div>
      <form className="aio-farewell-form" data-flying={flying} onSubmit={e=>{e.preventDefault();if(!flying)void ask(input);}}><label htmlFor={welcome?'aio-three-input':'farewell-input'} className="sr-only">{welcome?'Ask AIO 3':'Ask AIO One a final question'}</label>{landing>0&&<span key={landing} className="aio-prompt-landing" aria-hidden="true"/>}<textarea ref={inputRef} id={welcome?'aio-three-input':'farewell-input'} value={input} maxLength={2000} rows={2} placeholder={welcome?'Ask AIO 3 anything…':'Write your final question…'} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();if(!flying)void ask(input);}}}/>{busy?<button type="button" onClick={()=>active.current?.abort()} aria-label="Stop reply"><Square size={18}/></button>:<button type="submit" disabled={!input.trim()||flying} aria-label="Send question"><ArrowUp size={21}/></button>}</form>
      <p className="aio-farewell-note"><Lock size={12}/><span>AI-generated replies · Not saved to account history.</span><Link href="/privacy">Privacy</Link></p>
     </div>
    </fieldset>
    {locked&&<div className="aio-model-lock" role="status"><div className="aio-model-lock-card">{welcome?<Lock size={30}/>:<Ban size={32}/>}<span className="aio-reflection-kicker">{welcome?'OPENS AT LAUNCH':'DISCONTINUED'}</span><h3>{welcome?'AIO 3 is almost here.':'AIO One has retired.'}</h3><p>{welcome?'This chat unlocks automatically when the countdown ends.':'This conversation is closed. Your existing messages remain visible below.'}</p>{welcome?<>{lockDetails}<Link className="aio-reflection-next" href="#aio-three-early-access" onClick={()=>window.dispatchEvent(new Event('aio3:open-access'))}><Lock size={15}/> Access with password</Link></>:<Link className="aio-reflection-next" href="/aio/3#aio-three-chat">Chat with AIO 3 <ArrowRight size={17}/></Link>}</div></div>}
    </div>
   </div>
  </div>
 </section>;
}
