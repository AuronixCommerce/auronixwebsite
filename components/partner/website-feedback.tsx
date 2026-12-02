'use client';

import {useEffect,useRef,useState,type FormEvent} from 'react';
import {usePathname} from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import {CheckCircle2,Crosshair,MessageSquare,MousePointer2,X,ArrowUpRight} from 'lucide-react';
import {AuronixMark} from '@/components/site/auronix-mark';
import {CustomerActionSecurity} from '@/components/site/customer-action-security';
import {PUBLIC_PAGES} from '@/lib/design/navigation';
import {FEEDBACK_AREAS,describeFeedbackElement,feedbackSelector,type FeedbackLocation} from '@/lib/feedback-location';
import {portalApi} from './access';

export function WebsiteFeedback(){
 const pathname=usePathname() || '/';
 const [open,setOpen]=useState(false),[picking,setPicking]=useState(false),[rect,setRect]=useState<{left:number;top:number;width:number;height:number}|null>(null);
 const [path,setPath]=useState(pathname),[kind,setKind]=useState('Broken page'),[area,setArea]=useState(''),[spot,setSpot]=useState<FeedbackLocation|null>(null),[detail,setDetail]=useState(''),[message,setMessage]=useState(''),[email,setEmail]=useState(''),[consent,setConsent]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[done,setDone]=useState(''),[token,setToken]=useState(''),[reset,setReset]=useState(0),[preview,setPreview]=useState(false);
 const pickingRef=useRef(false),target=useRef<Element|null>(null),trigger=useRef<HTMLButtonElement>(null);
 const pages=Array.from(new Map([...PUBLIC_PAGES,{path:pathname,title:'Current page'}].map(p=>[p.path,p])).values()).sort((a,b)=>a.title.localeCompare(b.title));
 useEffect(()=>{setOpen(false);setPicking(false);pickingRef.current=false;setPreview(false);setRect(null);setPath(pathname);setSpot(null);setArea('');setDone('');setError('');},[pathname]);
 useEffect(()=>{
  const show=()=>{setPicking(false);setPreview(false);setRect(null);pickingRef.current=false;setOpen(true);setDone('');setError('');};
  window.addEventListener('auronix:feedback',show);return()=>window.removeEventListener('auronix:feedback',show);
 },[pathname]);
 useEffect(()=>{
  const hash=window.location.hash;
  if(!hash.startsWith('#feedback-spot='))return;
  let selector='';try{selector=feedbackSelector(decodeURIComponent(hash.slice(15)));}catch{return;}
  if(!selector)return;
  const item=document.querySelector(selector);if(!item)return;
  item.scrollIntoView({block:'center',behavior:'instant'});
  target.current=item;const r=item.getBoundingClientRect();setRect({left:r.left,top:r.top,width:r.width,height:r.height});setPreview(true);
  const timer=setTimeout(()=>{setPreview(false);setRect(null);},15000);return()=>clearTimeout(timer);
 },[pathname]);
 useEffect(()=>{
  if(!picking&&!preview)return;
  const update=()=>{const r=target.current?.getBoundingClientRect();if(r)setRect({left:r.left,top:r.top,width:r.width,height:r.height});};
  const candidate=(element:EventTarget|null)=>{if(!(element instanceof Element)||element.closest('[data-feedback-ui]')||['HTML','BODY','SCRIPT','STYLE'].includes(element.tagName))return null;return element.closest('button,a,input,select,textarea,label,video') || element.closest('svg') || element;};
  const move=(e:PointerEvent)=>{const item=candidate(e.target);if(item){target.current=item;update();}};
  const finish=(item:Element)=>{const found=describeFeedbackElement(item);setSpot(found);setArea(found.area);setPath(pathname);setPicking(false);setRect(null);setOpen(true);};
  const click=(e:MouseEvent)=>{const item=candidate(e.target);if(!item)return;e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();finish(item);};
  const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.preventDefault();setPicking(false);setPreview(false);setRect(null);if(picking)setOpen(true);}else if(picking&&['Enter',' '].includes(e.key)){const item=candidate(e.target);if(item){e.preventDefault();e.stopPropagation();finish(item);}}};
  if(picking){document.addEventListener('pointermove',move,true);document.addEventListener('click',click,true);}
  document.addEventListener('keydown',key,true);window.addEventListener('scroll',update,true);window.addEventListener('resize',update);
  return()=>{document.removeEventListener('pointermove',move,true);document.removeEventListener('click',click,true);document.removeEventListener('keydown',key,true);window.removeEventListener('scroll',update,true);window.removeEventListener('resize',update);};
 },[picking,preview,pathname]);
 async function submit(e:FormEvent){
  e.preventDefault();if(busy)return;setError('');
  if(!area){setError('Choose the block or area that needs attention.');return;}
  setBusy(true);
  try{
   const location=spot?{...spot,area}:{area,label:'',selector:'',tag:'',viewport:{width:window.innerWidth,height:window.innerHeight},pageWidth:path===pathname?document.documentElement.scrollWidth:0,scrollY:path===pathname?window.scrollY:0};
   const result=await portalApi('/api/feedback',{kind,path,location,locationDetail:detail,message,email,contactConsent:consent,turnstileToken:token});setDone(result.reference);setMessage('');setDetail('');
  }catch(e){setError(e instanceof Error?e.message:'Unable to save feedback. Please try again.');}
  finally{setBusy(false);setToken('');setReset(n=>n+1);}
 }
 if(/^\/(admin|auth|api)(\/|$)/.test(pathname))return null;
 return <>
  <button data-feedback-ui ref={trigger} type="button" className="op-feedback-trigger" aria-label="Give website feedback" onClick={()=>{setPicking(false);setPreview(false);setRect(null);pickingRef.current=false;setOpen(true);setDone('');setError('');}}><MessageSquare size={16}/><span>Feedback</span></button>
  {(picking||preview)&&<div data-feedback-ui className="feedback-picker-tools" role="status"><MousePointer2 size={20}/><div><strong>{picking?'Point to the issue':'Reported location'}</strong><span>{picking?'Tap a block or control. Use Tab + Enter with a keyboard.':'The outlined element was selected in the feedback report.'}</span></div><button type="button" onClick={()=>{setPicking(false);setPreview(false);setRect(null);if(picking)setOpen(true);}}>{picking?'Cancel':'Close'}<X size={16}/></button></div>}
  {rect&&(picking||preview)&&<div data-feedback-ui className="feedback-target-outline" style={{left:Math.max(0,rect.left),top:Math.max(0,rect.top),width:Math.max(0,Math.min(rect.left+rect.width,window.innerWidth)-Math.max(0,rect.left)),height:Math.max(0,Math.min(rect.top+rect.height,window.innerHeight)-Math.max(0,rect.top))}}/>}
  <Dialog.Root open={open} onOpenChange={v=>{if(!busy)setOpen(v);}}><Dialog.Portal><Dialog.Overlay data-feedback-ui className="feedback-dialog-overlay"/><Dialog.Content data-feedback-ui className="feedback-dialog" onCloseAutoFocus={e=>{if(pickingRef.current){e.preventDefault();return;}e.preventDefault();trigger.current?.focus();}} onOpenAutoFocus={()=>{pickingRef.current=false;}}>
   <header className="feedback-brand"><AuronixMark/><span>AURONIX <small>MAKE IT BETTER, TOGETHER</small></span><Dialog.Close aria-label="Close feedback" disabled={busy}><X size={20}/></Dialog.Close></header>
   {done?<div className="feedback-success"><CheckCircle2 size={38}/><Dialog.Title>Right to the right place.</Dialog.Title><Dialog.Description>Your feedback and page location are saved for the team.</Dialog.Description><p>Reference <strong>{done}</strong></p><button className="op-primary" type="button" onClick={()=>setOpen(false)}>Back to the website</button></div>:<form onSubmit={submit}>
    <Dialog.Title>Show us what needs fixing.</Dialog.Title><Dialog.Description>A missing button? A confusing step? Help us find the exact spot.</Dialog.Description>
    <div className="feedback-form-row"><label>Page to improve<select required value={path} onChange={e=>{setPath(e.target.value);setSpot(null);setArea('');}}>{pages.map(p=><option key={p.path} value={p.path}>{p.title} · {p.path}</option>)}</select></label><label>Type<select value={kind} onChange={e=>setKind(e.target.value)}><option>Broken page</option><option>Confusing step</option><option>Suggestion</option></select></label></div>
    <div className="feedback-location-card"><div><Crosshair size={19}/><strong>{spot?'Location selected':'Pinpoint the problem'}</strong></div><p>{spot?`${spot.area} · ${spot.label}`:'Select the exact block, button or element on this page.'}</p><button className="op-secondary" type="button" disabled={path!==pathname} onClick={()=>{pickingRef.current=true;setOpen(false);setPicking(true);setPreview(false);setRect(null);}}><MousePointer2 size={16}/>{spot?'Choose a different spot':'Point to the issue'}</button>{path!==pathname&&<p className="feedback-hint">Choose an area below, or <a href={path} target="_blank" rel="noopener noreferrer">open this page <ArrowUpRight size={12}/></a> and use Feedback there to point to an element.</p>}</div>
    <label>Block or area<select required value={area} onChange={e=>{setArea(e.target.value);setSpot(null);}}><option value="">Choose the affected area</option>{FEEDBACK_AREAS.map(a=><option key={a}>{a}</option>)}</select></label>
    <label>Exact location <span className="feedback-optional">Optional</span><input value={detail} onChange={e=>setDetail(e.target.value)} maxLength={240} placeholder="e.g. Supplier form → email field → Send code"/></label>
    <label>What happened?<textarea required minLength={10} maxLength={3000} rows={4} value={message} onChange={e=>setMessage(e.target.value)} placeholder="What did you expect, and what happened instead?"/></label>
    <p className="feedback-hint">We attach the page location and screen size. Field values, chat messages and screenshots aren’t collected. Please leave out passwords and verification codes.</p>
    <label className="feedback-consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>The team may contact me about this feedback.</span></label>
    {consent&&<label>Reply email<input type="email" required maxLength={320} value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email"/></label>}
    <CustomerActionSecurity resetKey={reset} onToken={setToken}/>{error&&<p className="op-error" role="alert">{error}</p>}
    <button className="op-primary feedback-submit" disabled={busy || (!!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY&&!token)}>{busy?'Sending…':'Send feedback'}</button>
   </form>}
  </Dialog.Content></Dialog.Portal></Dialog.Root>
 </>;
}
