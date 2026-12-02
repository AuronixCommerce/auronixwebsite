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
