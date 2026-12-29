// Vercel build-only smoke check. No public health endpoint or persistent credentials.
import {randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
const project='prj_v4fJiaXv2BNlMMBwaotfpeREzYAi'
if(process.env.VERCEL_ENV==='production' && process.env.VERCEL_PROJECT_ID===project) {
 const token=process.env.VERCEL_OIDC_TOKEN_FILE?readFileSync(process.env.VERCEL_OIDC_TOKEN_FILE,'utf8').trim():process.env.VERCEL_OIDC_TOKEN
 if(!token) throw Error('Missing Vercel workload identity at build time')
 const key='storage-checks/build/'+randomUUID()+'.txt'
 const payload='Auronix storage check '+randomUUID()
 async function request(method,expected){
  const response=await fetch('https://auronix-private-documents.abdullahchohan5pansy.workers.dev/v1/object',{method,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000),headers:{authorization:'Bearer '+token,'x-object-key':key,'Content-Type':'application/octet-stream'},body:method==='PUT'?payload:undefined})
  if(response.status!==expected)throw new Error('Private storage check failed on '+method+' ('+response.status+')')
  return response
 }
 await request('PUT',204)
 try{
  const r=await request('GET',200)
  if(await r.text()!==payload)throw Error('Private storage round trip mismatch')
 }finally{await request('DELETE',204)}
 await request('GET',404)
 console.log('Auronix private R2 checks passed: upload, read, delete, missing object.')
}
