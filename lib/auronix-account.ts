import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { ACCOUNT_COOKIE, accountStatusBlocked } from './auronix-account-policy';
export function readAccountCookie(request: Request) {
 const value=request.headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(ACCOUNT_COOKIE+'='))?.slice(ACCOUNT_COOKIE.length+1);
 return value && value.length < 8192 && /^[A-Za-z0-9_.-]+$/.test(value) ? value : null;
}
export async function accountFromCookie(request: Request) {
 const cookie=readAccountCookie(request);if(!cookie)return null;
 try {const decoded=await adminAuth.verifySessionCookie(cookie,true);const [user,profile]=await Promise.all([adminAuth.getUser(decoded.uid),adminDb.ref(`users/${decoded.uid}`).get()]);
 if(!user.emailVerified||!user.email||accountStatusBlocked(profile.val(),user.disabled))return null;
 return {id:user.uid,email:user.email,name:user.displayName||'',emailVerified:true};
 }catch{return null;}
}
