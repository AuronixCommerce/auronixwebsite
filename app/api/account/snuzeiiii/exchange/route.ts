import { NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { accountStatusBlocked } from '@/lib/auronix-account-policy';
import { hash, readAuthorization, redeemableAuthorization, secureEqual, SNUZE_FLOW_COOKIE } from '@/lib/snuzeiiii-authorization';
export const runtime='nodejs';export const dynamic='force-dynamic';
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex','Referrer-Policy':'no-referrer'}});
export async function POST(request:Request){
 if(request.headers.get('origin')!==new URL(request.url).origin)return reply({error:'Continue from Auronix.'},403);
 if(!request.headers.get('content-type')?.includes('application/json'))return reply({error:'Invalid request.'},415);
 try{const raw=await request.text();if(raw.length>2048)return reply({error:'Invalid request.'},413);const body=JSON.parse(raw),flow=readAuthorization(request);
 if(!flow||!secureEqual(flow.state,body.state)||!/^[A-Za-z0-9_-]{43}$/.test(body.code||''))return reply({error:'This sign-in request expired. Start again.'},401);
 const ref=adminDb.ref('snuzeAuthorizationCodes/'+hash(body.code));
 const result=await ref.transaction(value=>redeemableAuthorization(value,flow)?{...value,consumed:true}:undefined);
 if(!result.committed)return reply({error:'This authorization has expired or was already used. Start again.'},401);
 const record=result.snapshot.val();await ref.remove();const [u,p]=await Promise.all([adminAuth.getUser(record.uid),adminDb.ref(`users/${record.uid}`).get()]);
 if(!u.emailVerified||!u.email||hash(u.email)!==record.emailHash||new Date(u.tokensValidAfterTime||0).getTime()>record.issuedAt||accountStatusBlocked(p.val(),u.disabled))return reply({error:'A verified, active account is required.'},403);
 // Existing identity only. Service roles and approval records are never changed.
 const token=await adminAuth.createCustomToken(u.uid);const r=reply({token,next:flow.next,user:{id:u.uid,email:u.email,emailVerified:true}});r.cookies.set(SNUZE_FLOW_COOKIE,'',{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:0});return r;
 }catch{return reply({error:'Sign-in could not finish. Start again.'},503);}
}
