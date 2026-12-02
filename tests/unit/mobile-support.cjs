const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('../helpers/route-harness.cjs');
const {createHash}=require('node:crypto');
const valid={name:'Test Customer',email:'customer@example.test',category:'Partnership',subject:'Application help',message:'Which supplier documents should I provide?',confirmed:true};
test('support validation identifies short fields and accepts a selected category',async()=>{
 const h=harness(),{supportRequestSchema}=h.load('lib/support/request.ts');
 assert.equal(supportRequestSchema.safeParse(valid).success,true);
 const r=await h.call('app/api/aio/support-ticket/route.ts',{...valid,subject:'Dd'});
 assert.equal(r.status,400);assert.match(r.body.fields.subject,/3/);assert.equal(r.body.fields.category,undefined);assert.equal(h.data.tickets,undefined);
 const {fieldValidationMessage:v}=h.load('lib/form-field-validation.ts');
 assert.equal(v('Category','Partnership',{required:true}),'');
 assert.match(v('Subject','Dd',{required:true,minLength:3}),/3/);
});
test('public support saves the receipt before offline AI and uses current public knowledge',async()=>{
 const h=harness({settings:{adminAvailability:{online:false}}});let prompt='';
 h.mocks['@/lib/server-groq']={generateGroqResponse:async p=>{prompt=p;return 'AIO automated reply: Check the supplier checklist. The team will review your application.';}};
 h.mocks['@/lib/server-mail'].sendTicketResponseEmail=async value=>{h.mails.push(value);return{queued:true};};
 const r=await h.call('app/api/aio/support-ticket/route.ts',valid);
 assert.equal(r.status,201);assert.ok(r.body.ticketId);assert.equal(prompt,'');assert.equal(h.backgroundTasks.length,1);
 await h.flushBackground();
 const t=h.data.tickets[r.body.ticketId];assert.equal(Object.keys(t.messages).length,1);assert.equal(t.automatedResponse,true);assert.match(prompt,/supplier/i);
 assert.match(t.lastResponse,/checklist/);assert.equal((await h.load('lib/support/offline.ts').autoReplyToTicket(r.body.ticketId)).automated,false);
});
test('online team keeps the request queued without an automated impersonation',async()=>{
 const h=harness({settings:{adminAvailability:{online:true,onlineUntil:Date.now()+60000}}});let called=false;
 h.mocks['@/lib/server-groq']={generateGroqResponse:async()=>{called=true;return 'No';}};
 const r=await h.call('app/api/aio/support-ticket/route.ts',valid);await h.flushBackground();
 assert.equal(r.status,201);assert.equal(called,false);assert.equal(h.data.tickets[r.body.ticketId].status,'open');
});
test('contact inquiries enter the same offline support pipeline',async()=>{
 const h=harness({settings:{adminAvailability:{online:false}}});
 h.mocks['@/lib/server-groq']={generateGroqResponse:async()=> 'AIO automated reply: Thanks for the supplier question. Here are the next steps.'};
 h.mocks['@/lib/server-mail'].sendTicketResponseEmail=async()=>({queued:true});
 const {CONTACT_CATEGORIES}=h.load('lib/constants.ts');
 const r=await h.call('app/api/contact/route.ts',{...valid,category:CONTACT_CATEGORIES[0]});
 assert.equal(r.status,201);await h.flushBackground();
 assert.equal(h.data.tickets['contact-'+r.body.reference].automatedResponse,true);
});
test('reply polling requires ownership or the secret reply token and never creates a customer turn',async()=>{
 const token='a'.repeat(64),h=harness({tickets:{ticket1:{email:'customer@example.test',replyTokenHash:createHash('sha256').update(token).digest('hex'),messages:{ai1:{role:'ai',content:'Relevant answer',createdAt:2}},status:'in-progress'}}});
 h.mocks['@/lib/server-auth']={verifyIdToken:async()=>null};
 const path='app/api/support/reply/route.ts';
 assert.equal((await h.call(path,{action:'read',ticketId:'ticket1',replyToken:'b'.repeat(64)})).status,404);
 const r=await h.call(path,{action:'read',ticketId:'ticket1',replyToken:token});
 assert.equal(r.status,200);assert.equal(r.body.messages[0].content,'Relevant answer');assert.equal(r.body.email,undefined);assert.equal(Object.keys(h.data.tickets.ticket1.messages).length,1);
});
test('network failures have actionable messages rather than browser fetch jargon',()=>{
 const {userFacingError}=harness().load('lib/user-facing-error.ts');
 for(const text of ['Load failed','Failed to fetch','NetworkError when attempting to fetch resource.']) assert.match(userFacingError(Error(text)),/connect to Auronix/);
});
