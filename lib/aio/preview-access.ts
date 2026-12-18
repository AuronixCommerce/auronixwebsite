import {createHmac,privateDecrypt,randomBytes,scrypt as derive,timingSafeEqual,constants} from 'node:crypto';
import {promisify} from 'node:util';
import configuration from './preview-password.json';
import {aioThreeLaunched} from './launch';
const scrypt=promisify(derive);
export const AIO_PREVIEW_COOKIE='__Host-auronix_aio3_preview';
export const AIO_PREVIEW_TTL=2*60*60*1000;
const label=Buffer.from('auronix-aio3-preview-v1');
let cached:{key:string;salt:Buffer;hash:Buffer}|undefined;
function privateKey(){const value=process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g,'\n');if(!value)throw Error('Preview is not configured');return value;}
function verifier(){
 const key=privateKey();if(cached?.key===key)return cached;
 for(const encrypted of configuration.ciphertexts){try{
  const plain=privateDecrypt({key,padding:constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256',oaepLabel:label},Buffer.from(encrypted,'base64'));
  const value=JSON.parse(plain.toString('utf8'));const salt=Buffer.from(value.s,'base64'),hash=Buffer.from(value.h,'base64');if(salt.length!==16||hash.length!==64)continue;cached={key,salt,hash};return cached;
 }catch{}}
 throw Error('Preview is not configured');
}
export function previewPasswordConfigured(){try{verifier();return true;}catch{return false;}}
export async function checkPreviewPassword(password:string){
 if(password.length<1||password.length>128)return false;
 const value=verifier(),hash=await scrypt(password,value.salt,64) as Buffer;return timingSafeEqual(hash,value.hash);
}
function signature(value:string){const key=createHmac('sha256',privateKey()).update('auronix:aio3-preview:'+configuration.version).digest();return createHmac('sha256',key).update(value).digest('base64url');}
export function createPreviewGrant(now=Date.now()){
 const expiresAt=now+AIO_PREVIEW_TTL;const value=Buffer.from(JSON.stringify({aud:'aio3-preview',exp:expiresAt,nonce:randomBytes(18).toString('base64url')})).toString('base64url');return{value:value+'.'+signature(value),expiresAt};
}
export function verifyPreviewGrant(raw:string,now=Date.now()){
 try{if(raw.length>2048)return false;const [value,supplied,extra]=raw.split('.');if(!value||!supplied||extra)return false;const expected=signature(value);if(Buffer.byteLength(expected)!==Buffer.byteLength(supplied)||!timingSafeEqual(Buffer.from(expected),Buffer.from(supplied)))return false;const data=JSON.parse(Buffer.from(value,'base64url').toString());return data.aud==='aio3-preview'&&typeof data.nonce==='string'&&Number.isFinite(data.exp)&&data.exp>now&&data.exp<=now+AIO_PREVIEW_TTL+60000;}catch{return false;}
}
export function previewCookieValue(request:Request){return(request.headers.get('cookie')||'').split(';').map(part=>part.trim()).find(part=>part.startsWith(AIO_PREVIEW_COOKIE+'='))?.slice(AIO_PREVIEW_COOKIE.length+1)||'';}
export function canAccessAioThree(request:Request){return aioThreeLaunched()||verifyPreviewGrant(previewCookieValue(request));}
export function samePreviewOrigin(request:Request){return request.headers.get('origin')===new URL(request.url).origin;}
/** Vercel overwrites its forwarded IP header; ignore caller-controlled CF/IP and UA variants. */
export function previewProtectionRequest(request:Request){
 const headers=new Headers(request.headers);const ip=headers.get('x-vercel-forwarded-for')||headers.get('x-forwarded-for')||'unknown';
 headers.delete('cf-connecting-ip');headers.delete('x-real-ip');headers.set('x-forwarded-for',ip);headers.set('user-agent','auronix-aio3-preview');
 return new Request(request.url,{method:request.method,headers,signal:request.signal});
}
