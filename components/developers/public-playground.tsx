"use client";
import { useState } from "react";
import Link from "next/link";
import { auth } from "@/lib/firebase";
import { ArrowUpRight, Play, RotateCcw } from "lucide-react";
type Result = { choices?:Array<{message?:{content?:string}}>;usage?:{prompt_tokens?:number;completion_tokens?:number};billing?:{charged_units?:number};id?:string };
export function PublicAioPlayground(){
 const [model,setModel]=useState("aio-2");
 const [prompt,setPrompt]=useState("Extract a normalized SKU, brand, and category from: BRK SC9120B Smoke and Carbon Monoxide Alarm. Explain any uncertainty.");
 const [maxTokens,setMaxTokens]=useState(512),[busy,setBusy]=useState(false),[output,setOutput]=useState<Result|null>(null),[error,setError]=useState(""),[elapsed,setElapsed]=useState<number|null>(null),[consent,setConsent]=useState(false);
 async function run(e:React.FormEvent){
  e.preventDefault();if(busy||!consent||!prompt.trim())return;
  setBusy(true);setError("");setOutput(null);setElapsed(null);const start=performance.now();
  try{
   const token=await auth.currentUser?.getIdToken();
   if(!token)throw new Error("Sign in with an approved developer account to run a live API test.");
   const response=await fetch("/api/developers/playground",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`,"Idempotency-Key":crypto.randomUUID()},body:JSON.stringify({model,messages:[{role:"user",content:prompt}],max_completion_tokens:maxTokens})});
   const data=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(data.error?.message||"Request failed. Check your developer approval, terms, and credit balance.");
   setOutput(data as Result);setElapsed(Math.round(performance.now()-start));
  }catch(e){setError(e instanceof Error?e.message:"The API request failed.");}finally{setBusy(false);}
 }
 return <section className="dev-section" id="live-playground">
  <div className="dev-section-title"><div><span className="dev-kicker">LIVE API PLAYGROUND</span><h2>Try a real AIO request.</h2><p>Select a model, write a prompt, and run a metered request from an approved developer account.</p></div><Link href="/aio/developers/console?tab=playground" className="dev-secondary">Full console <ArrowUpRight size={15}/></Link></div>
  <div className="mt-6 grid gap-5 rounded-2xl border border-border bg-card p-5 md:grid-cols-2 md:p-7"><form onSubmit={run} className="space-y-5">
   <label className="block text-sm font-medium">AIO model<select className="mt-2 w-full rounded-xl border border-border bg-background p-3 text-foreground" value={model} onChange={e=>setModel(e.target.value)} disabled={busy}><option value="aio-one">aio-one</option><option value="aio-2">aio-2</option><option value="aio-2-fast">aio-2-fast</option></select></label>
   <label className="block text-sm font-medium">Maximum output tokens<select className="mt-2 w-full rounded-xl border border-border bg-background p-3 text-foreground" value={maxTokens} onChange={e=>setMaxTokens(Number(e.target.value))} disabled={busy}><option value={256}>256</option><option value={512}>512</option><option value={1024}>1,024</option><option value={2048}>2,048</option></select></label>
   <label className="block text-sm font-medium">Your prompt<textarea rows={6} maxLength={4000} className="mt-2 w-full resize-y rounded-xl border border-border bg-background p-3 text-sm leading-6 text-foreground" value={prompt} onChange={e=>setPrompt(e.target.value)} required disabled={busy}/></label>
   <label className="flex items-start gap-3 text-xs leading-6 text-foreground-muted"><input type="checkbox" className="mt-1" checked={consent} onChange={e=>setConsent(e.target.checked)} />I understand my prompt is processed by an external inference service and the test can charge prepaid developer credits.</label>
   <div className="flex flex-wrap gap-3"><button type="submit" disabled={busy||!consent||!prompt.trim()} className="dev-primary"><Play size={15}/>{busy?"Running…":"Run live request"}</button><button type="button" className="dev-secondary" onClick={()=>{setOutput(null);setError("");setElapsed(null);}}><RotateCcw size={14}/>Clear</button></div>
   <p className="text-xs leading-6 text-foreground-muted">Live calls require an approved account, accepted API Terms, and credits. <Link href="/aio/developers/console" className="underline underline-offset-4">Open developer console</Link>.</p>
  </form><div className="min-w-0 rounded-2xl border border-border bg-background p-5" aria-live="polite">
   <div className="flex items-center justify-between gap-3"><h3 className="font-semibold">Live response</h3><span className="text-xs text-foreground-muted">API v1</span></div>
   {error&&<p role="alert" className="mt-6 text-sm leading-7 text-red-600">{error}</p>}
   {output?<><pre className="mt-5 max-h-80 overflow-auto whitespace-pre-wrap break-words text-sm leading-7 text-foreground">{output.choices?.[0]?.message?.content||"No response text."}</pre><p className="mt-5 border-t border-border pt-4 text-xs leading-7 text-foreground-muted">Input: {output.usage?.prompt_tokens??"—"} tokens · Output: {output.usage?.completion_tokens??"—"} tokens<br/>Credits charged: {typeof output.billing?.charged_units==="number"?(output.billing.charged_units/1_000_000).toFixed(6):"—"} · Elapsed: {elapsed===null?"—":(elapsed/1000).toFixed(2)+"s"}<br/>Request ID: {output.id||"—"}</p></>:!error?<p className="mt-6 text-sm leading-7 text-foreground-muted">No simulated output. Your actual response and measured usage appear here when an authorized request succeeds.</p>:null}
  </div></div>
 </section>;
}
