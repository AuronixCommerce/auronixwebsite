import {NextResponse} from 'next/server';
import {AIO_PREVIEW_COOKIE,AIO_PREVIEW_TTL,canAccessAioThree,checkPreviewPassword,createPreviewGrant,previewPasswordConfigured,samePreviewOrigin,previewProtectionRequest} from '@/lib/aio/preview-access';
import {protectPublicRequest,publicRequestErrorResponse} from '@/lib/server-protection';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'};
export async function GET(request:Request){return NextResponse.json({unlocked:canAccessAioThree(request),configured:previewPasswordConfigured()},{headers});}
export async function POST(request:Request){
 if(!samePreviewOrigin(request))return NextResponse.json({error:'Open early access from the AIO 3 page.'},{status:403,headers});
 let body;
 try{const raw=await request.text();if(raw.length>2048)throw Error();body=JSON.parse(raw);if(!body||typeof body.password!=='string')throw Error();}catch{return NextResponse.json({error:'Enter your early-access password.'},{status:400,headers});}
 try{
  await protectPublicRequest(previewProtectionRequest(request),'aio3-preview-password',body,{limit:5,windowMs:15*60000});
  if(!await checkPreviewPassword(body.password))return NextResponse.json({error:'That password was not accepted. Please try again.'},{status:401,headers});
  const grant=createPreviewGrant();const response=NextResponse.json({success:true,next:'/aio/3/preview'},{headers});response.cookies.set(AIO_PREVIEW_COOKIE,grant.value,{httpOnly:true,secure:true,sameSite:'strict',path:'/',maxAge:AIO_PREVIEW_TTL/1000});return response;
 }catch(error){const blocked=publicRequestErrorResponse(error);return NextResponse.json(blocked?.body||{error:'Early access is temporarily unavailable.'},{status:blocked?.status||503,headers:{...headers,...(blocked?.body.retryAfter?{'Retry-After':String(blocked.body.retryAfter)}:{})}});}
}
export async function DELETE(request:Request){if(!samePreviewOrigin(request))return NextResponse.json({error:'Invalid request.'},{status:403,headers});const response=NextResponse.json({success:true},{headers});response.cookies.set(AIO_PREVIEW_COOKIE,'',{httpOnly:true,secure:true,sameSite:'strict',path:'/',maxAge:0});return response;}
