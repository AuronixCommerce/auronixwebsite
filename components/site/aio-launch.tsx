'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {ArrowRight,ArrowUpRight,Clock3} from 'lucide-react';
import {AuronixMark} from './auronix-mark';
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
  tick();document.addEventListener('visibilitychange',tick);return()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',tick);};
 },[]);
 return now===null?null:aioLaunchCountdown(now);
}
const pad=(n:number)=>String(n).padStart(2,'0');
function LaunchClock({compact=false}:{compact?:boolean}){
 const remaining=useCountdown();
 const values=remaining?[remaining.days,remaining.hours,remaining.minutes,remaining.seconds]:null;
 const labels=['Days','Hours','Minutes','Seconds'];
 return <div className={compact?'aio-launch-clock compact':'aio-launch-clock'} aria-label="Countdown to the AIO transition" role="timer" aria-live="off">{labels.map((label,i)=><div className="aio-launch-unit" key={label}><span>{values?pad(values[i]):'--'}</span><small>{compact?label[0].toLowerCase():label}</small></div>)}</div>;
}

export function AioLaunchStrip(){
 const launched=useAioLaunchState();
 return <aside className="aio-launch-strip" aria-label="AIO release announcement"><div className="aio-launch-strip-inner"><span className="aio-launch-strip-copy"><span className="aio-launch-live-dot"/><span>{launched?'A new chapter. AIO 3 is here.':'AIO One is saying goodbye.'}</span></span>{!launched&&<LaunchClock compact/>}<div className="aio-launch-strip-links"><Link href="/aio/one/goodbye">{launched?'Remember AIO One':'Say goodbye'} <ArrowUpRight size={13}/></Link><Link href="/aio/3">{launched?'Meet AIO 3':'Meet what’s next'} <ArrowRight size={14}/></Link></div></div></aside>;
}

export function AioLaunchExperience({kind}:{kind:'farewell'|'welcome'}){
 const farewell=kind==='farewell',launched=useAioLaunchState(),remaining=useCountdown();
 return <div className={'aio-launch-experience '+(farewell?'farewell':'welcome')}>
  <section className="aio-launch-stage">
   <div className="aio-launch-grid" aria-hidden="true"/><div className="aio-launch-halo" aria-hidden="true"/>
   <div className="aio-launch-eyebrow"><span className="aio-launch-live-dot"/>{farewell?(launched?'THE CHAPTER IS CLOSED':'THE FINAL CHAPTER'):(launched?'THE NEXT CHAPTER BEGINS':'COUNTDOWN TO THE NEXT CHAPTER')}</div>
   <div className="aio-launch-art" aria-hidden="true"><div className="aio-launch-orbit orbit-1"/><div className="aio-launch-orbit orbit-2"/><div className="aio-launch-orbit orbit-3"/><div className="aio-launch-wordmark"><AuronixMark/><span>{farewell?'One':'3'}</span></div></div>
   <h1>{farewell?<>Goodbye,<br/><em>AIO One.</em></>:<>Hello,<br/><em>AIO 3.</em></>}</h1>
   <p className="aio-launch-lead">{farewell?'Every beginning deserves a beautiful ending. To every person who brought a question, a little curiosity, or an idea to AIO One: thank you. This chapter is ending, but yours is still being written.': 'A new chapter of the Auronix assistant experience. More considered answers, thoughtful reasoning, and a focus on what matters.'}</p>
   <div className="aio-launch-timer-panel">
    <div className="aio-launch-timer-heading"><Clock3 size={15}/><span>{launched?(farewell?'AIO One has retired from website chat':'AIO 3 is available in website chat'):(farewell?'Until we say goodbye':'Until the new chapter begins')}</span></div>
    {!launched&&<LaunchClock/>}
    <div className="aio-launch-progress" aria-hidden="true"><span style={{width:((remaining?.progress||0)*100)+'%'}}/></div>
    <time dateTime={AIO_LAUNCH_ISO}>{AIO_LAUNCH_LABEL}</time>
   </div>
   <div className="aio-launch-ctas"><Link className="aio-launch-primary" href={farewell?'/aio/3':launched?'/aio/chat':'/aio'}>{farewell?'Discover AIO 3':launched?'Open AIO chat':'Explore AIO today'} <ArrowRight size={17}/></Link><Link className="aio-launch-secondary" href={farewell?(launched?'/aio/chat':'#last-questions'):'/aio/one/goodbye'}>{farewell?(launched?'Open AIO chat':'Ask one last question'):'Say goodbye to AIO One'} <ArrowUpRight size={16}/></Link></div>
   <p className="aio-launch-footnote">{farewell?'Your saved conversations remain in your history. Existing developer API contracts are not changed by the website chat transition.':'AIO 3 is an Auronix application mode powered by existing third-party inference infrastructure, not a newly trained foundation model. Developer API availability is separate.'}</p>
  </section>
  {farewell&&<AioFarewellChat launched={launched}/>}
  <section className="ax-wrap aio-launch-story">
   <div><span className="ax-kicker">{farewell?'01 / LOOKING BACK':'01 / WHAT’S NEXT'}</span><h2>{farewell?'The first step was never the last.':'Built for a more considered reply.'}</h2><p>{farewell?'AIO One introduced a considered, concise approach to the Auronix assistant. Its retirement makes room for a new website chat mode, while your conversations and the existing AIO 2 modes remain.':'AIO 3 uses a higher reasoning setting and a larger bounded response budget on Groq. It is designed to prepare carefully, preserve useful context, and deliver clear answers without unnecessary filler.'}</p></div>
   <div><span className="ax-kicker">{farewell?'02 / MOVING FORWARD':'02 / THE TRANSITION'}</span><h2>{farewell?'Thank you for the journey.':'One transition. Your history stays.'}</h2><p>{farewell?'The model selector will move AIO One users to AIO 3 at the shared deadline. No additional signup is needed for the website mode.':'At the deadline, AIO 3 replaces AIO One in website chat. AIO 2 and AIO 2 Fast stay available. Upstream capacity, accuracy and availability remain subject to provider limits.'}</p><Link className="ax-text-link" href={farewell?'/aio/3':'/aio'}>{farewell?'Explore the next chapter':'Explore AIO modes'} <ArrowUpRight size={16}/></Link></div>
  </section>
 </div>;
}
