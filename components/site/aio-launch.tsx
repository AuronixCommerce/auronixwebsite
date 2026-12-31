'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowRight,ArrowUpRight,ArrowDown,Clock3,BrainCircuit,Layers3,MessageSquare,History,CheckCircle2} from 'lucide-react';
import {AuronixMark} from './auronix-mark';
import {AioThreeEarlyAccess} from './aio3-early-access';
import {Aio3PreviewChat} from './aio3-preview-chat';
import {AioFarewellChat} from './aio-farewell-chat';
import {AIO_LAUNCH_AT,AIO_LAUNCH_ISO,AIO_LAUNCH_LABEL,aioLaunchCountdown,aioThreeLaunched} from '@/lib/aio/launch';

export function useAioLaunchState(){
 const [launched,setLaunched]=useState(false);
 useEffect(()=>{
  let timer:ReturnType<typeof setTimeout>;
  const refresh=()=>{clearTimeout(timer);const now=Date.now();setLaunched(aioThreeLaunched(now));if(now<AIO_LAUNCH_AT)timer=setTimeout(refresh,Math.min(AIO_LAUNCH_AT-now+25,2147483647));};
  refresh();document.addEventListener('visibilitychange',refresh);window.addEventListener('focus',refresh);
  return()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',refresh);window.removeEventListener('focus',refresh);};
 },[]);
 return launched;
}
function useCountdown(){
 const [now,setNow]=useState<number|null>(null);
 useEffect(()=>{
  let timer:ReturnType<typeof setTimeout>;
  const tick=()=>{clearTimeout(timer);const t=Date.now();setNow(t);if(t<AIO_LAUNCH_AT)timer=setTimeout(tick,1000-(t%1000));};
  tick();document.addEventListener('visibilitychange',tick);window.addEventListener('focus',tick);
  return()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',tick);window.removeEventListener('focus',tick);};
 },[]);
 return now===null?null:aioLaunchCountdown(now);
}
type Countdown=ReturnType<typeof aioLaunchCountdown>|null;
const pad=(n:number)=>String(n).padStart(2,'0');
function LaunchClock({compact=false,remaining}:{compact?:boolean;remaining:Countdown}){
 const values=remaining?[remaining.days,remaining.hours,remaining.minutes,remaining.seconds]:null;
 const labels=['Days','Hours','Minutes','Seconds'];
 return <div className={compact?'aio-launch-clock compact':'aio-launch-clock'} aria-label="Countdown to the AIO transition" role="timer" aria-live="off">{labels.map((label,i)=><div className="aio-launch-unit" key={label}><span key={values?values[i]:-1}>{values?pad(values[i]):'--'}</span><small>{compact?['d','h','m','s'][i]:label}</small></div>)}</div>;
}

export function AioLaunchStrip(){
 const remaining=useCountdown(),launched=remaining?.total===0;
 return <aside className="aio-launch-strip" data-launched={launched} aria-label="AIO release announcement">
  <div className="aio-launch-strip-inner">
   <Link href="/aio/one/goodbye" className="aio-launch-strip-farewell"><span className="aio-strip-mark"><AuronixMark/></span><span className="aio-strip-label"><small>{launched?'THE FIRST CHAPTER':'THE FINAL CHAPTER'}</small><strong>{launched?'Remember AIO One':'Goodbye, AIO One.'}</strong></span><ArrowUpRight size={14}/></Link>
   <div className="aio-strip-center">{launched?<span className="aio-strip-live"><span className="aio-launch-live-dot"/>The next chapter is here</span>:<><span className="aio-strip-until">Transition in</span><LaunchClock compact remaining={remaining}/></>}</div>
   <Link href="/aio/3" className="aio-launch-strip-welcome"><span className="aio-strip-label"><small>{launched?'AVAILABLE IN CHAT':'THE NEXT CHAPTER'}</small><strong>Hello, AIO 3.</strong></span><span className="aio-strip-arrow"><ArrowRight size={16}/></span></Link>
  </div>
  {!launched&&<div className="aio-strip-progress" aria-hidden="true"><span style={{width:((remaining?.progress||0)*100)+'%'}}/></div>}
 </aside>;
}

function LaunchArtwork({farewell}:{farewell:boolean}){
 return <div className="aio-launch-art" aria-hidden="true">
  <div className="aio-art-field"/>
  <div className="aio-art-rings">
   {Array.from({length:7},(_,i)=><i key={i} style={{inset:(i*5.7)+'%',opacity:0.22+i*.085}}/>)}
  </div>
  <div className="aio-art-meridian meridian-a"/><div className="aio-art-meridian meridian-b"/>
  <div className="aio-art-orbit"><span/><span/></div>
  <div className="aio-art-core"><div className="aio-art-core-surface"/><div className="aio-art-signature"><AuronixMark/><span>AIO</span></div><strong>{farewell?'01':'03'}</strong></div>
  <div className="aio-art-caption"><span>{farewell?'THE ORIGINAL INTELLIGENCE':'THE NEXT INTELLIGENCE'}</span><span> AURONIX / {farewell?'01':'03'}</span></div>
 </div>;
}

