import { NextResponse } from 'next/server';
import { rememberedAccountSessions } from '@/lib/snuzeiiii-account-sessions';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(request:Request){try{return NextResponse.json({accounts:(await rememberedAccountSessions(request)).map(x=>x.user)},{headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'}});}catch{return NextResponse.json({error:'Accounts could not load.'},{status:503,headers:{'Cache-Control':'no-store'}});}}
