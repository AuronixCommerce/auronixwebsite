const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('../helpers/route-harness.cjs');
const customer='customer@example.test';
const ticket={email:customer,subject:'Supplier next steps',message:'How do I send my catalog?',status:'open',createdAt:1,updatedAt:1};
const incoming=(extra={})=>({messageId:'<customer-1@example.test>',from:customer,subject:'Re: Supplier next steps',text:'Thanks. Which format should I use?\n\nOn Tuesday, Auronix wrote:\nOld answer',authenticated:true,...extra});

test('incoming reader accepts existing SMTP deployment aliases and keeps secrets out of its health response',async()=>{
 const keys=['IMAP_USER','IMAP_PASSWORD','SMTP_USER','SMTP_PASSWORD','SMTP_PASS','SMTP_EMAIL','SMTP_APP_PASSWORD'];
 const previous=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
 try{
  keys.forEach(k=>delete process.env[k]);process.env.SMTP_EMAIL='legacy@example.test';process.env.SMTP_APP_PASSWORD='test-only-legacy-password';
  const h=harness(),transports=[];
  class Mailbox{constructor(options){transports.push(options);this.mailbox={exists:0,uidValidity:1n};}on(){}async connect(){}async logout(){}close(){}async getMailboxLock(){return{release(){}};}}
  h.mocks.imapflow={ImapFlow:Mailbox};
  const worker=h.load('lib/email/mailbox.ts');
  assert.equal(worker.inboundConfiguration().mailboxConfigured,true);
  assert.equal(worker.inboundConfiguration().mailbox,'legacy@example.test');
  assert.doesNotMatch(JSON.stringify(worker.inboundConfiguration()),/test-only-legacy-password/);
  await worker.syncInboundMailbox();
  assert.deepEqual(transports[0].auth,{user:'legacy@example.test',pass:'test-only-legacy-password'});
  assert.equal(transports[0].secure,true);assert.equal(transports[0].host,'imap.hostinger.com');
  process.env.SMTP_USER='current@example.test';process.env.SMTP_PASSWORD='test-only-current';
  assert.deepEqual(h.load('lib/email/credentials.ts').smtpCredentials(),{user:'current@example.test',password:'test-only-current'});
  process.env.IMAP_USER='inbox@example.test';process.env.IMAP_PASSWORD='test-only-inbox';
  assert.deepEqual(h.load('lib/email/credentials.ts').imapCredentials(),{user:'inbox@example.test',password:'test-only-inbox'});
 }finally{for(const k of keys)if(previous[k]===undefined)delete process.env[k];else process.env[k]=previous[k];}
});

test('email replies join the original ticket once, appear in notifications and trigger subsequent offline responses',async()=>{
 const h=harness({tickets:{original:ticket},settings:{adminAvailability:{online:false}}});
 h.mocks['@/lib/server-groq']={generateGroqResponse:async()=> 'AIO: Please use the published supplier checklist and submit your catalog in the supported form.'};
 h.mocks['@/lib/server-mail'].sendTicketResponseEmail=async m=>{h.mails.push(m);return{queued:true};};
 const threads=h.load('lib/email/threading.ts'),inbound=h.load('lib/email/inbound.ts');
 await threads.registerThreadMessage('<auronix-outgoing@auronixcommerce.com>','original',customer);
 const mail=incoming({inReplyTo:'<auronix-outgoing@auronixcommerce.com>'});
 const result=await inbound.ingestSupportEmail(mail,['business@auronixcommerce.com']);
 assert.equal(result.ticketId,'original');
 assert.equal(Object.values(h.data.tickets.original.messages)[0].source,'email');
 assert.doesNotMatch(Object.values(h.data.tickets.original.messages)[0].content,/Old answer/);
 assert.equal((await inbound.ingestSupportEmail(mail,[])).status,'duplicate');
 const {autoReplyToTicket}=h.load('lib/support/offline.ts');
 assert.equal((await autoReplyToTicket('original')).automated,true);
 assert.equal(h.mails[0].ticketId,'original');assert.equal(h.mails[0].automated,true);
 assert.equal((await autoReplyToTicket('original')).automated,false);
 await inbound.ingestSupportEmail(incoming({messageId:'<customer-2@example.test>',subject:'Re: [AX:original] Supplier next steps',text:'Can the team review authorization documents?'}),[]);
 assert.equal((await autoReplyToTicket('original')).automated,true);
 assert.equal(Object.values(h.data.tickets.original.messages).filter(m=>m.role==='customer').length,2);
 assert.equal(Object.values(h.data.tickets.original.messages).filter(m=>m.role==='ai').length,2);
 const notifications=await h.load('lib/admin/notifications.ts').adminNotifications('admin');
 assert.ok(notifications.items.some(i=>i.reference==='original' && /New customer reply/.test(i.title)));
});

