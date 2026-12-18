'use client';
import {useState} from 'react';
import Link from 'next/link';
import {LockKeyhole,Loader2,ArrowRight} from 'lucide-react';
import './aio3-early-access.css';
export function AioThreeEarlyAccess({launched}:{launched:boolean}){
 const [open,setOpen]=useState(false),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function unlock(){if(busy||!password)return;setBusy(true);setError('');try{const response=await fetch('/api/aio3/preview',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify({password})});const body=await response.json();if(!response.ok)throw Error(body.error||'Unable to unlock early access.');setPassword('');window.location.assign('/aio/3/preview');}catch(err){setError(err instanceof Error?err.message:'Unable to unlock early access.');setBusy(false);}}
 return <section className="ax-wrap aio3-early-access" id="aio-three-early-access"><div className="aio3-access-card"><div><span><LockKeyhole size={15}/>{launched?'AIO 3 CHAT':'EARLY ACCESS'}</span><h2>{launched?'Your next conversation starts here.':'Have an early-access password?'}</h2><p>Explore the full AIO 3 chat with detailed answers, Snuzeiiii web search and linked sources.</p></div>{launched?<Link className="aio3-access-button" href="/aio/3/preview">Open AIO 3 chat <ArrowRight size={16}/></Link>:<button type="button" className="aio3-access-button" onClick={()=>setOpen(value=>!value)} aria-expanded={open} aria-controls="aio3-access-form"><LockKeyhole size={16}/> Access with password</button>}
  {open&&!launched&&<form id="aio3-access-form" onSubmit={event=>{event.preventDefault();void unlock();}}><label htmlFor="aio3-preview-password">Early-access password</label><div><input id="aio3-preview-password" name="password" type="password" autoComplete="current-password" required maxLength={128} value={password} disabled={busy} onChange={event=>setPassword(event.target.value)}/><button type="submit" disabled={busy||!password}>{busy?<><Loader2 size={16} className="aio3-access-spin"/> Unlocking…</>:'Unlock AIO 3'}</button></div>{error&&<p role="alert" className="aio3-access-error">{error}</p>}<small>Access expires after two hours. This unlocks AIO 3 chat and does not grant administrator access.</small></form>}
 </div></section>;
}
