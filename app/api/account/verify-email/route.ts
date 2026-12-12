import { NextResponse } from 'next/server';
import { adminAuth } from '@/lib/firebase-admin';
import { sendNotificationMail } from '@/lib/server-mail';
import { protectPublicRequest, publicRequestErrorResponse } from '@/lib/server-protection';
import { trustedAccountOrigin } from '@/lib/auronix-account-policy';
export const runtime='nodejs';
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function POST(request:Request){
 if(!trustedAccountOrigin(request))return reply({error:'Submit this request from Snuzeiiii.'},403);
 if(!request.headers.get('content-type')?.includes('application/json'))return reply({error:'Invalid request.'},415);
 try{const raw=await request.text();if(raw.length>12000)return reply({error:'Request too large.'},413);const body=JSON.parse(raw);await protectPublicRequest(request,'account-verification-email',body,{limit:5,windowMs:30*60000});
 const token=request.headers.get('authorization')?.match(/^Bearer ([A-Za-z0-9_.-]{1,8192})$/)?.[1];if(!token)return reply({error:'Sign in to verify your email.'},401);
 const decoded=await adminAuth.verifyIdToken(token,true);const user=await adminAuth.getUser(decoded.uid);if(!user.email||user.disabled)return reply({error:'Account is unavailable.'},403);if(user.emailVerified)return reply({success:true,verified:true});
 const generated=new URL(await adminAuth.generateEmailVerificationLink(user.email));const code=generated.searchParams.get('oobCode');if(!code)throw Error('Verification unavailable');
 const local=request.headers.get('origin')===new URL(request.url).origin&&body.accountBrand==='auronix';const brand=local?'Auronix':'Snuzeiiii';let url=(local?'https://auronixcommerce.com':'https://snuzeiiii.auronixcommerce.com')+'/account/verify?code='+encodeURIComponent(code);if(!local&&typeof body.returnTo==='string'&&body.returnTo.length<2048){try{const back=new URL(body.returnTo);if(back.origin==='https://snuzeiiii.auronixcommerce.com'&&back.pathname==='/authorize'&&!back.username&&!back.password)url+='&returnTo='+encodeURIComponent(back.href);}catch{}}
 const result:any=await sendNotificationMail({to:user.email,subject:`Verify your ${brand} account`,expiresAt:Date.now()+55*60000,text:`Verify your email to use your ${brand} account.\n\n${url}\n\nIf you did not create this account, you can ignore this email.`,html:`<div style="font-family:Arial,sans-serif;max-width:580px;margin:auto;padding:32px;color:#14213d"><img src="https://auronixcommerce.com/snuzeiiii/mark.svg" width="44" height="44" alt=""><p>AURONIX COMMERCE LLC</p><h1>One account. More to explore.</h1><p>Verify your email to use your ${brand} account.</p><a href="${url}" style="display:inline-block;background:#385dff;color:white;padding:14px 20px;border-radius:9px;text-decoration:none">Verify email</a><p>If you did not create this account, ignore this email. Never share the verification link.</p></div>`});
 return reply({success:true,queued:!!result?.queued});
 }catch(error){const blocked=publicRequestErrorResponse(error);return reply(blocked?.body||{error:'Verification email could not be sent. Please try again.'},blocked?.status||503);}
}