test('online team receives incoming email without an AI reply; sender mismatch cannot enter another customer thread',async()=>{
 const h=harness({tickets:{original:ticket},settings:{adminAvailability:{online:true,onlineUntil:Date.now()+60000}}});
 const inbound=h.load('lib/email/inbound.ts');
 assert.equal((await inbound.ingestSupportEmail(incoming({subject:'Re: [AX:original] Supplier next steps'}),[])).status,'synced');
 assert.equal((await h.load('lib/support/offline.ts').autoReplyToTicket('original')).automated,false);
 assert.equal((await inbound.ingestSupportEmail(incoming({from:'other@example.test',subject:'Re: [AX:original] Supplier next steps'}),[])).status,'unmatched');
 assert.equal(Object.keys(h.data.tickets.original.messages).length,1);
});

test('unverified senders are visible for review but excluded from offline AI and pending worker selection',async()=>{
 const h=harness({tickets:{original:ticket},settings:{adminAvailability:{online:false}}});
 const result=await h.load('lib/email/inbound.ts').ingestSupportEmail(incoming({authenticated:false}),[]);
 assert.equal(result.autoReplyAllowed,false);
 const offline=h.load('lib/support/offline.ts');
 assert.equal((await offline.autoReplyToTicket('original')).automated,false);
 assert.equal((await offline.processOfflineSupport()).checked,0);
 assert.equal(Object.values(h.data.emailInboundEvents)[0].status,'review-required');
});

test('automatic messages and company mail cannot create a response loop; ambiguous legacy subjects remain unmatched',async()=>{
 const h=harness({tickets:{original:ticket,second:{...ticket,createdAt:2}}});
 const inbound=h.load('lib/email/inbound.ts');
 for(const mail of [incoming({automated:true}),incoming({from:'business@auronixcommerce.com'}),incoming({from:'mailer-daemon@example.test'})])
   assert.equal((await inbound.ingestSupportEmail(mail,['business@auronixcommerce.com'])).status,'ignored');
 assert.equal((await inbound.ingestSupportEmail(incoming(),[])).status,'unmatched');
 assert.equal(h.data.tickets.original.messages,undefined);
});

test('business notification threads are stable and keep application references without account secrets',async()=>{
 const h=harness(),threads=h.load('lib/email/threading.ts');
 const spec={kind:'supplier',reference:'application-123',name:'Customer',customerMessage:'What is the next review step?'};
 const a=await threads.prepareReplyThread(spec,customer,'Supplier submission received');
 const b=await threads.prepareReplyThread(spec,customer,'Supplier review update');
 assert.equal(a.ticketId,b.ticketId);assert.equal(a.created,true);assert.equal(b.created,false);
 assert.equal(h.data.tickets[a.ticketId].applicationReference,'application-123');
 await h.ref(`tickets/${a.ticketId}`).update({lastInboundMessageId:'<customer-2@example.test>'});
 assert.deepEqual(await threads.ticketEmailHeaders(a.ticketId),{inReplyTo:'<customer-2@example.test>',references:['<customer-2@example.test>']});
});

test('only the receiver-added authentication result permits automated replies',()=>{
 const {authenticatedInbound}=harness().load('lib/email/mailbox.ts');
 const line=s=>({key:'authentication-results',line:`Authentication-Results: ${s}`});
 assert.equal(authenticatedInbound([line('mx.hostinger.com; dmarc=pass header.from=example.test')],customer),true);
 assert.equal(authenticatedInbound([line('evil.example; dmarc=pass')],customer),false);
 assert.equal(authenticatedInbound([line('evil.example; dmarc=pass'),line('mx.hostinger.com; dmarc=pass')],customer),false);
 assert.equal(authenticatedInbound([line('mx.hostinger.com; dkim=pass header.d=example.test;')],customer),true);
 assert.equal(authenticatedInbound([line('mx.hostinger.com; dkim=pass header.d=another.test;')],customer),false);
});

