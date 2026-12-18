import {NextResponse} from 'next/server';
import {POST as publicChat} from '@/app/api/aio/chat/route';
import {AioPreviewInputError,createAdminAioPreview} from '@/lib/aio/admin-preview';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export const maxDuration=60;
export async function POST(request:Request){
 let preview;
 try{preview=await createAdminAioPreview(request);}
 catch(error){return NextResponse.json({error:error instanceof AioPreviewInputError?error.message:'Administrator verification is required.'},{status:error instanceof AioPreviewInputError?400:request.headers.get('authorization')?403:401,headers:{'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'}});}
 const response=await publicChat(preview);
 const headers=new Headers(response.headers);headers.set('Cache-Control','private, no-store');headers.set('X-Robots-Tag','noindex');
 return new Response(response.body,{status:response.status,headers});
}
