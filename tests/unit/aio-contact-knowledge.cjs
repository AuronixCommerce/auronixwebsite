const { test } = require('node:test');
const assert = require('node:assert/strict');
const { harness } = require('../helpers/route-harness.cjs');
const h = harness();
const contact = h.load('lib/aio/contact-knowledge.ts');

test('contact directory rejects unsupported email and routing without altering grounded answers', () => {
  assert.equal(contact.hasUnverifiedAuronixMailbox('Business@AuronixCommerce.com'), false);
  assert.equal(contact.hasUnverifiedAuronixMailbox('[support](mailto:support@auronixcommerce.com)'), true);
  assert.equal(contact.hasUnverifiedAuronixMailbox('h@staff.auronixcommerce.com'), true);
  const answer = contact.groundContactReply('Email support@auronixcommerce.com; our team will forward it to the appropriate person.');
  assert.doesNotMatch(answer, /support@auronixcommerce\.com/);
  assert.match(answer, /business@auronixcommerce\.com/);
  assert.match(answer, /support\/contact/);
  assert.match(answer, /full name or role/);
  assert.match(contact.groundContactReply('The team will forward it to the appropriate person.'), /cannot confirm routing/);
  assert.equal(contact.groundContactReply('Contact business@auronixcommerce.com.'), 'Contact business@auronixcommerce.com.');
  assert.equal(contact.shouldGroundContactAdvice('How can I contact h?'), true);
  assert.equal(contact.shouldGroundContactAdvice('What is your email?'), true);
  assert.equal(contact.shouldGroundContactAdvice('How do I verify my email?'), false);
  assert.equal(contact.shouldGroundContactAdvice('Write a recipe'), false);
});

test('approved public knowledge includes the correct routes and mailbox', () => {
  const records = h.load('lib/aio/retrieval.ts').getStaticAioKnowledge();
  assert.match(records.find(r=>r.route==='/contact').content,/business@auronixcommerce\.com/);
  assert.match(records.find(r=>r.route==='/support').content,/support\/contact/);
});

test('the public chat withholds an invented mailbox before emitting any answer token', async () => {
  const s = harness({ settings: { ai: { enabled: true, aioEnabled: true, knowledgeEnabled: true, customerActionsEnabled: false } } });
  let provided;
  s.mocks['@/lib/ai-premade-memory']={findPremadeAnswer:()=>{throw Error('Contact advice must not use stale canned answer');}};
  s.mocks['@/lib/server-maintenance-context']={getMaintenanceContext:async()=>null};
  s.mocks['@/lib/aio/observability']={writeAioLog:async()=>{}};
  s.mocks['@/lib/aio/provider']={isAioConfigured:()=>true,AioProviderError:class extends Error{},createAioProvider:()=>({name:'test',async *stream(request){provided=request;for(const token of ['Contact support@','auronixcommerce.com. We will forward it to the appropriate person.'])yield {token,info:{provider:'test',model:'test',usedFallback:false},finishReason:'stop'};}})};
  const route=s.load('app/api/aio/chat/route.ts');
  const response=await route.POST(new Request('http://localhost/api/aio/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({conversationId:'contact-test-123',pathname:'/aio/chat',messages:[{role:'user',content:'What is the email address for h at Auronix?'}],preferences:{saveHistory:false,model:'aio-2-fast'}})}));
  assert.equal(response.status,200);
  const output=await response.text();
  assert.match(provided.messages[0].content,/VERIFIED PUBLIC CONTACT DIRECTORY/);
  assert.match(provided.messages[0].content,/ask for clarification/);
  assert.doesNotMatch(output,/support@auronixcommerce\.com|"token":"Contact support@/);
  assert.match(output,/business@auronixcommerce\.com/);
  assert.match(output,/full name or role/);
  assert.match(output,/message_complete/);
});

test('older copied replies retain the original and receive a separate correction', () => {
  const legacy='Email support@auronixcommerce.com.';
  const notice=contact.contactCopyNotice(legacy);
  assert.match(notice,/unverified Auronix email address/);
  assert.match(notice,/business@auronixcommerce\.com/);
  assert.equal(contact.contactCopyNotice('Email business@auronixcommerce.com.'),'');
  const t=harness();
  delete t.mocks['@/lib/documents/transcript-mail'];
  const transcript=t.load('lib/documents/transcript-mail.ts');
  const messages=[{role:'assistant',content:legacy}];
  for(const text of [transcript.transcriptMarkdown(messages),transcript.transcriptPlainText(messages),transcript.buildTranscriptEmail(messages,'https://example.test')]){
    assert.match(text,/Contact information note/);
    assert.match(text,/support@auronixcommerce\.com/);
    assert.match(text,/business@auronixcommerce\.com/);
  }
});