function LaunchTimer({farewell}:{farewell:boolean}){
 const remaining=useCountdown(),launched=remaining?.total===0;
 return <section className="aio-launch-timer-panel" aria-label="Release countdown">
  <div className="aio-timer-top"><span><Clock3 size={15}/>{launched?(farewell?'AIO One is discontinued':'Available in website chat'):(farewell?'Time until the farewell':'Time until launch')}</span><span className="aio-timer-state"><i/>{launched?(farewell?'DISCONTINUED':'AVAILABLE NOW'):'LIVE COUNTDOWN'}</span></div>
  {launched?<div className="aio-timer-complete"><CheckCircle2 size={26}/><strong>{farewell?'AIO One · Discontinued':'Welcome to AIO 3.'}</strong></div>:<LaunchClock remaining={remaining}/>}
  {!launched&&<div className="aio-launch-progress" aria-hidden="true"><span style={{width:((remaining?.progress||0)*100)+'%'}}/></div>}
  <div className="aio-timer-bottom"><time dateTime={AIO_LAUNCH_ISO}>{AIO_LAUNCH_LABEL}</time><span>01 <ArrowRight size={12}/> 03</span></div>
 </section>;
}

export function AioLaunchExperience({kind}:{kind:'farewell'|'welcome'}){
 const farewell=kind==='farewell',launched=useAioLaunchState(),remaining=useCountdown();
 const cards=farewell?[
 {icon:MessageSquare,title:'Every question mattered.',text:'AIO One was built around considered, concise answers. Thank you to everyone who explored it, challenged it and brought their curiosity.'},
 {icon:History,title:'Your work carries forward.',text:'Your saved conversations stay in your history. The model transition does not delete your previous chats.'},
 {icon:Layers3,title:'The next chapter.',text:'AIO 3 takes the place of AIO One in website chat. AIO 2 and AIO 2 Fast remain available.'}
 ]:[
 {icon:BrainCircuit,title:'Reasoning that fits the question.',text:'Responsive everyday answers, with deeper reasoning for complex work and detailed requests.'},
 {icon:Layers3,title:'Context with purpose.',text:'AIO’s knowledge integrations and relevant conversation context help make responses more useful.'},
 {icon:History,title:'A seamless transition.',text:'At the shared deadline, AIO 3 replaces AIO One in website chat. Your saved conversations and other modes remain.'}
 ];
 return <div className={'aio-launch-experience '+(farewell?'farewell':'welcome')}>
  <section className="aio-launch-stage">
   <div className="aio-launch-grid" aria-hidden="true"/><div className="aio-launch-halo" aria-hidden="true"/>
   <div className="aio-launch-hero-inner">
    <div className="aio-launch-topline"><Link href="/aio"><AuronixMark/><span>AURONIX INTELLIGENCE</span></Link><span>CHAPTER {farewell?'01 / FAREWELL':'03 / ARRIVAL'}</span></div>
    <div className="aio-launch-hero-grid">
     <div className="aio-launch-copy">
      <div className="aio-launch-eyebrow"><span className="aio-launch-live-dot"/>{farewell?(launched?'THE CHAPTER IS CLOSED':'THE FINAL CHAPTER'):(launched?'THE NEXT CHAPTER BEGINS':'COUNTDOWN TO THE NEXT CHAPTER')}</div>
      <h1>{farewell?<>Goodbye,<br/><em>AIO One.</em></>:<>Hello,<br/><em>AIO 3.</em></>}</h1>
      <p className="aio-launch-subline">{farewell?'Some endings are the beginning of something more.':'Intelligence, with a little more thought.'}</p>
      <p className="aio-launch-lead">{farewell?'To every person who brought a question, a little curiosity, or an idea to AIO One: thank you. This chapter is ending, but yours is still being written.':'A new expression of Auronix Intelligence, developed by Auronix Commerce LLC. Designed for more considered answers, thoughtful reasoning, and a focus on what matters.'}</p>
      <div className="aio-launch-ctas"><Link className="aio-launch-primary" onClick={()=>{if(!farewell&&!launched)window.dispatchEvent(new Event('aio3:open-access'));}} href={farewell?(launched?'/aio/3':'#last-questions'):launched?'#aio-three-chat':'#aio-three-early-access'}>{farewell?(launched?'Meet AIO 3':'Ask one last question'):launched?'Chat with AIO 3':'Access with password'} {launched?<ArrowRight size={18}/>:<ArrowDown size={18}/>}</Link><Link className="aio-launch-secondary" href={farewell?'/aio/3':'/aio/one/goodbye'}>{farewell?'Discover AIO 3':'Remember AIO One'} <ArrowUpRight size={16}/></Link></div>
     </div>
     <LaunchArtwork farewell={farewell}/>
    </div>
    <LaunchTimer farewell={farewell}/>
    <div className="aio-launch-stage-footer"><span>DEVELOPED BY AURONIX COMMERCE LLC</span><span>{farewell?'01 — THE ORIGINAL':'03 — THE NEXT CHAPTER'}</span></div>
   </div>
  </section>
  {!farewell&&<AioThreeEarlyAccess launched={launched}/>}
  {!farewell&&launched?<section className="ax-wrap py-8" id="aio-three-chat"><Aio3PreviewChat access="preview"/></section>:<AioFarewellChat launched={launched} kind={kind} lockDetails={<LaunchClock remaining={remaining}/>}/>}
  {farewell?<section className="aio-legacy-v2" id="launch-details"><div className="ax-wrap aio-legacy-inner">
   <div className="aio-legacy-heading"><span className="aio-reflection-kicker">02 — THE LEGACY</span><h2>The chapter ends.<br/><em>The story continues.</em></h2><p>What began with AIO One carries forward in the things you discovered, created and learned.</p></div>
   <div className="aio-legacy-rows">{cards.map(({icon:Icon,title,text},i)=><article key={title}><span className="aio-legacy-number">0{i+1}</span><div className="aio-legacy-icon"><Icon size={24} strokeWidth={1.4}/></div><div><h3>{title}</h3><p>{text}</p></div></article>)}</div>
   <div className="aio-legacy-transition"><div className="aio-legacy-transition-top"><span>AURONIX INTELLIGENCE</span><span>{launched?'THE TRANSITION IS COMPLETE':'THE NEXT CHAPTER AWAITS'}</span></div>
    <div className="aio-legacy-models"><div className="aio-legacy-model original"><span className="aio-legacy-emblem"><i/><i/><AuronixMark/></span><small>CHAPTER 01</small><strong>AIO One.</strong><span>{launched?'Retired from website chat':'The final chapter'}</span></div><div className="aio-legacy-bridge"><i/><ArrowRight size={24} strokeWidth={1.3}/><i/></div><div className="aio-legacy-model arrival"><span className="aio-legacy-emblem"><i/><i/><AuronixMark/></span><small>CHAPTER 03</small><strong>AIO 3.</strong><span>{launched?'Available in website chat':'The next chapter'}</span></div></div>
    <div className="aio-legacy-transition-bottom"><div><h3>Here’s to what comes next.</h3><time dateTime={AIO_LAUNCH_ISO}>{AIO_LAUNCH_LABEL}</time></div><Link href="/aio/3">Discover AIO 3 <ArrowUpRight size={18}/></Link></div>
   </div>
   <p className="aio-launch-disclosure">Existing developer API contracts remain unchanged by the website chat transition. <Link href="/aio/developers#technical-specs">Technical details</Link></p>
  </div></section>:<section className="ax-wrap aio-launch-editorial" id="launch-details">
   <div className="aio-launch-editorial-head"><span className="aio-launch-section-index">{farewell?'01 / THE LEGACY':'03 / THE EXPERIENCE'}</span><div><h2>{farewell?'What we carry forward.':'More room for better answers.'}</h2><p>{farewell?'A farewell to a product, not to the things you discovered with it.':'An evolution of the Auronix assistant experience, focused on clarity and useful reasoning.'}</p></div></div>
   <div className="aio-launch-feature-grid">{cards.map(({icon:Icon,title,text},i)=><article key={title}><div className="aio-feature-top"><Icon size={25} strokeWidth={1.5}/><span>0{i+1}</span></div><h3>{title}</h3><p>{text}</p></article>)}</div>
   <div className="aio-launch-transition"><div className="aio-transition-model"><AuronixMark/><span><small>CHAPTER 01</small><strong>AIO One</strong></span></div><div className="aio-transition-line"><span/><ArrowRight size={19}/><span/></div><div className="aio-transition-model next"><AuronixMark/><span><small>CHAPTER 03</small><strong>AIO 3</strong></span></div><Link href={farewell?'/aio/3':'/aio/one/goodbye'}>{farewell?'Meet the next chapter':'Visit the farewell'} <ArrowUpRight size={15}/></Link></div>
   <p className="aio-launch-disclosure">{farewell?'Existing developer API contracts are not changed by the website chat transition.':'Developed by Auronix Commerce LLC using third-party foundation models. Availability and response quality depend on provider capacity and configuration. Developer API availability is separate.'} <Link href="/aio/developers#technical-specs">Technical details</Link></p>
  </section>}
 </div>;
}
