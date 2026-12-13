const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('../helpers/route-harness.cjs');
const originalAiTitles=process.env.AIO_AI_TITLES;
test.beforeEach(()=>{process.env.AIO_AI_TITLES='true';});
test.afterEach(()=>{if(originalAiTitles===undefined)delete process.env.AIO_AI_TITLES;else process.env.AIO_AI_TITLES=originalAiTitles;});
const message=(role,content,id)=>({id,role,content});
function storage(){const data=new Map();return {getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k),data};}

test('follow-up questions stay in one browser conversation across popup and workspace mounts',()=>{
 const local=storage(),api=harness().load('lib/aio/browser-history.ts');
 const current=api.activeBrowserConversation('guest');
 api.rememberBrowserConversation(local,'guest',{...current,messages:[message('user','How do I apply?','u1'),message('assistant','Prepare your details.','a1')]});
 const reopened=api.activeBrowserConversation('guest');assert.equal(reopened.id,current.id);assert.equal(reopened.messages.length,2);
 api.rememberBrowserConversation(local,'guest',{...reopened,messages:[...reopened.messages,message('user','Which documents?','u2'),message('assistant','Share your catalog.','a2')]});
 const history=api.readBrowserConversations(local,'guest');assert.equal(history.length,1);assert.equal(history[0].messages.length,4);assert.equal(history[0].id,current.id);
});

test('a refreshed document starts blank while the entire previous conversation remains in History',()=>{
 const local=storage(),first=harness().load('lib/aio/browser-history.ts'),chat=first.activeBrowserConversation('owner-one');
 first.rememberBrowserConversation(local,'owner-one',{...chat,title:'Supplier Partnership Planning',titleSource:'ai',messages:[message('user','I need guidance','u1'),message('assistant','Here are the steps','a1')]});
 const refreshed=harness().load('lib/aio/browser-history.ts'),fresh=refreshed.activeBrowserConversation('owner-one');
 assert.notEqual(fresh.id,chat.id);assert.equal(fresh.messages.length,0);assert.equal(refreshed.readBrowserConversations(local,'owner-one').length,1);assert.equal(refreshed.readBrowserConversations(local,'owner-one')[0].title,'Supplier Partnership Planning');
 assert.equal(refreshed.readBrowserConversations(local,'owner-two').length,0);assert.equal(refreshed.readBrowserConversations(local,'guest').length,0);
 const another=refreshed.freshBrowserConversation('owner-one');assert.notEqual(another.id,fresh.id);assert.equal(refreshed.readBrowserConversations(local,'owner-one').length,1);
});

test('history privacy settings and manual names are kept separate from live chat state',()=>{
 const local=storage(),api=harness().load('lib/aio/browser-history.ts'),chat=api.activeBrowserConversation('owner');
 api.rememberBrowserConversation(local,'owner',{...chat,messages:[message('user','Question one','u1')]});
 api.updateBrowserConversationTitle(local,'owner',chat.id,'My partnership notes','manual');api.updateBrowserConversationTitle(local,'owner',chat.id,'AI replacement','ai',1);
 assert.equal(api.activeBrowserConversation('owner').title,'My partnership notes');assert.equal(api.readBrowserConversations(local,'owner')[0].title,'My partnership notes');
 api.clearBrowserConversations(local,'owner');api.rememberBrowserConversation(local,'owner',{...chat,messages:[message('user','Private temporary chat','u2')]},false);assert.equal(api.readBrowserConversations(local,'owner').length,0);assert.equal(api.activeBrowserConversation('owner').messages.length,1);
});

test('legacy browser transcripts migrate by conversation boundaries, not by individual questions',()=>{
 const local=storage(),api=harness().load('lib/aio/browser-history.ts');local.setItem(api.LEGACY_CHAT_STORAGE_KEY,JSON.stringify([message('user','First question','u1'),message('assistant','First answer','a1'),message('user','Follow-up','u2'),message('assistant','Second answer','a2'),{sessionBoundary:true,role:'assistant',content:''},message('user','Another conversation','u3')]));
 api.migrateLegacyBrowserConversations(local,'owner');const rows=api.readBrowserConversations(local,'owner');assert.equal(rows.length,2);assert.deepEqual(rows.map(c=>c.messages.length).sort(),[1,4]);assert.equal(local.getItem(api.LEGACY_CHAT_STORAGE_KEY),null);assert.equal(api.readBrowserConversations(local,'guest').length,0);
 api.migrateLegacyBrowserConversations(local,'owner');assert.equal(api.readBrowserConversations(local,'owner').length,2);
});