test('incoming webhook rejects missing and incorrect secrets before touching the mailbox',async()=>{
 const old=process.env.INBOUND_EMAIL_WEBHOOK_SECRET;
 const h=harness();let calls=0;h.mocks['@/lib/email/mailbox']={syncInboundMailbox:async()=>{calls++;return{processed:1,synced:1}}};
 try{
  delete process.env.INBOUND_EMAIL_WEBHOOK_SECRET;
  assert.equal((await h.call('app/api/webhooks/email-inbound/route.ts',{})).status,503);
  process.env.INBOUND_EMAIL_WEBHOOK_SECRET='test-only-hook-secret';
  assert.equal((await h.call('app/api/webhooks/email-inbound/route.ts',{})).status,401);
  assert.equal(calls,0);
 }finally{if(old===undefined)delete process.env.INBOUND_EMAIL_WEBHOOK_SECRET;else process.env.INBOUND_EMAIL_WEBHOOK_SECRET=old;}
});

test('mailbox worker reads full messages without changing Seen flags and resumes from its UID cursor',async()=>{
 const oldUser=process.env.IMAP_USER,oldPassword=process.env.IMAP_PASSWORD;
 process.env.IMAP_USER='business@auronixcommerce.com';process.env.IMAP_PASSWORD='test-only-not-real';
 const h=harness({tickets:{original:ticket}}),calls=[];
 class Mailbox {
  constructor(){this.mailbox={exists:1,uidValidity:42n};}
  on(){} async connect(){} async logout(){} close(){}
  async getMailboxLock(folder,options){calls.push({folder,options});return{release(){}};}
  async fetchAll(){return[{uid:1,size:500,internalDate:new Date()}];}
  async search(){return[1];}
  async fetchOne(){return{source:Buffer.from('From: Customer <customer@example.test>\r\nTo: business@auronixcommerce.com\r\nSubject: Re: [AX:original] Supplier next steps\r\nMessage-ID: <incoming-raw@example.test>\r\nAuthentication-Results: mx.hostinger.com; dmarc=pass header.from=example.test\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nPlease help with the catalog.\r\n\r\nOn Tuesday, Auronix wrote:\r\nQuoted answer\r\n')};}
 }
 h.mocks.imapflow={ImapFlow:Mailbox};
 try{
  const worker=h.load('lib/email/mailbox.ts');
  const first=await worker.syncInboundMailbox();assert.equal(first.synced,1);assert.equal(first.ticketIds[0],'original');
  assert.equal(calls[0].folder,'INBOX');assert.equal(calls[0].options.readOnly,true);
  assert.equal(h.data.workerHealth.inboundEmail.lastUid,1);
  assert.equal((await worker.syncInboundMailbox()).synced,0);
  assert.equal(Object.keys(h.data.tickets.original.messages).length,1);
  assert.equal(h.data.workerHealth.inboundEmailLease.until,0);
 }finally{if(oldUser===undefined)delete process.env.IMAP_USER;else process.env.IMAP_USER=oldUser;if(oldPassword===undefined)delete process.env.IMAP_PASSWORD;else process.env.IMAP_PASSWORD=oldPassword;}
});

test('attachment-only customer replies stay visible in the ticket and require human review',async()=>{
 const h=harness({tickets:{original:ticket}});
 const result=await h.load('lib/email/inbound.ts').ingestSupportEmail(incoming({text:'',attachmentNames:['catalog.xlsx'],subject:'Re: [AX:original] Supplier next steps'}),[]);
 assert.equal(result.status,'synced');assert.equal(result.autoReplyAllowed,false);
 const message=Object.values(h.data.tickets.original.messages)[0];
 assert.deepEqual(message.attachmentNames,['catalog.xlsx']);assert.match(message.content,/Review the files in the mailbox/);
});

