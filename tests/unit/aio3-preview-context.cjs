const {test}=require('node:test'),assert=require('node:assert/strict');
const {harness}=require('../helpers/route-harness.cjs');
const context=harness().load('lib/aio/preview-context.ts').previewConversationContext;
const question=content=>({role:'user',content,state:'complete'}),answer=(content,state='complete',truncated=false)=>({role:'assistant',content,state,truncated});
test('continuing a token-limited answer retains the original question and actual partial answer',()=>{
 assert.deepEqual(context([question('Compare the mission goals.'),answer('Completed sections. The next point is', 'complete',true)]),[{role:'user',content:'Compare the mission goals.'},{role:'assistant',content:'Completed sections. The next point is'}]);
});
test('stopped, failed and empty replies are excluded while recent context and long answer tails stay bounded',()=>{
 const turns=[question('Old question'),answer('Failed','error'),question('Stopped question'),answer('Stopped','stopped'),question('Empty question'),answer(''),question('Current question'),answer('x'.repeat(7000)+'THE END','complete',true)];const result=context(turns);assert.equal(result.length,2);assert.equal(result[0].content,'Current question');assert.equal(result[1].content.length,1800);assert.ok(result[1].content.endsWith('THE END'));
 const many=Array.from({length:12},(_,i)=>[question('q'+i),answer('a'+i)]).flat();assert.equal(context(many).length,16);assert.equal(context(many)[0].content,'q4');
});
