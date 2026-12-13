import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { requireAdmin } from '@/lib/server-auth';
import { AIO_LOG_TTL, openAioLogContent } from '@/lib/aio/observability';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'};
const validId=/^[A-Za-z0-9_-]{8,160}$/;
const timeKey=(time:number)=>String(Math.floor(time));
function report(stage:string,error:unknown){
  const code=(error as {code?:unknown}|null)?.code;
  console.error('[AIO usage]',stage,typeof code==='string'?code:'unknown');
}
export async function GET(request: Request) {
  try { await requireAdmin(request); } catch(error) {
    report('admin verification failed',error);
    return NextResponse.json({error:'Administrator verification required. Sign in again and complete verification.',code:'ADMIN_VERIFICATION_REQUIRED'},{status:403,headers});
  }
  try {
    const cutoff=Date.now()-AIO_LOG_TTL;
    const url=new URL(request.url), channel=url.searchParams.get('channel') || 'aio';
    if(!['aio','snuzeiiii','developer'].includes(channel))return NextResponse.json({error:'Invalid log channel.'},{status:400,headers});
    const detail=url.searchParams.get('id');
    if(detail){
      if(!validId.test(detail))return NextResponse.json({error:'Invalid ID.'},{status:400,headers});
      const value=(await adminDb.ref('aioLogs/'+detail).get()).val();
      if(!value || !Number.isFinite(Number(value.createdAt)) || Number(value.createdAt)<=cutoff)return NextResponse.json({error:'Log expired or unavailable.'},{status:404,headers});
      return NextResponse.json({content:openAioLogContent(value.content)},{headers});
    }
    const now=Date.now()+1;
    const requestedBefore=Number(url.searchParams.get('before')) || now;
    const before=Math.min(now,Math.floor(requestedBefore));
    if(before<=cutoff+1)return NextResponse.json({logs:[],nextBefore:null},{headers});
    const ref=adminDb.ref('aioLogs');
    let snapshot;
    try {
      snapshot=await ref.orderByChild('createdAt').startAt(cutoff+1).endAt(before-1).limitToLast(300).get();
    } catch(error) {
      // Timestamp-prefixed IDs written by observability can be queried even
      // before the optional Firebase createdAt index has been deployed.
      report('createdAt query failed; trying timestamp keys',error);
      snapshot=await ref.orderByKey().startAt(timeKey(cutoff+1)+'-').endAt(timeKey(before-1)+'-\uf8ff').limitToLast(300).get();
    }
    const rows: any[]=[];
    snapshot.forEach(child=>{
      const v=child.val();
      if(!v || typeof v!=='object' || !Number.isFinite(Number(v.createdAt)) || Number(v.createdAt)<=cutoff || Number(v.createdAt)>=before)return;
      const decoded=openAioLogContent(v.content);
      rows.push({id:child.key,createdAt:Number(v.createdAt),channel:v.channel || 'aio',requestId:v.requestId,intent:v.intent,provider:v.provider,model:v.model,requestedModel:v.requestedModel,success:v.success===true,errorCode:v.errorCode,latencyMs:v.latencyMs,attempts:Array.isArray(v.attempts)?v.attempts:[],hasContent:Boolean(decoded),question:decoded?.question || ''});
    });
    rows.sort((a,b)=>b.createdAt-a.createdAt);
    return NextResponse.json({logs:rows.filter(r=>r.channel===channel),nextBefore:snapshot.numChildren()===300&&rows.length?rows[rows.length-1].createdAt:null},{headers});
  } catch(error) {
    report('database read failed',error);
    return NextResponse.json({error:'Unable to read usage logs from Firebase. Check the AIO usage server logs.',code:'USAGE_DATABASE_READ_FAILED'},{status:503,headers});
  }
}
