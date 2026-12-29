// This Worker has one private bucket binding, no list endpoint and no anonymous reads.
const team='auronix-commerce-team', project='auronixwebsite'
const base='https://oidc.vercel.com'
const issuers=new Set([base,base+'/'+team])
const cache=new Map()
const decoder=new TextDecoder()
function decode(s){
 if(!s || !/^[A-Za-z0-9_-]+$/.test(s)) throw Error('encoding')
 return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
}
async function getJSON(url){
 const r=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(4000)})
 if(!r.ok)throw Error('issuer')
 return r.json()
}
async function findKey(iss,kid){
 let record=cache.get(iss)
 if(!record||record.until<Date.now()){
  const config=await getJSON(iss+'/.well-known/openid-configuration').catch(()=>{throw Error('issuer')})
  if(config.issuer!==iss||new URL(config.jwks_uri).origin!==base)throw Error('issuer')
  const {keys}=await getJSON(config.jwks_uri).catch(()=>{throw Error('issuer')})
  record={keys,until:Date.now()+300000}
  cache.set(iss,record)
 }
 const jwk=record.keys.find(k=>k.kid===kid && k.kty==='RSA' && (!k.use||k.use==='sig')&&(!k.alg||k.alg==='RS256'))
 if(!jwk)throw Error('key')
 return crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify'])
}
async function authorized(header){
 if(!header?.startsWith('Bearer ')||header.length>12000)return false
 const parts=header.slice(7).split('.')
 if(parts.length!==3)return false
 const [a,b,s]=parts, meta=JSON.parse(decoder.decode(decode(a))), claims=JSON.parse(decoder.decode(decode(b)))
 const now=Date.now()/1000
 if(meta.alg!=='RS256'||!meta.kid||meta.crit||!issuers.has(claims.iss)||
   claims.sub!=='owner:'+team+':project:'+project+':environment:production'||
   claims.aud!=='https://vercel.com/'+team||claims.environment!=='production'||
   claims.owner_id!=='team_0Zs45oOFywCPdBQeNZrdif7g'||claims.project_id!=='prj_v4fJiaXv2BNlMMBwaotfpeREzYAi'||
   !Number.isFinite(claims.exp)||claims.exp<=now||!Number.isFinite(claims.iat)||claims.iat>now+30||
   (claims.nbf!=null&&(!Number.isFinite(claims.nbf)||claims.nbf>now+30)))return false
 return crypto.subtle.verify('RSASSA-PKCS1-v1_5',await findKey(claims.iss,meta.kid),decode(s),new TextEncoder().encode(a+'.'+b))
}
const headers={'cache-control':'private, no-store','x-content-type-options':'nosniff','content-type':'application/octet-stream','content-disposition':'attachment'}
const empty=status=>new Response(null,{status,headers})
const directories=new Set(['seller-documents','seller-catalogs','seller-product-images','supplier-submissions','partner-deal-rooms','knowledge-documents','storage-checks'])
export default {
 async fetch(req,env){
  try { if(!await authorized(req.headers.get('authorization')))return empty(401) } catch(error){return empty(error.message==='issuer'?503:401)}
  const url=new URL(req.url)
  if(url.pathname!=='/v1/object'||url.search)return empty(404)
  const key=req.headers.get('x-object-key')||'', segments=key.split('/')
  if(key.length>800||segments.length<3||!directories.has(segments[0])||segments.some(s=>!s||s==='.'||s==='..'||!/^[A-Za-z0-9_@.+-]+$/.test(s)))return empty(400)
  try{
   if(req.method==='PUT'){
    const size=Number(req.headers.get('content-length'))
    if(!req.body||!Number.isSafeInteger(size)||size<1||size>25*1024*1024)return empty(413)
    const raw=(req.headers.get('content-type')||'').split(';')[0]
    const contentType=/^(image\/(jpeg|webp|png)|text\/csv|application\/[\w.+-]+)$/.test(raw)?raw:headers['content-type']
    const saved=await env.DOCUMENTS.put(key,req.body,{httpMetadata:{contentType}})
    return empty(saved&&saved.size===size?204:502)
   }
   if(req.method==='GET'){
    const item=await env.DOCUMENTS.get(key)
    if(!item)return empty(404)
    return new Response(item.body,{headers:{...headers,'content-length':String(item.size),'content-type':item.httpMetadata?.contentType||headers['content-type']}})
   }
   if(req.method==='DELETE'){await env.DOCUMENTS.delete(key);return empty(204)}
   return empty(405)
  }catch{return empty(503)}
 }
}
