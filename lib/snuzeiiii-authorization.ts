import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { accountApplicationPath } from './auronix-account-policy';
export const SNUZE_CLIENT='auronix-commerce';
export const SNUZE_CALLBACK='https://auronixcommerce.com/account/callback';
export const SNUZE_FLOW_COOKIE='__Host-snuze_authorization';
export const hash=(text:string)=>createHash('sha256').update(text).digest('base64url');
export const randomSecret=()=>randomBytes(32).toString('base64url');
export const secureEqual=(a:unknown,b:unknown)=>typeof a==='string'&&typeof b==='string'&&Buffer.byteLength(a)===Buffer.byteLength(b)&&a.length<=2048&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
export function validAuthorization(body:any){return body?.clientId===SNUZE_CLIENT&&body?.redirectUri===SNUZE_CALLBACK&&body?.scope==='email'&&/^[A-Za-z0-9_-]{43}$/.test(body?.challenge||'')&&/^[A-Za-z0-9_-]{43}$/.test(body?.state||'');}
export function makeAuthorization(next:unknown){
 const state=randomSecret(),verifier=randomSecret();const flow={state,verifier,next:accountApplicationPath(next),expiresAt:Date.now()+10*60000};
 const url=new URL('https://snuzeiiii.auronixcommerce.com/authorize');
 for(const [k,v] of Object.entries({client_id:SNUZE_CLIENT,redirect_uri:SNUZE_CALLBACK,response_type:'code',scope:'email',state,code_challenge:hash(verifier),code_challenge_method:'S256'}))url.searchParams.set(k,v);
 return {url:url.href,cookie:Buffer.from(JSON.stringify(flow)).toString('base64url')};
}
export function readAuthorization(request:Request){try{const raw=request.headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(SNUZE_FLOW_COOKIE+'='))?.slice(SNUZE_FLOW_COOKIE.length+1);if(!raw||raw.length>4096)return null;const f=JSON.parse(Buffer.from(raw,'base64url').toString());if(!/^[A-Za-z0-9_-]{43}$/.test(f.state)||!/^[A-Za-z0-9_-]{43}$/.test(f.verifier)||f.expiresAt<Date.now()||f.expiresAt>Date.now()+11*60000||accountApplicationPath(f.next)!==f.next)return null;return f;}catch{return null;}}
export function redeemableAuthorization(value:any,flow:any,now=Date.now()){
 return !!value&&!value.consumed&&value.expiresAt>now&&value.clientId===SNUZE_CLIENT&&value.redirectUri===SNUZE_CALLBACK&&value.scope==='email'&&secureEqual(value.stateHash,hash(flow.state))&&secureEqual(value.challenge,hash(flow.verifier));
}