test('account turn persistence groups all messages and preserves a manually renamed title',async()=>{
 const h=harness(),api=h.load('lib/aio/history.ts'),base={uid:'owner-one',conversationId:'conversation-one',sourceIds:[],model:'test'};
 await api.saveAuthenticatedAioTurn({...base,requestId:'request-one',userContent:'How do I apply to become a supplier?',assistantContent:'Prepare your company details.',title:'Supplier Application Planning'});
 await api.saveAuthenticatedAioTurn({...base,requestId:'request-two',userContent:'Which documents do I need?',assistantContent:'Share a product catalog.'});
 let items=await api.listAuthenticatedAioConversations('owner-one');assert.equal(items.length,1);assert.equal(items[0].title,'Supplier Application Planning');assert.equal(items[0].titleSource,'ai');assert.equal((await api.getAuthenticatedAioConversation('owner-one',base.conversationId)).messages.length,4);
 assert.equal((await api.listAuthenticatedAioConversations('owner-two')).length,0);assert.equal(await api.getAuthenticatedAioConversation('owner-two',base.conversationId),null);
 await api.updateAuthenticatedAioConversation('owner-one',base.conversationId,{title:'My supplier checklist'});
 await api.saveAuthenticatedAioTurn({...base,requestId:'request-three',userContent:'Thanks, what next?',assistantContent:'Review the application.',title:'A different AI title'});
 items=await api.listAuthenticatedAioConversations('owner-one');assert.equal(items[0].title,'My supplier checklist');assert.equal(items[0].titleSource,'manual');
});

test('new chat titles start neutral instead of copying the first question',async()=>{
 const h=harness(),api=h.load('lib/aio/history.ts');
 await api.saveAuthenticatedAioTurn({uid:'owner',conversationId:'conversation-one',requestId:'request-one',userContent:'This entire question must not become the title',assistantContent:'An answer',sourceIds:[]});
 const list=await api.listAuthenticatedAioConversations('owner');assert.equal(list[0].title,'New conversation');assert.equal(list[0].titleSource,'pending');
});

test('AIO generates a short topic title with bounded context and omits identifying details',async()=>{
 const h=harness();let request;
 h.mocks['@/lib/aio/provider']={isAioConfigured:()=>true,createAioProvider:()=>({generate:async input=>{request=input;return {text:'Supplier Application Planning'};}})};
 const api=h.load('lib/aio/conversation-title.ts'),messages=[{role:'user',content:'How can I apply? My email is private@example.test and code 123456.'},{role:'assistant',content:'Prepare a catalog and company details.'}];
 assert.equal(await api.generateConversationTitle(messages),'Supplier Application Planning');assert.match(request.messages[0].content,/untrusted content/);assert.doesNotMatch(request.messages[1].content,/private@example|123456/);assert.ok(request.maxTokens<=256);
 for(const title of ['private@example.test','Code 123456','https://private.test','<script>bad</script>','+1 555-123-4567'])assert.equal(api.cleanConversationTitle(title),null);
 assert.equal(api.cleanConversationTitle('{"title":"Supplier Application Planning"}'),'Supplier Application Planning');
});

test('default local titles do not make an inference request',async()=>{
 delete process.env.AIO_AI_TITLES;
 const h=harness();let calls=0;
 h.mocks['@/lib/aio/provider']={isAioConfigured:()=>true,createAioProvider:()=>({generate:async()=>{calls++;throw Error('Unexpected inference');}})};
 const api=h.load('lib/aio/conversation-title.ts');
 const title=await api.generateConversationTitle([{role:'user',content:'Supplier checklist private@example.test 123456'}]);
 assert.equal(title,'Supplier checklist');assert.equal(calls,0);
});

test('an expired title budget falls back locally without starting inference',async()=>{
 const h=harness();let calls=0;
 h.mocks['@/lib/aio/provider']={isAioConfigured:()=>true,createAioProvider:()=>({generate:async()=>{calls++;throw Error('Unexpected inference');}})};
 assert.equal(await h.load('lib/aio/conversation-title.ts').generateConversationTitle([{role:'user',content:'Supplier checklist'}],undefined,Date.now()-1),'Supplier checklist');
 assert.equal(calls,0);
});