test('a webhook prioritizes the received reply rather than an unrelated old ticket backlog',async()=>{
 const old=process.env.INBOUND_EMAIL_WEBHOOK_SECRET;process.env.INBOUND_EMAIL_WEBHOOK_SECRET='test-secret';
 const h=harness(),replies=[];
 h.mocks['@/lib/email/mailbox']={syncInboundMailbox:async()=>({processed:1,synced:1,ticketIds:['new-customer-ticket']})};
 h.mocks['@/lib/support/offline']={autoReplyToTicket:async id=>replies.push(id),processOfflineSupport:async()=>{throw Error('Should not route through unrelated backlog');}};
 h.mocks['@/lib/server-mail'].processEmailQueue=async()=>({});
 try{
  const response=await h.load('app/api/webhooks/email-inbound/route.ts').POST(new Request('https://auronixcommerce.com/api/webhooks/email-inbound',{method:'POST',headers:{Authorization:'Bearer test-secret'}}));
  assert.equal(response.status,200);assert.deepEqual(replies,[]);await h.flushBackground();assert.deepEqual(replies,['new-customer-ticket']);
 }finally{if(old===undefined)delete process.env.INBOUND_EMAIL_WEBHOOK_SECRET;else process.env.INBOUND_EMAIL_WEBHOOK_SECRET=old;}
});

function mailboxEnvironment(run){
 const keys=['IMAP_USER','IMAP_PASSWORD','IMAP_HOST','IMAP_PORT','SMTP_USER','SMTP_EMAIL','SMTP_PASSWORD','SMTP_PASS','SMTP_APP_PASSWORD'];
 const prior=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
 return Promise.resolve().then(()=>{keys.forEach(k=>delete process.env[k]);process.env.SMTP_EMAIL='business@example.test';process.env.SMTP_APP_PASSWORD='PRIVATE_TEST_PASSWORD';return run();}).finally(()=>{for(const k of keys)if(prior[k]===undefined)delete process.env[k];else process.env[k]=prior[k];});
}

test('credential-source diagnostics follow overrides without returning passwords',()=>mailboxEnvironment(async()=>{
 const credentials=harness().load('lib/email/credentials.ts');
 assert.deepEqual(credentials.imapCredentialSources(),{user:'SMTP_EMAIL',password:'SMTP_APP_PASSWORD'});
 process.env.IMAP_PASSWORD='PRIVATE_OVERRIDE';process.env.IMAP_USER='incoming@example.test';
 assert.deepEqual(credentials.imapCredentialSources(),{user:'IMAP_USER',password:'IMAP_PASSWORD'});
 const config=harness().load('lib/email/mailbox.ts').inboundConfiguration();
 assert.equal(config.host,'imap.hostinger.com');assert.equal(config.port,993);
 assert.doesNotMatch(JSON.stringify(config),/PRIVATE_TEST_PASSWORD|PRIVATE_OVERRIDE/);
}));

test('incoming errors classify safe stages and never echo raw provider messages',()=>{
 const {inboundFailure}=harness().load('lib/email/inbound-diagnostics.ts');
 for(const [error,stage,code] of [
  [{authenticationFailed:true,message:'PRIVATE_TEST_PASSWORD LOGIN'},'connect','INBOUND_AUTH_REJECTED'],
  [{code:'ENOTFOUND',message:'PRIVATE_HOST'},'connect','INBOUND_DNS_FAILED'],
  [{code:'ETIMEOUT',message:'PRIVATE_RESPONSE'},'connect','INBOUND_CONNECTION_TIMEOUT'],
  [{tlsFailed:true,message:'PRIVATE_CERT'},'connect','INBOUND_TLS_FAILED'],
  [{code:'ECONNRESET',message:'PRIVATE_RESPONSE'},'read','INBOUND_NETWORK_FAILED'],
  [Error('Index not defined, add .indexOn email at /tickets PRIVATE_DATA'),'process','INBOUND_DATABASE_INDEX_REQUIRED'],
  [Error('PRIVATE_DATABASE_RESPONSE'),'storage','INBOUND_STORAGE_FAILED'],
  [Error('PRIVATE_MAIL_CONTENT'),'process','INBOUND_PROCESSING_FAILED'],
  [Error('PRIVATE_MAILBOX_RESPONSE'),'mailbox','INBOUND_INBOX_UNAVAILABLE'],
 ]){const result=inboundFailure(error,stage);assert.equal(result.code,code);assert.equal(result.stage,stage);assert.doesNotMatch(JSON.stringify(result),/PRIVATE_/);}
});

