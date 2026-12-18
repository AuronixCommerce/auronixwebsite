import {NextResponse} from 'next/server';
import {POST as chat} from '@/app/api/aio/chat/route';
import {AioPreviewInputError,AioPreviewAccessError,createAccessAioPreview} from '@/lib/aio/admin-preview';
import {publicRequestErrorResponse} from '@/lib/server-protection';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
export async function POST(request:Request){
 try{const verified=await createAccessAioPreview(request);const response=await chat(verified);const headers=new Headers(response.headers);headers.set('Cache-Control','private, no-store');headers.set('X-Robots-Tag','noindex');return new Response(response.body,{status:response.status,headers});}
 catch(error){const blocked=publicRequestErrorResponse(error);return NextResponse.json(blocked?.body||{error:error instanceof AioPreviewAccessError?'Enter the early-access password on the AIO 3 page.':error instanceof AioPreviewInputError?error.message:'AIO 3 is temporarily unavailable.'},{status:blocked?.status||(error instanceof AioPreviewAccessError?403:error instanceof AioPreviewInputError?400:503),headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'}});}
}
