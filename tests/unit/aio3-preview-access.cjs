const {test}=require('node:test'),assert=require('node:assert/strict');
const {generateKeyPairSync,publicEncrypt,scryptSync,randomBytes,constants}=require('node:crypto');
const {harness}=require('../helpers/route-harness.cjs');
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048,privateKeyEncoding:{type:'pkcs8',format:'pem'},publicKeyEncoding:{type:'spki',format:'pem'}});
const fixturePassword='fixture-passphrase-only';
const salt=randomBytes(16),hash=scryptSync(fixturePassword,salt,64);
const encrypted=publicEncrypt({key:publicKey,padding:constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256',oaepLabel:Buffer.from('auronix-aio3-preview-v1')},Buffer.from(JSON.stringify({s:salt.toString('base64'),h:hash.toString('base64')}))).toString('base64');
async function withKey(fn){const previous=process.env.FIREBASE_ADMIN_PRIVATE_KEY;process.env.FIREBASE_ADMIN_PRIVATE_KEY=privateKey;try{return await fn();}finally{if(previous===undefined)delete process.env.FIREBASE_ADMIN_PRIVATE_KEY;else process.env.FIREBASE_ADMIN_PRIVATE_KEY=previous;}}
function setup({launched=false,enabled=true,publicEnabled=true}={}){
 const h=harness({settings:{ai:{enabled,publicChatEnabled:publicEnabled}}});let calls=0;
 h.mocks['./preview-password.json']={__esModule:true,default:{version:'fixture-version',ciphertexts:[encrypted]}};
 h.mocks['./launch']={aioThreeLaunched:()=>launched};h.mocks['@/lib/aio/launch']={aioThreeLaunched:()=>launched};
 h.mocks['@/lib/server-maintenance-context']={getMaintenanceContext:async()=>null};h.mocks['@/lib/ai-premade-memory']={findPremadeAnswer:()=>null};
 h.mocks['@/lib/aio/observability']={writeAioLog:async()=>{}};h.mocks['@/lib/aio/history']={saveAuthenticatedAioTurn:async()=>{throw Error('Preview must not save history');}};
 h.mocks['@/lib/aio/provider']={isAioConfigured:()=>true,AioProviderError:class extends Error{},createAioProvider:options=>({name:'test',async *stream(){calls++;yield{token:'A preview answer.',info:{provider:'test',model:options.model,usedFallback:false}};}})};
 return{h,calls:()=>calls,access:()=>h.load('lib/aio/preview-access.ts')};
}
function request(path,body,headers={}){return new Request('https://auronix.test'+path,{method:'POST',headers:{origin:'https://auronix.test','content-type':'application/json',...headers},body:JSON.stringify(body)});}
const chatBody={model:'aio-3',conversationId:'public-preview-fixture',messages:[{role:'user',content:'Explain a useful idea.'}],webSearch:false};
test('encrypted verifier accepts the fixture password, rejects other values and fails closed without its runtime key',()=>withKey(async()=>{
 const {access}=setup(),api=access();assert.equal(api.previewPasswordConfigured(),true);assert.equal(await api.checkPreviewPassword(fixturePassword),true);assert.equal(await api.checkPreviewPassword('wrong-value'),false);assert.equal(await api.checkPreviewPassword('x'.repeat(129)),false);delete process.env.FIREBASE_ADMIN_PRIVATE_KEY;assert.equal(api.previewPasswordConfigured(),false);
}));
test('preview grants are scoped, expire and reject modified or oversized cookie values',()=>withKey(async()=>{
 const {access}=setup(),api=access(),now=Date.now(),grant=api.createPreviewGrant(now);assert.equal(api.verifyPreviewGrant(grant.value,now),true);assert.equal(api.verifyPreviewGrant(grant.value,grant.expiresAt+1),false);assert.equal(api.verifyPreviewGrant(grant.value+'x',now),false);assert.equal(api.verifyPreviewGrant('x'.repeat(2049),now),false);assert.equal(api.verifyPreviewGrant(api.createPreviewGrant(now+api.AIO_PREVIEW_TTL).value,now),false);assert.equal(api.verifyPreviewGrant('pretend.admin.session'),false);
}));
test('password login sets only a secure HttpOnly preview cookie and rejects cross-origin requests',()=>withKey(async()=>{
 const {h}=setup(),route=h.load('app/api/aio3/preview/route.ts');const response=await route.POST(request('/api/aio3/preview',{password:fixturePassword}));assert.equal(response.status,200);const cookie=response.headers.get('set-cookie');assert.match(cookie,/__Host-auronix_aio3_preview=/);assert.match(cookie,/HttpOnly/);assert.match(cookie,/Secure/);assert.match(cookie,/SameSite=strict/i);assert.doesNotMatch(cookie,/auronix_admin_session/);assert.equal(response.headers.get('cache-control'),'private, no-store');assert.equal((await route.POST(request('/api/aio3/preview',{password:fixturePassword},{origin:'https://attacker.test'}))).status,403);assert.equal((await route.POST(request('/api/aio3/preview',{password:'wrong'}))).status,401);
}));
test('password attempts retain the real public rate limit',()=>withKey(async()=>{
 const {h}=setup();h.mocks['@/lib/server-protection']=h.load('lib/server-protection.ts');const route=h.load('app/api/aio3/preview/route.ts');for(let i=0;i<5;i++)assert.equal((await route.POST(request('/api/aio3/preview',{password:'wrong'},{'user-agent':'different-'+i,'cf-connecting-ip':'fake-'+i,'x-vercel-forwarded-for':'203.0.113.10'}))).status,401);assert.equal((await route.POST(request('/api/aio3/preview',{password:fixturePassword},{'user-agent':'another-agent','cf-connecting-ip':'another-ip','x-vercel-forwarded-for':'203.0.113.10'}))).status,429);
}));
test('early access requires a valid grant, pins AIO 3 and does not grant administrator access',()=>withKey(async()=>{
 const {h,access,calls}=setup();const api=access(),route=h.load('app/api/aio3/preview/chat/route.ts');assert.equal((await route.POST(request('/api/aio3/preview/chat',chatBody))).status,403);assert.equal((await route.POST(request('/api/aio3/preview/chat',chatBody,{cookie:api.AIO_PREVIEW_COOKIE+'=forged'}))).status,403);
 const cookie=api.AIO_PREVIEW_COOKIE+'='+api.createPreviewGrant().value;const response=await route.POST(request('/api/aio3/preview/chat',{...chatBody,model:'aio-one'},{cookie}));assert.equal(response.status,200);const text=await response.text();assert.match(text,/openai\/gpt-oss-120b/);assert.match(text,/A preview answer/);assert.equal(calls(),1);h.setAdmin(false);const admin=await h.load('app/api/admin/aio3/route.ts').GET(new Request('https://auronix.test/api/admin/aio3',{headers:{cookie}}));assert.equal(admin.status,401);
}));
test('public launch automatically permits AIO 3 while public and global kill switches remain effective',()=>withKey(async()=>{
 for(const settings of [{launched:true},{launched:true,publicEnabled:false},{launched:true,enabled:false}]){const {h,calls}=setup(settings);const response=await h.load('app/api/aio3/preview/chat/route.ts').POST(request('/api/aio3/preview/chat',chatBody));assert.equal(response.status,200);const text=await response.text();if(settings.publicEnabled===false||settings.enabled===false){assert.match(text,/temporarily unavailable/);assert.equal(calls(),0);}else{assert.match(text,/A preview answer/);assert.equal(calls(),1);}}
}));
test('launched chat model controls run the real Fast profile and preserve preview isolation',()=>withKey(async()=>{
 const {h,calls}=setup({launched:true});
 const response=await h.load('app/api/aio3/preview/chat/route.ts').POST(request('/api/aio3/preview/chat',{...chatBody,model:'aio-2-fast',replyLength:'brief'}));
 assert.equal(response.status,200);const text=await response.text();assert.match(text,/openai\/gpt-oss-20b/);assert.match(text,/A preview answer/);assert.equal(calls(),1);
 assert.equal(response.headers.get('cache-control'),'private, no-store');h.setAdmin(false);assert.equal((await h.load('app/api/admin/aio3/route.ts').GET(new Request('https://auronix.test/api/admin/aio3'))).status,401);
}));
test('launched public model controls reject retired and arbitrary models without inference',()=>withKey(async()=>{
 for(const model of ['aio-one','arbitrary/model']){const {h,calls}=setup({launched:true});const response=await h.load('app/api/aio3/preview/chat/route.ts').POST(request('/api/aio3/preview/chat',{...chatBody,model}));assert.equal(response.status,400);assert.equal(calls(),0);}
}));
