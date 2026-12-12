import { createHash } from 'node:crypto';
import { adminAuth, adminDb } from './firebase-admin';
import { ACCOUNT_COOKIE, accountStatusBlocked } from './auronix-account-policy';
export const REMEMBERED_PREFIX='__Secure-snuze_account_';
export function rememberedCookieName(uid:string){return REMEMBERED_PREFIX+createHash('sha256').update(uid).digest('hex').slice(0,20);}
export function accountCookieEntries(request:Request){
 const entries:(readonly [string,string])[]=[];let bytes=0;
 for(const part of (request.headers.get('cookie')||'').split(';')){const [name,...rest]=part.trim().split('=');const value=rest.join('=');if(name!==ACCOUNT_COOKIE&&!/^__Secure-snuze_account_[a-f0-9]{20}$/.test(name))continue;if(!value||value.length>8192||!/^[A-Za-z0-9_.-]+$/.test(value)||bytes+value.length>20000)continue;entries.push([name,value]);bytes+=value.length;if(entries.length>=6)break;}return entries;
}
export async function rememberedAccountSessions(request:Request){
 const seen=new Set<string>(),out:{user:{id:string;email:string;emailVerified:true};cookie:string}[]=[];
 for(const [name,cookie] of accountCookieEntries(request)){
  try{const decoded=await adminAuth.verifySessionCookie(cookie,true);if(name!==ACCOUNT_COOKIE&&name!==rememberedCookieName(decoded.uid))continue;if(seen.has(decoded.uid))continue;
   const [u,p]=await Promise.all([adminAuth.getUser(decoded.uid),adminDb.ref(`users/${decoded.uid}`).get()]);
   if(!u.email||!u.emailVerified||accountStatusBlocked(p.val(),u.disabled))continue;
   out.push({user:{id:u.uid,email:u.email,emailVerified:true},cookie});seen.add(u.uid);
  }catch{}if(out.length>=5)break;
 }return out;
}
export function sharedIdentityCookieOptions(request:Request){return {httpOnly:true,secure:true,sameSite:'lax' as const,path:'/',...(['auronixcommerce.com','www.auronixcommerce.com'].includes(new URL(request.url).hostname)?{domain:'.auronixcommerce.com'}:{})};}