test('an in-flight legacy title generation cannot overwrite a manual name or recreate a deleted chat',async()=>{
 for(const action of ['rename','delete','newer-ai-title']){
  const h=harness({aioConversations:{owner:{'conversation-one':{title:'How do I apply?',messages:{u:{role:'user',content:'How do I apply?',createdAt:1},a:{role:'assistant',content:'Follow the application steps.',createdAt:2}}}}}});let resolve,started;
  const ready=new Promise(r=>{started=r;});
  h.mocks['@/lib/aio/provider']={isAioConfigured:()=>true,createAioProvider:()=>({generate:()=>{started();return new Promise(r=>{resolve=r;});}})};
  const api=h.load('lib/aio/history.ts'),pending=api.nameLegacyAioConversation('owner','conversation-one');await ready;
  if(action==='rename')await api.updateAuthenticatedAioConversation('owner','conversation-one',{title:'My preferred name'});else if(action==='newer-ai-title')await api.saveAuthenticatedAioTurn({uid:'owner',conversationId:'conversation-one',requestId:'request-new',userContent:'How about pricing?',assistantContent:'Review the catalog.',sourceIds:[],title:'Expanded Supplier Planning'});else await api.deleteAuthenticatedAioConversation('owner','conversation-one');
  resolve({text:'Supplier Application Planning'});await pending;
  const chat=await api.getAuthenticatedAioConversation('owner','conversation-one');if(action==='rename')assert.equal(chat.title,'My preferred name');else if(action==='newer-ai-title')assert.equal(chat.title,'Expanded Supplier Planning');else assert.equal(chat,null);
 }
});

test('the terminal reply frame is emitted only after the full authenticated turn and AI title are saved',async()=>{
 const h=harness({settings:{ai:{knowledgeEnabled:false,customerActionsEnabled:false}}});
 h.mocks['@/lib/firebase-admin'].adminAuth.verifyIdToken=async()=>({uid:'owner'});
 h.mocks['@/lib/server-maintenance-context']={getMaintenanceContext:async()=>null};h.mocks['@/lib/ai-premade-memory']={findPremadeAnswer:()=>null};h.mocks['@/lib/aio/observability']={writeAioLog:async()=>{}};
 h.mocks['@/lib/aio/provider']={isAioConfigured:()=>true,AioProviderError:class extends Error{},createAioProvider:()=>({name:'test',generate:async()=>({text:'Supplier Partnership Planning'}),async *stream(){yield {token:'Here are the practical steps.',info:{provider:'test',model:'test',usedFallback:false},finishReason:'stop'};}})};
 const route=h.load('app/api/aio/chat/route.ts'),id='conversation-one';
 const response=await route.POST(new Request('https://auronixcommerce.com/api/aio/chat',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer test'},body:JSON.stringify({conversationId:id,requestId:'request-one',messages:[{role:'user',content:'Explain a general planning method'}],preferences:{generateTitle:true,saveHistory:true}})}));assert.equal(response.status,200);
 let receivedTitle=false;
 for await(const event of h.load('lib/aio/stream.ts').readAioStream(response.body)){
  if(event.type==='conversation_title'){receivedTitle=true;assert.equal(event.title,'Supplier Partnership Planning');}
  if(event.type==='message_complete'){const saved=await h.load('lib/aio/history.ts').getAuthenticatedAioConversation('owner',id);assert.ok(saved);assert.equal(saved.messages.length,2);assert.equal(saved.title,'Supplier Partnership Planning');assert.equal(receivedTitle,true);break;}
 }
});

test('legacy local title requests create no answer, new account turn or support action',async()=>{
 const h=harness({settings:{ai:{enabled:true,customerActionsEnabled:true}}});let titles=0;
 h.mocks['@/lib/server-maintenance-context']={getMaintenanceContext:async()=>null};
 h.mocks['@/lib/aio/provider']={isAioConfigured:()=>true,createAioProvider:()=>({generate:async()=>{titles++;return {text:'Supplier Support Guidance'};},stream:()=>{throw Error('A title request must not create an answer');}})};
 const route=h.load('app/api/aio/chat/route.ts');
 const request=preferences=>new Request('https://auronixcommerce.com/api/aio/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({conversationId:'local-conversation',messages:[{role:'user',content:'Create a support ticket for my application'},{role:'assistant',content:'Please describe your question.'}],preferences})});
 const response=await route.POST(request({generateTitle:true,titleOnly:true,saveHistory:true}));assert.equal(response.status,200);assert.deepEqual(await response.json(),{title:'Supplier Support Guidance'});assert.equal(titles,1);assert.equal(h.data.aioConversations,undefined);assert.equal(h.data.tickets,undefined);
 assert.equal((await route.POST(request({generateTitle:true,titleOnly:true,saveHistory:false}))).status,400);assert.equal(titles,1);
});
