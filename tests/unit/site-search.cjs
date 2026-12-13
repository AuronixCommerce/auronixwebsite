const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('../helpers/route-harness.cjs');
test('site search deduplicates destinations and finds developer and misspelled supplier queries',()=>{
 const s=harness().load('lib/design/site-search.ts');
 assert.equal(s.SITE_SEARCH_ITEMS.length,new Set(s.SITE_SEARCH_ITEMS.map(r=>r.href)).size);
 assert.ok(s.searchSite('developer API').some(r=>r.href==='/aio/developers'));
 assert.ok(s.searchSite('suplier').some(r=>r.href==='/supplier'));
 assert.ok(s.searchSite('').some(r=>r.href==='/amazon-store'));
 assert.ok(s.searchSite('','Policies').every(r=>r.category==='Policies'));
 assert.deepEqual(s.searchSite('xyznoresultszzzz'),[]);
});
test('malformed, draft and private managed FAQs cannot crash or leak into search',()=>{
 const s=harness().load('lib/design/site-search.ts');
 const rows=s.publicFaqSearchItems({valid:{question:'How do I apply?',answer:'Use the supplier form.',active:true},missing:{question:null,answer:[]},draft:{question:'Draft question',answer:'Hidden',status:'draft'},private:{question:'Private note',answer:'Secret',visibility:'admin'},disabled:{question:'Old',answer:'Old',active:false},null:null});
 assert.equal(rows.length,1);assert.equal(rows[0].href,'/faq#faq-valid');
 assert.doesNotThrow(()=>s.searchSite('supplier','All',rows));
 assert.deepEqual(s.publicFaqSearchItems(null),[]);
});
test('search works from its local index when the database is unavailable',async()=>{
 const h=harness();h.mocks['@/lib/firebase-admin']={adminDb:{ref:()=>{throw Error('offline')}}};
 const response=await h.load('app/api/site-search/route.ts').GET();
 assert.equal(response.status,200);assert.deepEqual((await response.json()).items,[]);
 assert.ok(h.load('lib/design/site-search.ts').searchSite('supplier').length>0);
});
test('public search endpoint returns only approved public FAQ fields',async()=>{
 const h=harness({faqs:{q1:{question:'How do API credits work?',answer:'Open billing.',active:true,internalNote:'Do not publish'},q2:{question:'Internal',answer:'Secret',visibility:'admin'}}});
 const r=await h.load('app/api/site-search/route.ts').GET(),body=await r.json();
 assert.equal(body.items.length,1);assert.equal(body.items[0].internalNote,undefined);
 assert.equal(h.accesses.some(p=>/users|tickets|aioDeveloper/.test(p)),false);
});

test('natural language search prioritizes actionable public destinations',()=>{
 const s=harness().load('lib/design/site-search.ts');
 const cases=[['Where do I track my supplier application?','/supplier/track'],['I forgot my password','/forgot-password'],['Can I schedule a meeting?','/partnership-call'],['How do I get an API key?','/aio/developers/console'],['Say goodbye to AIO One','/aio/one/goodbye'],['When does AIO 3 launch?','/aio/3']];
 for(const [query,path] of cases)assert.ok(s.searchSite(query).slice(0,3).some(r=>r.href===path),query);
 assert.ok(s.searchSite('privacy','Policies').every(r=>r.category==='Policies'));
});
test('AI matching validates model indices and never uses generated URLs',async()=>{
 const h=harness();
 h.mocks['@/lib/server-protection']={protectPublicRequest:async()=>{}};
 h.mocks['@/lib/aio/provider']={isAioConfigured:()=>true,createAioProvider:()=>({generate:async()=>({text:'[0,0,-1,999,"https://evil.example/"]'})})};
 const response=await h.load('app/api/site-search/route.ts').POST(new Request('https://auronixcommerce.com/api/site-search',{method:'POST',body:JSON.stringify({query:'a place to start',force:true})}));
 const body=await response.json();assert.equal(body.mode,'ai');assert.equal(body.ids.length,1);assert.ok(h.load('lib/design/site-search.ts').SITE_SEARCH_ITEMS.some(x=>x.id===body.ids[0]));
});
test('AI search stays usable without provider capacity',async()=>{
 const h=harness();
 h.mocks['@/lib/server-protection']={protectPublicRequest:async()=>{}};
 h.mocks['@/lib/aio/provider']={isAioConfigured:()=>true,createAioProvider:()=>({generate:async()=>{throw Error('rate limited')}})};
 const response=await h.load('app/api/site-search/route.ts').POST(new Request('https://auronixcommerce.com/api/site-search',{method:'POST',body:JSON.stringify({query:'where do I go',force:true})}));
 assert.deepEqual(await response.json(),{mode:'local',ids:[]});
});
