import {previewEncryptionPublicKey} from '@/lib/aio/preview-crypto';
import {NextResponse} from 'next/server';
import {requireAdmin} from '@/lib/server-auth';
import {adminDb} from '@/lib/firebase-admin';
import {DEFAULT_AIO_SETTINGS} from '@/lib/aio/settings';
import {AIO_MODELS,resolveAioModel} from '@/lib/aio/models';
import {isAioConfigured} from '@/lib/aio/provider';
import {AIO_LAUNCH_ISO,aioThreeLaunched} from '@/lib/aio/launch';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex'};
export async function GET(request:Request){
 try{await requireAdmin(request);}catch{return NextResponse.json({error:'Administrator verification is required.'},{status:request.headers.get('authorization')?403:401,headers});}
 try{
  const snapshot=await adminDb.ref('settings/ai').get();const settings={...DEFAULT_AIO_SETTINGS,...(snapshot.val()||{})};
  const budget=Number(settings.aioThreeMaxResponseTokens);
  return NextResponse.json({previewPublicKey:previewEncryptionPublicKey(),modes:AIO_MODELS.map(mode=>({id:mode.id,name:mode.name,model:mode.id==='aio-3'?resolveAioModel(mode.id,settings,true):settings.aioEconomyMode!==false?'openai/gpt-oss-20b':resolveAioModel(mode.id,settings,false)})),maxTokens:Number.isFinite(budget)?Math.min(4000,Math.max(200,Math.round(budget))):3600,configured:isAioConfigured(),enabled:settings.enabled!==false,knowledgeEnabled:settings.knowledgeEnabled!==false,economyMode:settings.aioEconomyMode!==false,launchAt:AIO_LAUNCH_ISO,publicLaunched:aioThreeLaunched()},{headers});
 }catch{return NextResponse.json({error:'Unable to load the model test configuration.'},{status:503,headers});}
}
