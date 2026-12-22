const {test}=require('node:test'),assert=require('node:assert/strict');
const {harness}=require('../helpers/route-harness.cjs');
const web=harness().load('lib/aio/web-search.ts');
const source={id:'web:1',title:'NASA official news',url:'https://www.nasa.gov/news/',sourceType:'website',excerpt:'A supplied NASA search snippet.'};
function setup({failure=false}={}){
 const h=harness({settings:{ai:{}}});let searches=0,providerRequest;
 h.mocks['@/lib/aio/launch']={aioThreeLaunched:()=>true};h.mocks['./launch']={aioThreeLaunched:()=>true};
 h.mocks['@/lib/server-protection']={protectPublicRequest:async()=>{},publicRequestErrorResponse:()=>null};
 h.mocks['@/lib/server-maintenance-context']={getMaintenanceContext:async()=>null};
 h.mocks['@/lib/aio/observability']={writeAioLog:async()=>{}};
 h.mocks['@/lib/aio/web-query']={...h.load('lib/aio/web-query.ts'),planWebQuery:async()=> 'NASA latest news'};
 h.mocks['@/lib/aio/web-search']={...web,searchSnuzeiiii:async()=>{searches++;if(failure)throw Error('Search unavailable');return [source];}};
 h.mocks['@/lib/aio/provider']={isAioConfigured:()=>true,AioProviderError:class extends Error{},createAioProvider:()=>({async *stream(request){providerRequest=request;yield {token:'NASA news [1].',info:{provider:'test',model:'test',usedFallback:false}};}})};
 return {h,searches:()=>searches,request:()=>providerRequest};
}
async function send(fixture,question,preferences={}){
 const response=await fixture.h.load('app/api/aio/chat/route.ts').POST(new Request('https://auronix.test/api/aio/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pathname:'/aio/chat',conversationId:'public-web-fixture',messages:[{role:'user',content:question}],preferences:{model:'aio-3',saveHistory:false,...preferences}})}));
 assert.equal(response.status,200);return (await response.text()).split('\n').filter(x=>x.startsWith('data: ')).map(x=>JSON.parse(x.slice(6)));
}
test('public AIO 3 actually calls Snuzeiiii and emits sources, progress and linked final citations',async()=>{
 const f=setup(),events=await send(f,'Research the latest NASA achievements.');assert.equal(f.searches(),1);
 assert.deepEqual(events.filter(x=>x.type==='web_search').map(x=>x.phase),['searching','complete']);
 assert(events.some(x=>x.type==='source'&&x.source.url===source.url));
 assert.match(events.find(x=>x.type==='message_complete').finalText,/\[1\]\(https:\/\/www.nasa.gov\/news\/\)/);
 assert.match(f.request().messages.at(-1).content,/Retrieved web search snippets/);
 assert.equal(events.some(x=>x.type==='preview_info'),false);
});
test('web search opt-out, private text and older modes do not reach the search service',async()=>{
 for(const [q,p] of [['Research NASA',{webSearch:false}],['Explain NASA; do not search the web',{}],['Search my account user@example.com',{}],['Research NASA',{model:'aio-2'}]]){const f=setup();await send(f,q,p);assert.equal(f.searches(),0);}
});
test('failed public searches remain visible and instruct the model not to invent current facts',async()=>{
 const f=setup({failure:true}),events=await send(f,'Search the latest NASA news');assert.equal(f.searches(),1);assert(events.some(x=>x.type==='web_search'&&x.phase==='failed'));assert.match(f.request().messages[0].content,/WEB SEARCH FAILED/);
});
test('search routing skips supplied file data, internal Auronix questions, writing and greetings',()=>{
 for(const [q,options] of [['Create a budget PDF',{file:true}],['How can I become an Auronix supplier?',{auronixTopic:true}],['Write a poem about NASA',{}],['Hello',{}],['Search API key: gsk_exampleSecret000000000',{}]])assert.equal(web.publicAioSearchRequired(q,{mode:'aio-3',...options}),false);
 assert.equal(web.publicAioSearchRequired('Explain NASA',{mode:'aio-3'}),true);
 assert.equal(web.publicAioSearchRequired('Research NASA and create a PDF',{mode:'aio-3',file:true}),true);
});
test('the Snuzeiiii transport refuses private search queries before any network request',async()=>{let calls=0;await assert.rejects(web.searchSnuzeiiii('user@example.com',new AbortController().signal,async()=>{calls++;}));assert.equal(calls,0);});