test('the incoming connection check only logs in and opens INBOX read-only, without touching mail or the database',()=>mailboxEnvironment(async()=>{
 const h=harness({workerHealth:{inboundEmail:{lastUid:19}}}),calls=[];
 class Mailbox{
  constructor(options){assert.equal(options.secure,true);this.mailbox={exists:25,uidValidity:42n};}
  on(){}async connect(){calls.push('connect');}async logout(){calls.push('logout');}close(){calls.push('close');}
  async getMailboxLock(name,options){calls.push({name,options});return{release(){calls.push('release');}};}
  async fetchAll(){throw Error('Diagnostic must not read messages');}async fetchOne(){throw Error('Diagnostic must not read messages');}
 }
 h.mocks.imapflow={ImapFlow:Mailbox};const before=structuredClone(h.data);
 assert.equal((await h.load('lib/email/mailbox.ts').verifyInboundMailbox()).status,'healthy');
 assert.deepEqual(calls,['connect',{name:'INBOX',options:{readOnly:true}},'release','logout']);
 assert.deepEqual(h.data,before);assert.deepEqual(h.accesses,[]);assert.deepEqual(h.mails,[]);
}));

test('failed authentication records a safe failure, preserves the cursor and releases the sync lease',()=>mailboxEnvironment(async()=>{
 const h=harness({workerHealth:{inboundEmail:{lastUid:19}}});let closed=0;
 class Mailbox{on(){}async connect(){throw Object.assign(Error('PRIVATE_TEST_PASSWORD server command'),{authenticationFailed:true});}close(){closed++;}async logout(){throw Error('No connection');}}
 h.mocks.imapflow={ImapFlow:Mailbox};
 await assert.rejects(h.load('lib/email/mailbox.ts').syncInboundMailbox(),error=>error.failure.code==='INBOUND_AUTH_REJECTED'&&error.failure.stage==='connect');
 assert.equal(closed,1);assert.equal(h.data.workerHealth.inboundEmail.lastUid,19);
 assert.equal(h.data.workerHealth.inboundEmail.errorCode,'INBOUND_AUTH_REJECTED');assert.equal(h.data.workerHealth.inboundEmailLease.until,0);
 assert.doesNotMatch(JSON.stringify(h.data),/PRIVATE_TEST_PASSWORD|server command/);
}));

test('a missing ticket index is reported as processing failure rather than a bad mailbox password',()=>mailboxEnvironment(async()=>{
 const h=harness({workerHealth:{inboundEmail:{lastUid:0,uidValidity:'42'}}});
 class Mailbox{
  constructor(){this.mailbox={exists:1,uidValidity:42n};}on(){}async connect(){}async logout(){}close(){}
  async getMailboxLock(){return{release(){}};}async fetchAll(){return[{uid:1,size:100,internalDate:new Date()}];}
  async fetchOne(){return{source:Buffer.from('From: customer@example.test\r\nSubject: Reply\r\nContent-Type: text/plain\r\n\r\nQuestion')};}
 }
 h.mocks.imapflow={ImapFlow:Mailbox};h.mocks['./inbound']={ingestSupportEmail:async()=>{throw Error('Index not defined, add .indexOn email at /tickets PRIVATE_QUERY');}};
 await assert.rejects(h.load('lib/email/mailbox.ts').syncInboundMailbox(),error=>error.failure.code==='INBOUND_DATABASE_INDEX_REQUIRED'&&error.failure.stage==='process');
 assert.equal(h.data.workerHealth.inboundEmail.lastUid,0);assert.equal(h.data.workerHealth.inboundEmailLease.until,0);
 assert.doesNotMatch(JSON.stringify(h.data),/PRIVATE_QUERY/);
}));

test('invalid configuration is rejected before claiming a mailbox lease',()=>mailboxEnvironment(async()=>{
 process.env.IMAP_HOST='PRIVATE_INVALID_HOST with spaces';
 const h=harness();let constructed=false;
 h.mocks.imapflow={ImapFlow:class{constructor(){constructed=true;}}};
 const worker=h.load('lib/email/mailbox.ts');
 await assert.rejects(worker.syncInboundMailbox(),error=>error.failure.code==='INBOUND_CONFIGURATION_INVALID');
 assert.equal(constructed,false);assert.ok(!h.data.workerHealth?.inboundEmailLease);
 assert.doesNotMatch(JSON.stringify(worker.inboundConfiguration()),/PRIVATE_INVALID_HOST/);
}));

