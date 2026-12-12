import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { ACCOUNT_COOKIE, ACCOUNT_SESSION_SECONDS } from '@/lib/auronix-account-policy';
import { rememberedAccountSessions, sharedIdentityCookieOptions } from '@/lib/snuzeiiii-account-sessions';
import { hash, randomSecret, validAuthorization, SNUZE_CALLBACK } from '@/lib/snuzeiiii-authorization';
export const runtime='nodejs';export const dynamic='force-dynamic';
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'}});
export async function POST(request:Request){
 if(request.headers.get('origin')!=='https://snuzeiiii.auronixcommerce.com')return reply({error:'Approve access from Snuzeiiii.'},403);
 if(!request.headers.get('content-type')?.includes('application/json'))return reply({error:'Invalid request.'},415);
 try{const raw=await request.text();if(raw.length>4096)return reply({error:'Request too large.'},413);const body=JSON.parse(raw);
 if(!validAuthorization(body))return reply({error:'This sign-in request is invalid. Start again from Auronix.'},400);
 const selected=(await rememberedAccountSessions(request)).find(x=>x.user.id===body.accountId);if(!selected)return reply({error:'Sign in to a verified Snuzeiiii account first.'},401);
 const now=Date.now(),bucket=Math.floor(now/600000),rate=await adminDb.ref(`securityRateLimits/snuze-authorize/${bucket}/${hash(selected.user.id)}`).transaction(v=>({count:Number(v?.count||0)+1,expiresAt:now+1200000}));
 if(Number(rate.snapshot.val()?.count)>20)return reply({error:'Too many sign-in requests. Please wait.'},429);
 const code=randomSecret();await adminDb.ref('snuzeAuthorizationCodes/'+hash(code)).set({uid:selected.user.id,emailHash:hash(selected.user.email),issuedAt:now,clientId:body.clientId,redirectUri:body.redirectUri,scope:'email',stateHash:hash(body.state),challenge:body.challenge,expiresAt:now+120000,consumed:false});
 const url=new URL(SNUZE_CALLBACK);url.searchParams.set('code',code);url.searchParams.set('state',body.state);
 const response=reply({redirect:url.href});response.cookies.set(ACCOUNT_COOKIE,selected.cookie,{...sharedIdentityCookieOptions(request),maxAge:ACCOUNT_SESSION_SECONDS});return response;
 }catch{return reply({error:'Access could not be authorized. Please try again.'},503);}
}
