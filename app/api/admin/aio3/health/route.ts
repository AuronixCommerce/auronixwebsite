import {NextResponse} from 'next/server';
import {requireAdmin} from '@/lib/server-auth';
import {protectPublicRequest,publicRequestErrorResponse} from '@/lib/server-protection';
import {checkAioProviderHealth} from '@/lib/aio/provider-health';
export const runtime='nodejs';export const dynamic='force-dynamic';export const maxDuration=30;
const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'};
export async function POST(request:Request){try{await requireAdmin(request);}catch{return NextResponse.json({error:'Administrator verification is required.'},{status:request.headers.get('authorization')?403:401,headers});}try{await protectPublicRequest(request,'aio-provider-health',{}, {limit:4,windowMs:15*60000});return NextResponse.json(await checkAioProviderHealth(request.signal),{headers});}catch(error){const blocked=publicRequestErrorResponse(error);return NextResponse.json(blocked?.body||{error:'Provider health could not be checked.'},{status:blocked?.status||503,headers});}}
