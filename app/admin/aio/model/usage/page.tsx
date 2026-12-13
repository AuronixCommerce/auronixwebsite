'use client';
import { useState,useEffect,useCallback,useRef } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { AdminLayout } from '@/components/admin/admin-layout';
type Row={id:string;createdAt:number;model?:string;requestedModel?:string;provider?:string;success:boolean;errorCode?:string;latencyMs:number;question?:string;hasContent?:boolean;attempts?:{slot:number;model:string;status:number;durationMs:number}[]};
async function api(params: URLSearchParams){
  const user=auth.currentUser;
  if(!user)throw new Error('Sign in to view usage.');
  const send=async(refresh:boolean)=>fetch('/api/admin/aio/model/usage?'+params.toString(),{headers:{Authorization:'Bearer '+await user.getIdToken(refresh),Accept:'application/json'},cache:'no-store',credentials:'same-origin'});
  let res=await send(false);
  if(res.status===401||res.status===403)res=await send(true);
  const data=await res.json().catch(()=>null);
  if(!res.ok)throw new Error((typeof data?.error==='string'?data.error:'Usage endpoint returned an unexpected response.')+' (HTTP '+res.status+')');
  if(!data)throw new Error('Usage endpoint did not return JSON.');
  return data;
}
export default function ModelUsage(){
  const [channel,setChannel]=useState('aio'),[rows,setRows]=useState<Row[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false),[next,setNext]=useState<number|null>(null),[detail,setDetail]=useState<{id:string;response:string}|null>(null);
  const sequence=useRef(0);
  useEffect(()=>{const selected=new URLSearchParams(window.location.search).get('channel');if(selected==='snuzeiiii'||selected==='developer')setChannel(selected);},[]);
  const load=useCallback(async(before?:number)=>{
    const generation=++sequence.current;
    setBusy(true);setError('');try{
      const p=new URLSearchParams({channel});if(before)p.set('before',String(before));
      const data=await api(p);if(generation!==sequence.current)return;setRows(old=>before?[...old,...data.logs]:data.logs);setNext(data.nextBefore);
    }catch(e){if(generation===sequence.current)setError(e instanceof Error?e.message:'Unable to load logs.');}finally{if(generation===sequence.current)setBusy(false);}
  },[channel]);
  useEffect(()=>{setRows([]);setDetail(null);setNext(null);const stop=onAuthStateChanged(auth,u=>{if(u)void load();});return ()=>{sequence.current++;stop();};},[load]);
  async function show(id:string){try{const data=await api(new URLSearchParams({id}));setDetail({id,response:data.content?.response || 'No response content retained.'});}catch(e){setError(e instanceof Error?e.message:'Response expired or unavailable.');}}
  return <AdminLayout><main className="space-y-5 p-4 md:p-8">
    <header className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-sm text-muted-foreground">AIO / Observability</p><h1 className="text-3xl font-semibold">Model usage</h1><p className="text-sm text-muted-foreground">Rolling 48 hours · Admin only · Optional redacted conversation diagnostics</p></div><button className="rounded-lg border px-4 py-2" onClick={()=>void load()} disabled={busy}>Refresh</button></header>
    <div className="flex flex-wrap gap-2">{[['aio','AIO website'],['snuzeiiii','Snuzeiiii'],['developer','Developer API']].map(([value,label])=><button key={value} onClick={()=>setChannel(value)} className={'rounded-lg border px-4 py-2 '+(channel===value?'bg-primary text-primary-foreground':'')}>{label}</button>)}</div>
    {channel==='snuzeiiii'&&<p className="text-sm text-muted-foreground">Requests identified by the Snuzeiiii website path. Standalone browser traffic requires its own integration.</p>}
    {channel==='developer'&&<p className="text-sm text-muted-foreground">Developer requests show operational metadata; conversation content is not retained here.</p>}
    {error&&<p role="alert" className="text-red-500">{error}</p>}
    <div className="grid gap-3 sm:grid-cols-3">{[['Loaded requests',rows.length],['Successful',rows.filter(r=>r.success).length],['Failed',rows.filter(r=>!r.success).length]].map(([label,value])=><div key={label} className="rounded-xl border p-4"><p className="text-sm text-muted-foreground">{label}</p><p className="text-2xl font-semibold">{value}</p></div>)}</div>
    {busy&&<p>Loading usage…</p>}{!busy&&!error&&!rows.length&&<p>{next?'No requests in this batch. Load older to continue.':'No requests in this view.'}</p>}
    {rows.map(r=><article key={r.id} className="rounded-xl border p-4 space-y-3"><div className="flex flex-wrap justify-between gap-2"><strong>{r.question||'Question not retained'}</strong><span className={r.success?'text-green-600':'text-red-500'}>{r.success?'Completed':r.errorCode||'Failed'}</span></div><p className="text-sm text-muted-foreground">{new Date(r.createdAt).toLocaleString()} · {r.requestedModel||'Default'} → {r.model||'No model result'} · {r.provider||'Unknown provider'} · {r.latencyMs} ms</p>
    <div className="flex flex-wrap gap-2">{(r.attempts||[]).map((a,i)=><span key={i} className="rounded-lg border px-2 py-1 text-xs">API {a.slot} · {a.status===200?'Accepted':a.status||'Error'} · {a.model} · {a.durationMs} ms</span>)}</div>
    {r.hasContent&&<button className="rounded-lg border px-3 py-1 text-sm" onClick={()=>detail?.id===r.id?setDetail(null):void show(r.id)}>{detail?.id===r.id?'Hide response':'Show response'}</button>}{detail?.id===r.id&&<pre className="whitespace-pre-wrap break-words rounded-lg bg-muted p-3 text-sm">{detail.response}</pre>}</article>)}
    {next&&<button className="rounded-lg border px-4 py-2" onClick={()=>void load(next)} disabled={busy}>Load older</button>}
  </main></AdminLayout>;
}
