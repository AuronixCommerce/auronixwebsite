if(process.env.VERCEL_ENV!=="preview"||process.env.VERCEL_GIT_COMMIT_REF!=="aio/groq-cloudflare-failover")process.exit(0);
const ts=require("typescript"),fs=require("node:fs"),path=require("node:path");
const root=process.cwd(),modules=new Map();
let ledger,calls,queue;
const db={ref:()=>({transaction:async fn=>{
 const next=fn(ledger);if(next!==undefined)ledger=next;
 return {committed:next!==undefined};
}})};
function load(file){
 if(modules.has(file))return modules.get(file);
 if(file===root+"/lib/firebase-admin")return {adminDb:db};
 if(file===root+"/lib/developers/server")return {DeveloperError:Error};
 const code=ts.transpileModule(fs.readFileSync(file+".ts","utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText;
 const exports={};modules.set(file,exports);
 const local=id=>id.startsWith("@/")?load(path.join(root,id.slice(2))):id.startsWith(".")?load(path.resolve(path.dirname(file),id)):require(id);
 new Function("require","exports",code)(local,exports);
 return exports;
}
const {createAioProvider}=load(root+"/lib/aio/provider");
const {CF_MODEL,reserveDaily,cloudflareReady}=load(root+"/lib/aio/cloudflare");

const orig=global.fetch;
let simulate=false;
global.fetch=async(url,init)=>{
 if(simulate && new URL(url).hostname==="api.groq.com")return Response.json({error:{message:"rate limit"}},{status:429});
 return orig(url,init);
};
(async()=>{
 if(!cloudflareReady())throw Error();
 for(const fail of [false,true]){
  simulate=fail;
  const start=Date.now();
  let first=0,source="",count=0;
  for await(const part of createAioProvider().stream({messages:[{role:"user",content:"Say OK."}],maxTokens:800,reasoningEffort:"low",onAttempt:a=>console.log("AIO probe HTTP",a.status)})){
   if(!first && part.token.trim())first=Date.now();
   source=part.info.provider;
   count+=part.token.length;
  }
  if(!count||!first||(fail&&source!=="cloudflare"))throw Error();
  console.log("AIO probe",fail?"simulated 429":"normal",source,"first token ms",first-start,"total ms",Date.now()-start);
 }
})().catch(e=>{console.error("AIO probe failed",e.code||"configuration or provider error");process.exitCode=1});
