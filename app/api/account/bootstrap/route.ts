import { NextResponse } from 'next/server';
import { accountFromCookie } from '@/lib/auronix-account';
import { adminAuth } from '@/lib/firebase-admin';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'}});
export async function POST(request:Request){
 // This credential can only be obtained by the receiving Auronix app itself.
 if(request.headers.get('origin')!==new URL(request.url).origin)return reply({error:'Continue from Auronix.'},403);
 if(!request.headers.get('content-type')?.includes('application/json'))return reply({error:'Invalid request.'},415);
 try{
  const user=await accountFromCookie(request);
  if(!user)return reply({error:'Sign in with Snuzeiiii to continue.'},401);
  // Reuse the existing UID. Do not create profiles, set roles or approve services.
  const token=await adminAuth.createCustomToken(user.id);
  return reply({token,user:{id:user.id,email:user.email,emailVerified:true}});
 }catch{return reply({error:'Sign-in is temporarily unavailable.'},503);}
}