test('admin-only incoming checks cannot trigger ingestion, offline responses or queued mail',()=>mailboxEnvironment(async()=>{
 const h=harness({workerHealth:{inboundEmail:{lastUid:19}}});let probes=0;
 h.mocks['@/lib/email/mailbox']={inboundConfiguration:()=>({mailboxConfigured:true,credentialSources:{password:'SMTP_APP_PASSWORD'}}),verifyInboundMailbox:async()=>{probes++;return{status:'healthy',checkedAt:123};},syncInboundMailbox:async()=>{throw Error('Must not sync in diagnostic');}};
 h.mocks['@/lib/support/offline']={autoReplyToTicket:async()=>{throw Error('Must not send replies');},processOfflineSupport:async()=>{throw Error('Must not send replies');}};
 h.mocks['@/lib/server-mail'].processEmailQueue=async()=>{throw Error('Must not send queued mail');};
 h.setAdmin(false);assert.equal((await h.call('app/api/admin/email-delivery/route.ts',{action:'test-inbound'})).status,401);assert.equal(probes,0);
 h.setAdmin(true);assert.equal((await h.call('app/api/admin/email-delivery/route.ts',{action:'test-inbound'})).status,200);assert.equal(probes,1);
 assert.equal(h.data.workerHealth.inboundEmail.lastUid,19);assert.deepEqual(h.backgroundTasks,[]);assert.deepEqual(h.mails,[]);
 assert.equal(h.data.workerHealth.inboundEmailConnection.status,'healthy');
}));

test('authenticated webhook failures retain retry status and expose only a safe error category',async()=>{
 const old=process.env.INBOUND_EMAIL_WEBHOOK_SECRET;process.env.INBOUND_EMAIL_WEBHOOK_SECRET='TEST_HOOK_ONLY';
 try{
  for(const [mode,code,retry] of [['failed','INBOUND_AUTH_REJECTED','30'],['busy','INBOUND_SYNC_BUSY','10'],['more','INBOUND_MORE_MESSAGES','5']]){
   const h=harness(),{InboundEmailError}=h.load('lib/email/inbound-diagnostics.ts');
   h.mocks['@/lib/email/mailbox']={syncInboundMailbox:async()=>{if(mode==='failed')throw new InboundEmailError({code:'INBOUND_AUTH_REJECTED',stage:'connect',message:'Fixed safe message'});return{busy:mode==='busy',more:mode==='more',processed:1,synced:0,ticketIds:[]};}};
   const response=await h.load('app/api/webhooks/email-inbound/route.ts').POST(new Request('https://auronixcommerce.com/api/webhooks/email-inbound',{method:'POST',headers:{Authorization:'Bearer TEST_HOOK_ONLY'}}));
   assert.equal(response.status,503);assert.equal(response.headers.get('Retry-After'),retry);
   const body=await response.json();assert.equal(body.code,code);assert.doesNotMatch(JSON.stringify(body),/TEST_HOOK_ONLY|credentialSources|Fixed safe message/);
   if(mode!=='more')assert.deepEqual(h.backgroundTasks,[]);
  }
 }finally{if(old===undefined)delete process.env.INBOUND_EMAIL_WEBHOOK_SECRET;else process.env.INBOUND_EMAIL_WEBHOOK_SECRET=old;}
});


test('completed sync releases its lease from a cold Firebase cache without clearing another worker lease',()=>mailboxEnvironment(async()=>{
 for(const replacement of [false,true]){
  const h=harness();const db=h.mocks['@/lib/firebase-admin'].adminDb,originalRef=db.ref;let transactions=0,releaseReachedServer=false;
  db.ref=(path)=>{
   const ref=originalRef(path);
   if(path!=='workerHealth/inboundEmailLease')return ref;
   const originalTransaction=ref.transaction;
   ref.transaction=async update=>{
    transactions++;
    if(transactions===1)return originalTransaction(update);
    // Firebase can have discarded the local cache after its first transaction.
    const initial=update(null);
    if(initial===undefined)return {committed:false};
    releaseReachedServer=true;
    if(replacement)h.data.workerHealth.inboundEmailLease={lease:'another-worker',until:Date.now()+120000};
    return originalTransaction(update);
   };
   return ref;
  };
  class Mailbox{constructor(){this.mailbox={exists:0,uidValidity:42n};}on(){}async connect(){}async logout(){}close(){}async getMailboxLock(){return{release(){}};}}
  h.mocks.imapflow={ImapFlow:Mailbox};
  assert.equal((await h.load('lib/email/mailbox.ts').syncInboundMailbox()).busy,false);
  assert.equal(releaseReachedServer,true);
  if(replacement)assert.equal(h.data.workerHealth.inboundEmailLease.lease,'another-worker');
  else assert.deepEqual(h.data.workerHealth.inboundEmailLease,{lease:'',until:0});
 }
}));

