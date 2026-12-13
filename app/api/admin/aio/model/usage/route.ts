import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { requireAdmin } from '@/lib/server-auth';
import { AIO_LOG_TTL, openAioLogContent, purgeExpiredAioLogs } from '@/lib/aio/observability';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'};
export async function GET(request: Request) {
  try { await requireAdmin(request); } catch { return NextResponse.json({error:'Administrator verification required.'},{status:403,headers}); }
  try {
    const cutoff=Date.now()-AIO_LOG_TTL;
    await purgeExpiredAioLogs().catch(()=>undefined);
    const url=new URL(request.url), channel=url.searchParams.get('channel') || 'aio';
    const detail=url.searchParams.get('id');
    if(detail){
      if(!/^[A-Za-z0-9_-]{8,160}$/.test(detail))return NextResponse.json({error:'Invalid ID.'},{status:400,headers});
      const value=(await adminDb.ref('aioLogs/'+detail).get()).val();
      if(!value || Number(value.createdAt)<=cutoff)return NextResponse.json({error:'Log expired or unavailable.'},{status:404,headers});
      return NextResponse.json({content:openAioLogContent(value.content)},{headers});
    }
    const before=Number(url.searchParams.get('before')) || Date.now()+1;
    const snapshot=await adminDb.ref('aioLogs').orderByChild('createdAt').startAt(cutoff+1).endAt(before-1).limitToLast(300).get();
    const rows: any[]=[];
    snapshot.forEach(child=>{
      const v=child.val(); const {content,...meta}=v;
      rows.push({...meta,id:child.key,channel:v.channel || 'aio',hasContent:typeof content==='string',question:openAioLogContent(content)?.question || ''});
    });
    rows.sort((a,b)=>b.createdAt-a.createdAt);
    return NextResponse.json({logs:rows.filter(r=>r.channel===channel),nextBefore:rows.length===300?rows[rows.length-1].createdAt:null},{headers});
  } catch {return NextResponse.json({error:'Unable to load usage logs.'},{status:500,headers});}
}
