import assert from 'node:assert/strict';
import {handleVayroxBridge,VayroxBridgeError} from '../lib/aio/vayrox-bridge.ts';
const secret='a'.repeat(64), body={prompt:'What is 2+2?',context:'test',memory:''};let calls=0,reservations=0;
const deps={secret,enabled:async()=>true,reserve:async()=>{reservations++;return true},generate:async (input)=>{assert.equal(input.prompt,body.prompt);calls++;return '4'}};
const req=(token=secret,content=body)=>new Request('https://www.auronixcommerce.com/api/aio/internal/vayrox',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(content)});
assert.equal((await handleVayroxBridge(req('wrong'),deps)).status,401);assert.equal(calls,0);assert.equal(reservations,0);
assert.equal((await handleVayroxBridge(req(secret,{prompt:'x'.repeat(4001)}),deps)).status,400);assert.equal((await handleVayroxBridge(req(secret,{...body,experience:'bad'}),deps)).status,400);assert.equal(reservations,0);
assert.equal((await handleVayroxBridge(req(),{...deps,enabled:async()=>false})).status,503);
assert.equal((await handleVayroxBridge(req(),{...deps,reserve:async()=>false})).status,429);
const result=await handleVayroxBridge(req(),deps);assert.equal(result.status,200);assert.deepEqual(await result.json(),{text:'4',engine:'Auronix Intelligence'});assert.equal(calls,1);
const capped=await handleVayroxBridge(req(),{...deps,generate:async()=>{throw new VayroxBridgeError(429,'Busy',15)}});assert.equal(capped.status,429);assert.equal(capped.headers.get('retry-after'),'15');
assert.equal((await handleVayroxBridge(req(),{...deps,generate:async()=>{throw Error('private provider details')}})).status,503);
console.log('Auronix bridge tests passed: secret authentication, invalid input, disabled service, rate limit, answer and redacted failures.');

const expanded=await handleVayroxBridge(req(secret,{...body,experience:"video-drafts"}),{...deps,generate:async(input)=>{assert.equal(input.experience,"video-drafts");return "4"}});assert.equal(expanded.status,200);
import {getVayroxScout,focusScoutQuestion} from '../lib/aio/vayrox-search.ts';
assert.equal(focusScoutQuestion('QA Scout test: Search Scout for NASA Artemis overview. Return a two-row Markdown table with official sources.'),'Search Scout for NASA Artemis overview');
assert.equal(focusScoutQuestion('What is the latest news in Pakistan?'),'What is the latest news in Pakistan?');
let prior=reservations;assert.equal((await handleVayroxBridge(req(secret,{...body,webSearch:'yes'}),deps)).status,400);assert.equal(reservations,prior);
const structured={text:'Fact [1]',sources:[{title:'Official',url:'https://example.test/fact'}]};
let actual=await handleVayroxBridge(req(secret,{...body,webSearch:true}),{...deps,generate:async(input)=>{assert.equal(input.webSearch,true);return structured}});assert.deepEqual(await actual.json(),{...structured,engine:'Auronix Intelligence'});
actual=await handleVayroxBridge(req(secret,{...body,webSearch:false}),{...deps,generate:async(input)=>{assert.equal(input.webSearch,false);return '4'}});assert.deepEqual(await actual.json(),{text:'4',engine:'Auronix Intelligence'});
const signal=new AbortController().signal;let scoutCalls=0;
const source=(n,url='https://example.test/'+n)=>({id:'web:'+n,title:'Source '+n,url,excerpt:'Fake public evidence',sourceType:'website'});
const sd={classify:(text)=>!['hello','do not browse'].includes(text),privateTurn:(text)=>text.includes('@example.test'),focus:()=> 'focused public topic',search:async(q)=>{assert.equal(q,'focused public topic');scoutCalls++;return [source(0,'javascript:alert(1)'),source(1),source(1),source(2),source(3),source(4),source(5),source(6),source(7)]},publicUrl:(url)=>typeof url==='string'&&url.startsWith('https://')?url:null,evidence:JSON.stringify};
for(const [prompt,pref] of [['hello',undefined],['do not browse',true],['search my private messages',true],['look up @private_handle',true],['research a@example.test',true],['https://example.test/?auth=opaque',true],['latest news',false]]){let r=await getVayroxScout(prompt,pref,signal,sd);assert.equal(r.sources.length,0);assert.equal(scoutCalls,0)}
const found=await getVayroxScout('latest public news',true,signal,sd);assert.equal(scoutCalls,1);assert.equal(found.sources.length,6);assert.equal(found.sources[0].url,'https://example.test/1');assert.equal(found.webSources[0].id,'web:1');assert.match(found.instruction,/untrusted data/);
const failed=await getVayroxScout('latest news',true,signal,{...sd,search:async()=>{throw Error('test')}});assert.equal(failed.sources.length,0);assert.match(failed.instruction,/did not retrieve/);
console.log('VAYROX Scout source, privacy, quota and failure checks passed.');