test('incoming ticket updates survive an initially empty transaction cache and remain idempotent',async()=>{
 const h=harness({tickets:{original:ticket}}),db=h.mocks['@/lib/firebase-admin'].adminDb,originalRef=db.ref;
 let reachedServer=0;
 db.ref=path=>{
  const ref=originalRef(path);if(path!=='tickets/original')return ref;
  const transaction=ref.transaction;
  ref.transaction=async fn=>{
   if(fn(null)===undefined)return {committed:false,snapshot:{exists:()=>false,val:()=>null}};
   reachedServer++;return transaction(fn);
  };return ref;
 };
 const inbound=h.load('lib/email/inbound.ts'),mail=incoming({subject:'Re: [AX:original] Supplier next steps'});
 assert.equal((await inbound.ingestSupportEmail(mail,[])).status,'synced');
 assert.equal(reachedServer,1);assert.equal(Object.keys(h.data.tickets.original.messages).length,1);
 assert.equal((await inbound.ingestSupportEmail(mail,[])).status,'duplicate');
 assert.equal(Object.keys(h.data.tickets.original.messages).length,1);
});

test('a ticket removed during incoming delivery never produces a false successful sync',async()=>{
 const h=harness({emailThreadIndex:{},tickets:{original:ticket}}),db=h.mocks['@/lib/firebase-admin'].adminDb,originalRef=db.ref;
 db.ref=path=>{
  const ref=originalRef(path);if(path==='tickets/original')ref.transaction=async fn=>{delete h.data.tickets.original;const value=fn(null);return{committed:value!==undefined,snapshot:{exists:()=>false,val:()=>null}};};return ref;
 };
 const result=await h.load('lib/email/inbound.ts').ingestSupportEmail(incoming({subject:'Re: [AX:original] Supplier next steps'}),[]);
 assert.equal(result.status,'sender-mismatch');assert.equal(h.data.tickets.original,undefined);assert.equal(h.data.emailInboundEvents,undefined);
});

test('receiver-added Hostinger authentication accepts its .io receiving servers without trusting lookalike or lower headers',()=>{
 const previous=process.env.IMAP_AUTH_SERVER_SUFFIX;delete process.env.IMAP_AUTH_SERVER_SUFFIX;
 try{
  const {authenticatedInbound:verify}=harness().load('lib/email/mailbox.ts');
  const line=s=>({key:'authentication-results',line:'Authentication-Results: '+s});
  assert.equal(verify([line('de-fra-smtpin2.hostinger.io; dkim=pass header.d=gmail.com; dmarc=pass header.from=gmail.com')],'sender@gmail.com'),true);
  assert.equal(verify([line('de-fra-smtpin2.hostinger.io; dmarc=fail; dkim=fail')],'sender@gmail.com'),false);
  for(const server of ['evilhostinger.io','mx.hostinger.io.evil.test'])assert.equal(verify([line(server+'; dmarc=pass')],'sender@gmail.com'),false);
  assert.equal(verify([line('untrusted.test; dmarc=pass'),line('mx.hostinger.io; dmarc=pass')],'sender@gmail.com'),false);
  process.env.IMAP_AUTH_SERVER_SUFFIX='custom.example';assert.equal(verify([line('mx.hostinger.io; dmarc=pass')],'sender@gmail.com'),false);
 }finally{if(previous===undefined)delete process.env.IMAP_AUTH_SERVER_SUFFIX;else process.env.IMAP_AUTH_SERVER_SUFFIX=previous;}
});
