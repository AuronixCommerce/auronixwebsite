import worker from './worker.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {generateKeyPairSync,sign} from 'node:crypto'
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048})
const jwk={...publicKey.export({format:'jwk'}),kid:'test'}
const iss='https://oidc.vercel.com/auronix-commerce-team'
const jwks_uri=iss+'/.well-known/jwks'
globalThis.fetch=async url=>Response.json(url===jwks_uri?{keys:[jwk]}:{iss,issuer:iss,jwks_uri})
const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
const now=Date.now()/1000
function token(extra={}){
 const input=enc({kid:'test',alg:'RS256'})+'.'+enc({iss,iat:now,exp:now+300,environment:'production',owner_id:'team_0Zs45oOFywCPdBQeNZrdif7g',project_id:'prj_v4fJiaXv2BNlMMBwaotfpeREzYAi',sub:'owner:auronix-commerce-team:project:auronixwebsite:environment:production',aud:'https://vercel.com/auronix-commerce-team',...extra})
 return input+'.'+sign('RSA-SHA256',Buffer.from(input),privateKey).toString('base64url')
}
const map=new Map()
const env={DOCUMENTS:{put:async(k,d,m)=>{const bytes=await new Response(d).arrayBuffer();const row={body:bytes,size:bytes.byteLength,...m};map.set(k,row);return row},get:k=>map.get(k),delete:k=>map.delete(k)}}
const key='supplier-submissions/abc/test.pdf'
const send=(t,method='GET',name=key)=>worker.fetch(new Request('https://example.org/v1/object',{method,headers:{authorization:'Bearer '+t,'x-object-key':name,'content-type':'application/pdf','content-length':'4'},body:method==='PUT'?'test':null}),env)
test('only valid production project identities can read and write',async()=>{
 for(const t of ['',token()+'bad',token({iss:'https://example.org'}),token({aud:'other'}),token({exp:now-100}),token({environment:'preview'}),token({project_id:'other'}),token({owner_id:'other'})]){
 assert.equal((await send(t,'PUT')).status,401)
 }
 assert.equal(map.size,0)
})
test('no bucket listing or out-of-scope keys',async()=>{
 for(const k of ['','other/a/b','seller-documents/../secret','supplier-submissions/user//file'])assert.equal((await send(token(),'GET',k)).status,400)
 assert.equal((await send(token(),'POST')).status,405)
})
test('upload, read and delete a private document',async()=>{
 const t=token()
 assert.equal((await send(t,'PUT')).status,204)
 const r=await send(t);assert.equal(r.headers.get('cache-control'),'private, no-store')
 assert.equal(r.headers.get('content-type'),'application/pdf')
 assert.equal(await r.text(),'test')
 assert.equal((await send(t,'DELETE')).status,204)
 assert.equal((await send(t)).status,404)
})
