import { NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { ACCOUNT_COOKIE, ACCOUNT_SESSION_SECONDS, accountStatusBlocked, recentAccountAuthentication, trustedAccountOrigin } from '@/lib/auronix-account-policy';
import { accountFromCookie } from '@/lib/auronix-account';
import { protectPublicRequest, publicRequestErrorResponse } from '@/lib/server-protection';
import { rememberedCookieName, accountCookieEntries, sharedIdentityCookieOptions } from '@/lib/snuzeiiii-account-sessions';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'}});
const ownOrigin=trustedAccountOrigin;
const cookieOptions=sharedIdentityCookieOptions;
export async function GET(request:Request){return reply({user:await accountFromCookie(request)});}
export async function POST(request:Request){
 if(!ownOrigin(request))return reply({error:'Submit sign-in from Snuzeiiii.'},403);
 if(!request.headers.get('content-type')?.includes('application/json'))return reply({error:'Invalid request.'},415);
 try{const raw=await request.text();if(raw.length>14000)return reply({error:'Request is too large.'},413);const body=JSON.parse(raw);await protectPublicRequest(request,'account-session',body,{limit:20,windowMs:15*60000});
 const token=typeof body.idToken==='string'?body.idToken:'';if(!token||token.length>8192)return reply({error:'Sign in again to continue.'},401);
 let decoded;try{decoded=await adminAuth.verifyIdToken(token,true);}catch{return reply({error:'Your sign-in expired. Sign in again.'},401);}
 if(!recentAccountAuthentication(decoded.auth_time))return reply({error:'Please sign in again to connect your Snuzeiiii account.',code:'recent_sign_in_required'},401);
 const [user,profile]=await Promise.all([adminAuth.getUser(decoded.uid),adminDb.ref(`users/${decoded.uid}`).get()]);
 if(accountStatusBlocked(profile.val(),user.disabled))return reply({error:'Account access is unavailable. Contact support.'},403);
 if(!user.emailVerified||!user.email)return reply({error:'Verify your email before connecting your Snuzeiiii account.',code:'email_verification_required'},403);
 const cookie=await adminAuth.createSessionCookie(token,{expiresIn:ACCOUNT_SESSION_SECONDS*1000});const response=reply({user:{id:user.uid,email:user.email,name:user.displayName||'',emailVerified:true}});
 response.cookies.set(ACCOUNT_COOKIE,cookie,{...cookieOptions(request),maxAge:ACCOUNT_SESSION_SECONDS});
 const remembered=rememberedCookieName(user.uid);const old=accountCookieEntries(request).filter(([name])=>name!==ACCOUNT_COOKIE&&name!==remembered);
 for(const [name] of old.slice(4))response.cookies.set(name,'',{...cookieOptions(request),maxAge:0});
 response.cookies.set(remembered,cookie,{...cookieOptions(request),maxAge:ACCOUNT_SESSION_SECONDS});return response;
 }catch(error){const blocked=publicRequestErrorResponse(error);return reply(blocked?.body||{error:'Account sign-in is temporarily unavailable.'},blocked?.status||503);}
}
export async function DELETE(request:Request){if(!ownOrigin(request))return reply({error:'Submit sign-out from Snuzeiiii.'},403);const response=reply({success:true});const active=accountCookieEntries(request).find(([name])=>name===ACCOUNT_COOKIE)?.[1];for(const [name,value] of accountCookieEntries(request)){if(name===ACCOUNT_COOKIE||value===active)response.cookies.set(name,'',{...cookieOptions(request),maxAge:0});}return response;}
