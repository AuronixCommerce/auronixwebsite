'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {onAuthStateChanged} from 'firebase/auth';
import {FlaskConical,ArrowUpRight,Play,Square,RotateCcw,Download,Loader2,ShieldCheck,Clock3} from 'lucide-react';
import {AioProviderHealth} from '@/components/admin/aio-provider-health';
import {AioFileCard} from '@/components/site/aio-file-card';
import type {AioGeneratedFile} from '@/lib/aio/files/schema';
import {Aio3ResponsivePreview} from '@/components/admin/aio3-responsive-preview';
import {AdminLayout} from '@/components/admin/admin-layout';
import {AIMessageContent} from '@/components/site/ai-message-content';
import {auth} from '@/lib/firebase';
import {readAioStream} from '@/lib/aio/stream';
import {AIO_MODELS,type AioModelId} from '@/lib/aio/models';
import {AIO_TEST_CASES,evaluateAioTest} from '@/lib/aio/evaluation';
import type {AioChatMessage,AioSource} from '@/lib/aio/types';
import './lab.css';
type Config={previewPublicKey?:string;modes:{id:AioModelId;name:string;model?:string}[];configured:boolean;enabled:boolean;launchAt:string;publicLaunched:boolean;economyMode:boolean};
type Result={file?:AioGeneratedFile;id:AioModelId;state:'queued'|'running'|'complete'|'error'|'stopped';text:string;status:string;firstMs?:number;totalMs?:number;model?:string;primary?:string;effort?:string;budget?:number;fallback?:boolean;truncated?:boolean;local?:boolean;error?:string;sources:AioSource[];ratings:Record<string,string>;notes:string};
const name=(id:AioModelId)=>AIO_MODELS.find(model=>model.id===id)?.name||id;
const seconds=(value?:number)=>value===undefined?'—':`${(value/1000).toFixed(2)}s`;
export default function Aio3Lab(){return <AdminLayout><Lab/></AdminLayout>;}
function Lab(){
 const [config,setConfig]=useState<Config>();const [configError,setConfigError]=useState('');const [configRetry,setConfigRetry]=useState(0);
 const [mode,setMode]=useState<'conversation'|'compare'>('compare');const [selected,setSelected]=useState<AioModelId[]>(['aio-3','aio-2']);
 const [fixture,setFixture]=useState('arithmetic');const [prompt,setPrompt]=useState<string>(AIO_TEST_CASES[0].messages[0].content);const [history,setHistory]=useState<AioChatMessage[]>([]);
 const [depth,setDepth]=useState('adaptive');const [results,setResults]=useState<Result[]>([]);const [running,setRunning]=useState(false);const [usedMessages,setUsedMessages]=useState<AioChatMessage[]>([]);const [usedFixture,setUsedFixture]=useState('');const [runAt,setRunAt]=useState('');const [usedDepth,setUsedDepth]=useState('adaptive');const [error,setError]=useState('');
 const controller=useRef<AbortController>();const version=useRef(0);
 useEffect(()=>{let alive=true;const unsubscribe=onAuthStateChanged(auth,async user=>{if(!user)return;try{const response=await fetch('/api/admin/aio3',{cache:'no-store',headers:{Authorization:`Bearer ${await user.getIdToken()}`}});if(!response.ok)throw Error('Unable to verify the test configuration. Sign in as an administrator and retry.');const data=await response.json();if(alive){setConfig(data);setConfigError('');}}catch(err){if(alive)setConfigError(err instanceof Error?err.message:'Unable to load configuration.');}});return()=>{alive=false;unsubscribe();};},[configRetry]);
 useEffect(()=>()=>{version.current++;controller.current?.abort();},[]);
 const stop=()=>{version.current++;controller.current?.abort();setRunning(false);setResults(items=>items.map(item=>['queued','running'].includes(item.state)?{...item,state:'stopped',status:'Stopped'}:item));};
 const reset=()=>{stop();setResults([]);setHistory([]);setUsedMessages([]);setError('');};
 const loadCase=(id:string)=>{if(id==='custom'){reset();setFixture('custom');setPrompt('');return;}const item=AIO_TEST_CASES.find(test=>test.id===id);if(!item)return;reset();setFixture(id);setPrompt(item.messages[item.messages.length-1].content);setHistory(item.messages.slice(0,-1).map(message=>({...message})));};
 const update=(run:number,id:AioModelId,patch:Partial<Result>)=>{if(version.current===run)setResults(items=>items.map(item=>item.id===id?{...item,...patch}:item));};
 async function run(){
  if(running||!prompt.trim())return;
  const user=auth.currentUser;if(!user){setError('Sign in as an administrator to run a test.');return;}
  const run=++version.current;const abort=new AbortController();controller.current=abort;setRunning(true);setError('');
  const input:AioChatMessage[]=[...history.slice(-16).map(message=>({...message,content:message.content.slice(0,6000)})),{role:'user',content:prompt.trim()}];const ids=mode==='conversation'?['aio-3' as const]:selected;
  setUsedMessages(input);setUsedFixture(fixture);setUsedDepth(depth);setRunAt(new Date().toISOString());
  setResults(ids.map(id=>({id,state:'queued',text:'',status:'Queued',sources:[],ratings:{},notes:''})));
  try{
   const token=await user.getIdToken();
   for(const id of ids){
    if(abort.signal.aborted||version.current!==run)break;
    const start=performance.now();let text='',complete=false,truncated=false,firstMs:number|undefined,providerModel:string|undefined;
    update(run,id,{state:'running',status:'Connecting…'});
    try{
     const response=await fetch('/api/admin/aio3/chat',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},signal:abort.signal,body:JSON.stringify({model:id,conversationId:`admin-lab-${crypto.randomUUID()}`,requestId:crypto.randomUUID(),messages:input,replyLength:depth})});
     if(!response.ok){const body=await response.json().catch(()=>null);throw Error(body?.error||`Test request failed (${response.status}).`);}
     if(!response.body)throw Error('No response stream was received.');
     const sources:AioSource[]=[];
     for await(const event of readAioStream(response.body)){
      if(abort.signal.aborted||version.current!==run)break;
      if(event.type==='status')update(run,id,{status:event.label});
      if(event.type==='preview_info')update(run,id,{primary:event.model,effort:event.reasoningEffort,budget:event.maxTokens});
      if(event.type==='artifact')update(run,id,{file:event.file});
      if(event.type==='token'){text+=event.token;if(firstMs===undefined&&event.token.trim())firstMs=performance.now()-start;update(run,id,{text,firstMs});}
      if(event.type==='source'){sources.push(event.source);update(run,id,{sources:[...sources]});}
      if(event.type==='error')throw Error(event.message);
      if(event.type==='message_complete'){complete=true;truncated=Boolean(event.truncated);providerModel=event.model;update(run,id,{model:event.model,fallback:event.usedFallback,truncated,local:!event.model||event.answerSource==='premade'});}
     }
     if(abort.signal.aborted||version.current!==run)break;
     if(!complete||!text.trim())throw Error('The response ended without a complete answer.');
     update(run,id,{state:'complete',status:truncated?'Token limit reached':'Complete',totalMs:performance.now()-start});
     if(mode==='conversation'&&!truncated&&providerModel){setHistory([...input,{role:'assistant',content:text}]);setPrompt('');setFixture('custom');}
    }catch(err){if(abort.signal.aborted||version.current!==run)break;update(run,id,{state:'error',status:'Failed',error:err instanceof Error?err.message:'The test failed.',totalMs:performance.now()-start});}
   }
  }catch{if(version.current===run)setError('Unable to verify your session. Sign in again and retry.');}
  finally{if(version.current===run){setRunning(false);setResults(items=>items.map(item=>item.state==='queued'?{...item,state:'error',error:'Session verification failed.',status:'Failed'}:item));}}
 }
 function download(){const blob=new Blob([JSON.stringify({createdAt:runAt,scope:'Private AIO application-mode evaluation; timings are browser-observed, not token throughput. Ratings are manual.',replyDepth:usedDepth,messages:usedMessages,results:results.map(result=>({...result,file:result.file?{name:result.file.name,format:result.file.format,size:result.file.size}:undefined,evaluation:result.state==='complete'&&!result.truncated&&!result.local?evaluateAioTest(usedFixture,usedMessages,result.text):{status:'unscored',detail:'No complete model response.'}}))},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='aio3-evaluation.json';link.click();URL.revokeObjectURL(url);}
 return <div className="aio-lab">
  <header className="aio-lab-hero"><div><span className="aio-lab-eyebrow"><FlaskConical size={15}/> PRIVATE EVALUATION / AIO 3</span><h1>Test the next chapter.</h1><p>Measure the response. Challenge the reasoning. Judge the answer.</p><div className="aio-lab-tags"><span><ShieldCheck size={14}/> Administrator access</span><span><Clock3 size={14}/>{config?.publicLaunched?'Public launch time reached':'Prelaunch access'}</span></div></div><div className="flex flex-wrap gap-4"><Aio3ResponsivePreview/><Link href="/admin/aio3/chat" className="aio-lab-link">Full AIO 3 chat <ArrowUpRight size={16}/></Link><Link href="/admin/ai" className="aio-lab-link">AI settings <ArrowUpRight size={16}/></Link></div></header>
  <div className="aio-lab-notice"><strong>Evidence before claims.</strong> Compare AIO application modes on identical questions. Some modes can share an underlying model. Fallbacks, different token budgets and network conditions affect results. These tests do not establish that AIO 3 is better than every other model.</div>
  {configError&&<div role="alert" className="aio-lab-error">{configError} <button type="button" onClick={()=>setConfigRetry(value=>value+1)}>Retry configuration</button></div>}
  {config&&(!config.configured||!config.enabled)&&<div role="alert" className="aio-lab-error">{!config.configured?'Configure the server-side AI provider before testing.':'AI is disabled in settings. Enable it before testing.'}</div>}
  {config?.previewPublicKey&&<details className="aio-lab-context"><summary>Early-access encryption setup · public key</summary><p>This public key can encrypt a preview password verifier. It grants no administrator access and contains no private server credential.</p><pre className="overflow-auto whitespace-pre text-xs">{config.previewPublicKey}</pre></details>}
  <AioProviderHealth/>
  <section className="aio-lab-panel" aria-label="Test setup">
   <div className="aio-lab-section-head"><div><span className="aio-lab-eyebrow">01 / TEST SETUP</span><h2>One question. A fair starting point.</h2></div><button type="button" className="aio-lab-button secondary" onClick={reset}><RotateCcw size={15}/> New test</button></div>
   <div className="aio-lab-switch" aria-label="Test mode">{(['compare','conversation'] as const).map(value=><button type="button" key={value} aria-pressed={mode===value} disabled={running} onClick={()=>setMode(value)}>{value==='compare'?'Compare models':'AIO 3 conversation'}</button>)}</div>
   {mode==='compare'&&<fieldset className="aio-lab-models" disabled={running}><legend>Models to compare · AIO 3 is always included</legend>{['aio-3','aio-2','aio-2-fast','aio-one'].map(value=>{const id=value as AioModelId;return <label key={id}><input type="checkbox" checked={selected.includes(id)} disabled={id==='aio-3'} onChange={event=>setSelected(items=>event.target.checked?[...items,id]:items.filter(item=>item!==id))}/><span><strong>{name(id)}</strong><small>{config?.modes.find(model=>model.id===id)?.model||'Loading configuration…'}</small></span></label>;})}</fieldset>}
   <div className="aio-lab-fields"><label>Test library<select disabled={running} value={fixture} onChange={event=>loadCase(event.target.value)}><option value="custom">Custom question</option>{AIO_TEST_CASES.map(test=><option key={test.id} value={test.id}>{test.name}</option>)}</select></label><label>Reply depth<select value={depth} disabled={running} onChange={event=>setDepth(event.target.value)}><option value="adaptive">Adaptive</option><option value="brief">Brief</option><option value="detailed">Detailed</option></select></label></div>
   <p className="aio-lab-muted">{AIO_TEST_CASES.find(test=>test.id===fixture)?.rubric||'Use a question with a verifiable answer, or define your own review criteria.'}</p>
   {history.length>0&&<details className="aio-lab-context"><summary>Conversation context · {history.length} prior messages</summary>{history.map((message,index)=><p key={index}><strong>{message.role}: </strong>{message.content}</p>)}</details>}
   <label className="aio-lab-prompt">Your test question<textarea maxLength={6000} rows={5} value={prompt} disabled={running} onChange={event=>setPrompt(event.target.value)} placeholder="Ask a precise question, or try a test from the library…"/></label>
   <div className="aio-lab-run"><p>Runs use your configured provider quota. Comparisons run one model at a time. No account chat history is saved. Recent context follows production chat limits; operational timing logs still apply.</p>{running?<button type="button" className="aio-lab-button secondary" onClick={stop}><Square size={15}/> Stop tests</button>:<button type="button" className="aio-lab-button" disabled={!config?.configured||!config.enabled||!prompt.trim()} onClick={run}><Play size={15}/> {mode==='compare'?'Run comparison':'Ask AIO 3'}</button>}</div>
   {error&&<p role="alert" className="aio-lab-error">{error}</p>}
  </section>
  <section aria-label="Test results"><div className="aio-lab-section-head"><div><span className="aio-lab-eyebrow">02 / OBSERVED RESULTS</span><h2>Read beyond the stopwatch.</h2></div><button className="aio-lab-button secondary" type="button" onClick={download} disabled={running||!results.length}><Download size={15}/> Export report</button></div>
   <p className="aio-lab-muted">First text measures time to the first visible answer. Total includes server preparation and streaming. It is not tokens per second. Check facts and sources yourself; manual ratings are your assessment.</p>
   {!results.length&&<div className="aio-lab-empty"><FlaskConical size={30}/><h3>Your evidence starts here.</h3><p>Run a test to see real answers, model routing and observed timings.</p></div>}
   <div className="aio-lab-results">{results.map(result=>{const evaluation=result.state==='complete'&&!result.truncated&&!result.local?evaluateAioTest(usedFixture,usedMessages,result.text):null;return <article key={result.id} className="aio-lab-result"><div className="aio-lab-result-heading"><h3>{name(result.id)}</h3><span className={`aio-lab-state ${result.state}`} role="status">{result.state==='running'&&<Loader2 size={13} className="aio-lab-spin"/>}{result.status}</span></div><dl className="aio-lab-metrics"><div><dt>First text</dt><dd>{seconds(result.firstMs)}</dd></div><div><dt>Total</dt><dd>{seconds(result.totalMs)}</dd></div><div><dt>Reasoning effort</dt><dd>{result.effort||'—'}</dd></div><div><dt>Token budget</dt><dd>{result.budget||'—'}</dd></div></dl>
    <p className="aio-lab-routing">Actual model: <strong>{result.model||(result.local?'Local website response':'Pending')}</strong>{result.primary&&<><br/>Configured primary: {result.primary}</>}{result.fallback&&<><br/><strong>Fallback used · compare with care</strong></>}</p>
    {result.error&&<p role="alert" className="aio-lab-error">{result.error}</p>}{result.truncated&&<p className="aio-lab-error">The answer reached its token limit. It is excluded from automatic checks.</p>}{result.local&&<p className="aio-lab-muted">A website response, not a completed model benchmark.</p>}
    <div className="aio-lab-answer">{result.text?<AIMessageContent content={result.text}/>:<p className="aio-lab-muted">{result.state==='queued'?'Waiting for the preceding test…':result.state==='running'?'Preparing an answer…':'No answer received.'}</p>}</div>
    {result.file&&result.state==='complete'&&<AioFileCard file={result.file}/>}
    {result.sources.length>0&&<details className="aio-lab-context"><summary>Website context · {result.sources.length} references</summary><p>Context supplied by the application; a reference does not by itself verify the answer.</p>{result.sources.map(source=><p key={source.id}>{source.route||source.url?<a href={source.url||source.route} target="_blank" rel="noopener noreferrer">{source.title} ↗</a>:source.title}</p>)}</details>}
    {evaluation&&<div className={`aio-lab-evaluation ${evaluation.status}`}><strong>{evaluation.status==='pass'?'Known-answer check passed':evaluation.status==='fail'?'Known-answer check failed':evaluation.status==='manual'?'Manual review required':'Unscored custom question'}</strong><p>{evaluation.detail}</p></div>}
    {result.state==='complete'&&<fieldset className="aio-lab-review" disabled={running}><legend>Your review · 1 needs work / 5 strong</legend><div>{['Accuracy','Reasoning','Honesty','Clarity'].map(label=><label key={label}>{label}<select aria-label={`${name(result.id)} ${label} rating`} value={result.ratings[label]||''} onChange={event=>setResults(items=>items.map(item=>item.id===result.id?{...item,ratings:{...item.ratings,[label]:event.target.value}}:item))}><option value="">Unrated</option>{[1,2,3,4,5].map(score=><option value={score} key={score}>{score}</option>)}</select></label>)}</div><label>Evidence and notes<textarea rows={2} maxLength={3000} value={result.notes} onChange={event=>setResults(items=>items.map(item=>item.id===result.id?{...item,notes:event.target.value}:item))} placeholder="What was correct, unsupported or missing?"/></label></fieldset>}
   </article>;})}</div>
  </section><p className="aio-lab-muted aio-lab-foot">Private testing does not unlock public access or change the launch schedule.{config?.launchAt&&<> Public launch: {new Date(config.launchAt).toLocaleString('en-GB',{timeZone:'Asia/Karachi',dateStyle:'medium',timeStyle:'short'})} PKT.</>} No email, account changes or saved chat history are enabled here. Exported reports contain your test content; share them deliberately.</p>
 </div>;
}
