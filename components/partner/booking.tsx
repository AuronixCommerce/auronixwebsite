"use client";
import {useCallback,useEffect,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {Calendar,Clock,Check,CheckCircle2,RefreshCw,ShieldCheck,Mail,CalendarDays} from 'lucide-react';
import {PartnerAccess,portalApi} from './access';
import {callCalendarFile,callDate,callTimeZone,normalizeCallSchedule,type CallScheduleSlot} from '@/lib/partner/booking';
import {userFacingError} from '@/lib/user-facing-error';

type Receipt={booking:{id:string;startsAt:number;duration:number;displayTimeZone?:string};emailStatus:string};
export function PartnershipBooking(){
 const [slots,setSlots]=useState<CallScheduleSlot[]>([]),[selected,setSelected]=useState(''),[email,setEmail]=useState(''),[gate,setGate]=useState(false),[busy,setBusy]=useState(false),[availability,setAvailability]=useState<'loading'|'ready'|'error'>('loading'),[loadError,setLoadError]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState(''),[receipt,setReceipt]=useState<Receipt|null>(null),[zone,setZone]=useState('UTC'),[name,setName]=useState(''),[topic,setTopic]=useState(''),[confirmed,setConfirmed]=useState(false);
 const load=useCallback(async(signal?:AbortSignal)=>{
  setAvailability('loading');setLoadError('');
  try{
   const d=await portalApi('/api/partner/bookings',undefined,{signal});
   if(signal?.aborted)return;
   if(!Array.isArray(d.slots))throw Error('Availability could not be loaded. Please try again.');
   const items=normalizeCallSchedule(Object.fromEntries((Array.isArray(d.schedule)?d.schedule:d.slots).map((s:CallScheduleSlot)=>[s.id,s])));
   setSlots(items);setAvailability('ready');
   setSelected(previous=>items.some(s=>s.id===previous&&s.status==='open')?previous:'');
  }catch(e){if(signal?.aborted)return;setAvailability('error');setLoadError(userFacingError(e,'Availability could not be loaded. Please try again.'));}
 },[]);
 useEffect(()=>{
  const controller=new AbortController();setZone(callTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone));void load(controller.signal);
  // Checking a booking session must not depend on unrelated supplier or support queries.
  void portalApi('/api/partner/access',undefined,{signal:controller.signal}).then(d=>{if(!controller.signal.aborted)setEmail(d.email || '');}).catch(()=>{});
  return()=>controller.abort();
 },[load]);
 const slot=slots.find(s=>s.id===selected&&s.status==='open');
 const openCount=slots.filter(s=>s.status==='open').length;
 const dates=Array.from(new Set(slots.map(s=>new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(s.startsAt))));
 const dateKey=(s:CallScheduleSlot)=>new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(s.startsAt);
 async function book(event:FormEvent<HTMLFormElement>){
  event.preventDefault();if(busy)return;setError('');setNotice('');
  if(!slot||slot.startsAt<=Date.now()){setSelected('');setError('Please choose an available time before continuing.');void load();return;}
  if(!email){setGate(true);return;}
  if(!confirmed){setError('Review the selected time and confirm your consent.');return;}
  setBusy(true);
  try{
   const d=await portalApi('/api/partner/bookings',{action:'book',slotId:selected,name,topic,confirmed:true,timeZone:zone});
   if(!d.success||!d.booking)throw Error('We could not confirm this appointment. Please try again.');
   setReceipt(d);
  }catch(e){
   const failure=e as Error&{status?:number};setError(userFacingError(e,'Your appointment could not be confirmed. Please try again.'));
   if(failure.status===401){setEmail('');setGate(true);setConfirmed(false);}
   if(failure.status===409){setSelected('');setConfirmed(false);await load();}
  }finally{setBusy(false);}
 }
 function calendar(){if(!receipt)return;const url=URL.createObjectURL(new Blob([callCalendarFile(receipt.booking)],{type:'text/calendar;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='auronix-partnership-call.ics';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 if(receipt)return <section className="call-receipt op-card" aria-labelledby="call-receipt-title" role="status"><span className="call-success-mark"><CheckCircle2 size={30}/></span><span className="op-kicker">APPOINTMENT CONFIRMED</span><h2 id="call-receipt-title">Your next conversation is booked.</h2><p className="call-confirmed-date">{callDate(receipt.booking.startsAt,receipt.booking.displayTimeZone||zone)}</p><p>{receipt.booking.duration} minutes · {receipt.booking.displayTimeZone||zone}</p><div className="call-receipt-note"><Mail size={20}/><p>{receipt.emailStatus==='queued'?'Your booking is saved. The confirmation email is queued for delivery.':receipt.emailStatus==='failed'?'Your appointment is saved, but the confirmation email needs attention. You can find this booking in your workspace.':receipt.emailStatus==='existing'?'This appointment was already confirmed. Your saved booking is shown here; no duplicate booking was created.':'Your confirmation email has been accepted by the mail service.'}</p></div><p>Find connection details and manage your appointment in your verified workspace.</p><div className="call-actions"><button type="button" className="op-secondary" onClick={calendar}><CalendarDays size={17}/>Add to calendar</button><Link href="/supplier/track" className="op-primary">Open my workspace</Link></div><small>Booking reference: {receipt.booking.id}</small></section>;
 return <div className="op-booking call-booking" data-feedback-label="Partnership call booking">
  <ol className="call-progress" aria-label="Appointment booking steps">{['Choose a time','Your details','Verify & confirm'].map((label,i)=><li key={label} aria-current={(gate||email?2:slot?1:0)===i?'step':undefined}><span>{i===0&&slot?<Check size={14}/>:i===2?<ShieldCheck size={14}/>:<Calendar size={14}/>}</span>{label}</li>)}</ol>
  <div className="call-booking-grid"><section className="op-card call-availability" aria-labelledby="call-times-title" data-feedback-label="Appointment availability">
   <div className="call-heading"><div><span className="op-kicker">AVAILABLE APPOINTMENTS</span><h2 id="call-times-title">A time that works for you.</h2></div><button type="button" className="call-refresh" aria-label="Refresh available times" disabled={availability==='loading'||busy} onClick={()=>void load()}><RefreshCw size={18}/></button></div>
   <p>Choose an open time. Unavailable periods are blocked by the team; booked times have an existing reservation.</p><div className="call-legend"><span>Available</span><span>Unavailable</span><span>Booked</span></div>
   <label>Display time zone<select value={zone} disabled={busy} onChange={e=>{setZone(e.target.value);setConfirmed(false);}}>{Array.from(new Set([zone,'UTC','America/New_York','America/Los_Angeles','Europe/London','Asia/Karachi','Asia/Dubai','Asia/Riyadh'])).map(z=><option key={z} value={z}>{z.replace(/_/g,' ')}</option>)}</select></label>
   {availability==='loading'?<p className="call-state" role="status">Checking available times…</p>:availability==='error'?<div className="call-state call-state-error" role="alert"><Calendar size={27}/><h3>We couldn’t load appointment times.</h3><p>{loadError}</p><button className="op-secondary" type="button" onClick={()=>void load()}>Retry availability</button><Link href="/support/contact?from=appointment">Ask the team to arrange a call</Link></div>:!slots.length?<div className="call-state"><Calendar size={29}/><h3>No open times right now.</h3><p>Ask the team for a suitable time. We’ll confirm availability with you before anything is booked.</p><Link className="op-primary" href="/support/contact?from=appointment">Request a call time</Link><button type="button" className="op-link" onClick={()=>void load()}>Check again</button></div>:<div className="call-date-groups" aria-label="Choose an available appointment">{dates.map(date=>{const group=slots.filter(s=>dateKey(s)===date);return <fieldset key={date}><legend>{new Intl.DateTimeFormat('en',{dateStyle:'full',timeZone:zone}).format(group[0].startsAt)}</legend><div>{group.map(s=><button type="button" disabled={busy||s.status!=='open'} className={`call-time${s.status!=='open'?' is-unavailable':''}${selected===s.id?' is-selected':''}`} key={s.id} aria-pressed={selected===s.id} aria-label={`${callDate(s.startsAt,zone)}, ${s.duration} minutes, ${s.status==='open'?'Available':s.status==='booked'?'Booked':'Unavailable'}`} data-status={s.status} onClick={()=>{setSelected(s.id);setConfirmed(false);setError('');setNotice('');}}><span>{new Intl.DateTimeFormat('en',{timeStyle:'short',timeZone:zone}).format(s.startsAt)}</span><small><Clock size={13}/>{s.duration} min{s.status!=='open'&&<b>{s.status==='booked'?'Booked':'Unavailable'}</b>}</small>{selected===s.id&&<Check size={16}/>}</button>)}</div></fieldset>;})}</div>}
  </section><section className="call-details" aria-label="Appointment details and verification">
   {gate?<><div className="call-selected-summary">{slot?<><Calendar size={19}/><div><strong>{callDate(slot.startsAt,zone)}</strong><span>{slot.duration} minutes · {zone}</span></div></>:<p>Choose a new available time after verifying your email.</p>}</div><PartnerAccess initialEmail={email} title="Verify your booking email." description="We’ll send a six-digit code to confirm your email. Your chosen time and entered details stay here. Review everything before the appointment is booked." onCancel={()=>setGate(false)} onVerified={value=>{setEmail(value);setGate(false);setConfirmed(false);setError('');setNotice('Email verified. Review the time and confirm your appointment.');void load();}}/></>:<form className="op-card" onSubmit={book} data-feedback-label="Appointment details form"><span className="op-kicker">YOUR APPOINTMENT</span><h2>{email?'Review your appointment.':'A few details. A useful conversation.'}</h2><p>{email?<span className="call-verified"><ShieldCheck size={16}/>Verified email: {email}</span>:'Tell us who you are and what you’d like to discuss. Email verification comes next.'}</p>
    <label>Your name<input name="name" autoComplete="name" required minLength={2} maxLength={120} value={name} disabled={busy} onChange={e=>setName(e.target.value)}/></label><label>What would you like to discuss?<textarea name="topic" required minLength={5} maxLength={1500} rows={4} value={topic} disabled={busy} onChange={e=>setTopic(e.target.value)} placeholder="Your products, business or partnership question"/></label>
    {slot?<div className="call-selected-summary"><Calendar size={20}/><div><strong>{callDate(slot.startsAt,zone)}</strong><span>{slot.duration} minutes · {zone}</span></div></div>:<p className="call-selection-hint">Choose an available time to continue.</p>}
    {email&&<label className="op-checkbox"><input type="checkbox" checked={confirmed} disabled={busy} required onChange={e=>setConfirmed(e.target.checked)}/><span>I confirm this time and agree to be contacted about this call.</span></label>}
    {notice&&<p role="status" className="call-inline-notice">{notice}</p>}{error&&<p role="alert" className="op-error">{error}</p>}
    <button className="op-primary call-book-submit" disabled={!slot||busy||availability!=='ready'}>{busy?'Confirming your appointment…':email?'Confirm appointment':'Continue to email verification'}</button>
    {!email&&<p className="call-security-note"><ShieldCheck size={16}/>Your appointment is booked only after email verification and your final confirmation.</p>}
   </form>}
   <p className="call-help">{openCount===0&&availability==='ready'?'No open appointments remain. ':''}Need another time? <Link href="/support/contact?from=appointment">Ask the team to arrange a call.</Link></p>
  </section></div>
 </div>;
}
