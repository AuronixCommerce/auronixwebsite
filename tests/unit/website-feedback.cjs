const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('../helpers/route-harness.cjs');
const location={area:'Form or application',label:'Send verification code',selector:'body > main:nth-of-type(1) > form:nth-of-type(1) > button:nth-of-type(2)',tag:'button',viewport:{width:390,height:844},pageWidth:480,scrollY:1220};
function setup(){
 const h=harness();
 h.mocks['@/lib/partner/server']={guard:async()=>{},PortalError:class extends Error {constructor(message,status=400){super(message);this.status=status;}},response:(data,status=200)=>Response.json(data,{status}),failure:e=>Response.json({error:e.message},{status:e.status||500})};
 h.send=body=>h.load('app/api/feedback/route.ts').POST(new Request('https://auronixcommerce.com/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}));
 return h;
}
test('feedback saves the exact spot and diagnostics, drops unapproved metadata and honors contact consent',async()=>{
 const h=setup();
 const response=await h.send({kind:'Broken page',path:'/supplier?email=private@example.test#form',message:'The email code button does not respond.',location:{...location,fieldValue:'private-password',html:'<input value="private">',screenshot:'private-image'},locationDetail:'Company details → email',email:'me@example.test',contactConsent:false});
 assert.equal(response.status,201);const body=await response.json();const saved=h.data.websiteFeedback[body.reference];
 assert.equal(saved.path,'/supplier');assert.deepEqual(saved.location,location);assert.equal(saved.email,'');assert.equal(saved.status,'new');assert.equal(saved.locationDetail,'Company details → email');
 assert.doesNotMatch(JSON.stringify(saved),/private-password|private-image|email=|screenshot|fieldValue/);
 const href=h.load('lib/feedback-location.ts').feedbackSpotHref(saved.path,saved.location);
 assert.ok(href.startsWith('/supplier#feedback-spot='));assert.equal(decodeURIComponent(href.split('=')[1]),location.selector);
});
test('feedback rejects external and disguised paths and unsafe selectors cannot become admin links',async()=>{
 const h=setup(),{feedbackPath,feedbackSelector,feedbackSpotHref,sanitizeFeedbackLocation}=h.load('lib/feedback-location.ts');
 for(const path of ['https://evil.test','//evil.test','/\\evil.test','/%2f%2fevil.test','/%5cevil.test','/path\nsecret']){
  assert.equal(feedbackPath(path),'');assert.equal((await h.send({kind:'Broken page',path,message:'A clear description of the issue.'})).status,400);
 }
 for(const selector of ['input[value="private"]','body:has(input)', 'body > script, html','body > a[href^="https"]',location.selector+' > '.repeat(1000)]){
  assert.equal(feedbackSelector(selector),'');assert.equal(feedbackSpotHref('/supplier',{...location,selector}),'/supplier');
 }
 assert.equal(feedbackSpotHref('javascript:alert(1)',location),'');
 assert.equal(sanitizeFeedbackLocation({area:''}),null);
 assert.deepEqual(sanitizeFeedbackLocation({...location,viewport:{width:-4,height:1e8},scrollY:Infinity}).viewport,{width:0,height:20000});
});
test('legacy feedback remains reviewable and a supplied location must name its area',async()=>{
 const h=setup(),base={kind:'Suggestion',path:'/help',message:'Please add another example to this guide.'};
 assert.equal((await h.send(base)).status,201);
 assert.equal((await h.send({...base,location:{selector:location.selector}})).status,400);
 assert.equal((await h.send({...base,email:'bad email',contactConsent:true})).status,400);
 assert.equal((await h.send({...base,location,contactConsent:true,email:'reader@example.test'})).status,201);
});
test('the AIO launch deadline gates website modes and is reflected in public knowledge',()=>{
 const h=harness(),models=h.load('lib/aio/models.ts'),{PUBLIC_SITE_KNOWLEDGE}=h.load('lib/ai-site-knowledge.ts'),launch=h.load('lib/aio/launch.ts');
 assert.ok(!models.availableAioModels(false).some(m=>m.id==='aio-3'));
 assert.ok(models.availableAioModels(false).some(m=>m.id==='aio-one'));
 assert.ok(models.availableAioModels(true).some(m=>m.id==='aio-3'));
 assert.ok(!models.availableAioModels(true).some(m=>m.id==='aio-one'));
 assert.equal(launch.aioThreeLaunched(launch.AIO_LAUNCH_AT-1),false);
 assert.equal(launch.aioThreeLaunched(launch.AIO_LAUNCH_AT),true);
 assert.equal(models.normalizeAioModelId('aio-3',false),'aio-one');
 assert.equal(models.normalizeAioModelId('aio-one',true),'aio-3');
 const next=PUBLIC_SITE_KNOWLEDGE.find(p=>p.path==='/aio/3');assert.ok(next);assert.ok(next.summary.includes(launch.AIO_LAUNCH_LABEL));assert.match(next.summary,/developer API.*unchanged/i);
});
test('element picking records a reproducible position without reading field values or page content',()=>{
 const {describeFeedbackElement}=harness().load('lib/feedback-location.ts');
 const previousWindow=global.window,previousDocument=global.document;
 global.window={innerWidth:390,innerHeight:844,scrollY:190};global.document={documentElement:{scrollWidth:390}};
 try {
  const body={tagName:'BODY',children:[],parentElement:null};
  const form={tagName:'FORM',children:[],parentElement:body};body.children=[form];
  const first={tagName:'INPUT',parentElement:form},second={tagName:'INPUT',parentElement:form,getAttribute:name=>name==='aria-label'?'Reply email':null,closest:selector=>selector==='form'?form:null};form.children=[first,second];
  for(const key of ['value','textContent','outerHTML'])Object.defineProperty(second,key,{get(){throw Error('Private content was read');}});
  const spot=describeFeedbackElement(second);
  assert.equal(spot.selector,'body > form:nth-of-type(1) > input:nth-of-type(2)');assert.equal(spot.label,'Reply email');assert.equal(spot.area,'Form or application');assert.deepEqual(spot.viewport,{width:390,height:844});
 } finally {global.window=previousWindow;global.document=previousDocument;}
});
