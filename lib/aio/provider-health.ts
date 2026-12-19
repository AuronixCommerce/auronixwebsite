import {getAioProviderConfig} from '@/lib/aio/provider';
export type AioKeyHealth={slot:number;configured:boolean;duplicateOf?:number;authentication:'valid'|'rejected'|'unverified';status:number;modelAvailable:boolean|null;durationMs:number;message:string};
/** Read-only model-list probes. Never return credentials, upstream bodies or quota claims. */
export async function checkAioProviderHealth(signal?:AbortSignal){
 const config=getAioProviderConfig(),values=[config.apiKey,...Array.from({length:5},(_,i)=>(process.env[`GROQ_API_KEY_${i+1}`]||'').trim())];
 const rows:AioKeyHealth[]=values.map((key,index)=>({slot:index+1,configured:!!key,authentication:'unverified',status:0,modelAvailable:null,durationMs:0,message:key?'Not checked':'Not configured'}));
 if(config.provider!=='groq')return {provider:config.provider,model:config.model,inferenceProbed:false,checkedAt:new Date().toISOString(),configured:0,distinct:0,keys:rows};
 const seen=new Map<string,number>();let distinct=0;
 for(let start=0;start<values.length;start+=2){await Promise.all(values.slice(start,start+2).map(async(key,offset)=>{
  const index=start+offset;if(!key)return;if(seen.has(key)){rows[index].duplicateOf=seen.get(key);rows[index].message='Duplicate of another configured slot';return;}seen.set(key,index+1);distinct++;
  const controller=new AbortController(),abort=()=>controller.abort(signal?.reason);if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});const timer=setTimeout(()=>controller.abort(),5000),began=Date.now();
  try{const response=await fetch('https://api.groq.com/openai/v1/models',{method:'GET',headers:{Authorization:`Bearer ${key}`,Accept:'application/json'},cache:'no-store',redirect:'error',signal:controller.signal});rows[index].status=response.status;if(response.status===401||response.status===403){rows[index].authentication='rejected';rows[index].message='Credential rejected. Review this slot configuration.';await response.body?.cancel();return;}if(!response.ok){rows[index].message=response.status===429?'Provider rate limit; respect its reset window.':`Provider returned HTTP ${response.status}.`;await response.body?.cancel();return;}
   if(Number(response.headers.get('content-length')||0)>200000){await response.body?.cancel();rows[index].message='HTTP 200; model list too large to verify.';return;}
   const reader=response.body?.getReader();let size=0,text='';const decoder=new TextDecoder();if(reader)try{while(true){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>200000){await reader.cancel();throw Error();}text+=decoder.decode(part.value,{stream:true});}text+=decoder.decode();}finally{reader.releaseLock();}
   const body=JSON.parse(text);if(!Array.isArray(body.data))throw Error();rows[index].authentication='valid';rows[index].modelAvailable=body.data.some((item:{id?:unknown})=>item?.id===config.model);rows[index].message='Authenticated. Generation quota and live inference are not verified by this check.';
  }catch{rows[index].message=controller.signal.aborted?'Health check timed out or was cancelled.':'Provider could not be verified. No credential details were logged.';}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);rows[index].durationMs=Date.now()-began;}
 }));}
 return {provider:config.provider,model:config.model,inferenceProbed:false,checkedAt:new Date().toISOString(),configured:values.filter(Boolean).length,distinct,keys:rows};
}
