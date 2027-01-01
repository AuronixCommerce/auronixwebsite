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
