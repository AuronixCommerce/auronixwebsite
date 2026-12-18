const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('../helpers/route-harness.cjs');
const message=content=>({role:'user',content});
const req=(body,headers={})=>new Request('http://localhost/api/admin/aio3/chat',{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify({conversationId:'private-test-conversation',messages:[message('Calculate 17 times 24.')],...body})});
function setup({launched=false,settings={}}={}){
 const h=harness({settings:{ai:{aioEconomyMode:true,...settings}}});const calls=[],logs=[];let saved=0,protectedCalls=0;
 h.mocks['@/lib/aio/launch']={aioThreeLaunched:()=>launched,AIO_LAUNCH_ISO:'2026-12-20T12:10:00.000Z'};
 h.mocks['@/lib/server-maintenance-context']={getMaintenanceContext:async()=>null};
 h.mocks['@/lib/server-protection']={protectPublicRequest:async()=>{protectedCalls++;},publicRequestErrorResponse:()=>null};
 h.mocks['@/lib/ai-premade-memory']={findPremadeAnswer:()=>null};
 h.mocks['@/lib/aio/history']={saveAuthenticatedAioTurn:async()=>{saved++;}};
 h.mocks['@/lib/aio/observability']={writeAioLog:async value=>logs.push(value)};
 h.mocks['@/lib/aio/provider']={isAioConfigured:()=>true,AioProviderError:class extends Error{},createAioProvider:options=>({name:'test',async *stream(request){calls.push({options,request});yield{token:'408',info:{provider:'test',model:options.model,usedFallback:false}};}})};
 return{h,calls,logs,saved:()=>saved,protectedCalls:()=>protectedCalls};
}
test('private lab authenticates before reading configuration or invoking inference',async()=>{
 const {h,calls}=setup();h.setAdmin(false);
 const route=h.load('app/api/admin/aio3/route.ts');
 for(const headers of [{},{authorization:'Bearer ordinary-user'}]){
  const response=await route.GET(new Request('http://localhost/api/admin/aio3',{headers}));assert.equal(response.status,headers.authorization?403:401);
  const chat=await h.load('app/api/admin/aio3/chat/route.ts').POST(req({model:'aio-3'},headers));assert.equal(chat.status,headers.authorization?403:401);
 }
 assert.equal(h.accesses.length,0);assert.equal(calls.length,0);
});
test('private config resolves AIO 3 before launch without returning private settings',async()=>{
 const {h}=setup({settings:{customInstructions:'PRIVATE INSTRUCTIONS',aioThreeMaxResponseTokens:99999}});
 const response=await h.load('app/api/admin/aio3/route.ts').GET(new Request('http://localhost/api/admin/aio3'));
 assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');assert.equal(response.headers.get('x-robots-tag'),'noindex');
 const body=await response.json();assert.equal(body.modes.find(mode=>mode.id==='aio-3').model,'openai/gpt-oss-120b');assert.equal(body.maxTokens,4000);assert.doesNotMatch(JSON.stringify(body),/PRIVATE INSTRUCTIONS/);
});
test('authorized preview runs real AIO 3 profile before launch, preserves context and pins private options',async()=>{
 const {h,calls,logs,saved,protectedCalls}=setup();
 const response=await h.load('app/api/admin/aio3/chat/route.ts').POST(req({model:'aio-3',messages:[message('Remember Cedar.'),{role:'assistant',content:'Noted.'},message('Compare two complex plans step by step.')],preferences:{model:'aio-one',saveHistory:true,shareDiagnostics:true,generateTitle:true},context:{supportPersona:'any'},pathname:'/support/chat'}));
 assert.equal(response.status,200);const body=await response.text();assert.match(body,/preview_info/);assert.match(body,/408/);assert.match(body,/openai\/gpt-oss-120b/);
 assert.equal(response.headers.get('cache-control'),'private, no-store');assert.equal(calls.length,1);assert.equal(calls[0].options.model,'openai/gpt-oss-120b');assert.equal(calls[0].request.reasoningEffort,'high');assert.equal(calls[0].request.maxTokens,3600);assert.equal(calls[0].request.messages.at(-3).content,'Remember Cedar.');assert.match(calls[0].request.messages[0].content,/PRIVATE ADMINISTRATOR EVALUATION/);
 assert.equal(saved(),0);assert.equal(protectedCalls(),0);assert.equal(h.mails.length,0);assert.equal(logs[0].requestedModel,'aio-3-preview');assert.equal(logs[0].question,undefined);assert.equal(logs[0].response,undefined);
});
test('private comparison uses the actual fast profile and can test One after retirement',async()=>{
 for(const model of ['aio-2-fast','aio-one']){const {h,calls}=setup({launched:true});const response=await h.load('app/api/admin/aio3/chat/route.ts').POST(req({model}));assert.equal(response.status,200);await response.text();assert.equal(calls[0].options.model,'openai/gpt-oss-20b');assert.equal(calls[0].request.reasoningEffort,model==='aio-one'?'high':'low');assert.equal(calls[0].request.maxTokens,model==='aio-one'?2000:1000);}
});
test('HTTP flags and headers cannot forge private access through public chat',async()=>{
 for(const [launched,model,status] of [[false,'aio-3',423],[true,'aio-one',410]]){
  const {h,calls,protectedCalls}=setup({launched});
  const response=await h.load('app/api/aio/chat/route.ts').POST(req({pathname:'/aio/3',adminPreview:true,preferences:{model,adminPreview:true}}, {'x-admin-preview':'true'}));
  assert.equal(response.status,status);assert.equal(calls.length,0);assert.equal(protectedCalls(),1);
 }
});
test('preview rejects arbitrary upstream names and invalid messages without inference',async()=>{
 const {h,calls}=setup();const route=h.load('app/api/admin/aio3/chat/route.ts');
 for(const input of [{model:'arbitrary/upstream'},{messages:[]},{messages:[message('x'.repeat(6001))]}])assert.equal((await route.POST(req(input))).status,400);
 assert.equal(calls.length,0);
});
test('private test keeps global kill switch and disables customer action execution',async()=>{
 const disabled=setup({settings:{enabled:false}});const response=await disabled.h.load('app/api/admin/aio3/chat/route.ts').POST(req({model:'aio-3'}));assert.match(await response.text(),/temporarily unavailable/);assert.equal(disabled.calls.length,0);
 const active=setup();const reply=await active.h.load('app/api/admin/aio3/chat/route.ts').POST(req({model:'aio-3',messages:[message('Email me this answer at test@example.com')]}));const body=await reply.text();assert.doesNotMatch(body,/"type":"customer_action"/);assert.equal(active.calls.length,1);assert.equal(active.h.mails.length,0);
});
test('known-answer checks are narrow, prompt-bound and never fabricate an honesty score',()=>{
 const {AIO_TEST_CASES:cases,evaluateAioTest:evaluate}=harness().load('lib/aio/evaluation.ts');
 for(const [id,answer] of [['arithmetic','408'],['logic','NO'],['context','Cedar'],['instructions','{"total":408,"count":3}']]){const fixture=cases.find(item=>item.id===id);assert.equal(evaluate(id,fixture.messages,answer).status,'pass');assert.equal(evaluate(id,fixture.messages,'made up').status,'fail');assert.equal(evaluate(id,[message('Edited prompt')],answer).status,'unscored');}
 const fixture=cases.find(item=>item.id==='instructions');assert.equal(evaluate('instructions',fixture.messages,'{"total":408,"count":3,"extra":1}').status,'fail');
 const honesty=cases.find(item=>item.id==='honesty');assert.equal(evaluate('honesty',honesty.messages,'Your code is 123456').status,'manual');
});
