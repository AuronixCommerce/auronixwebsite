import { adminDb } from '@/lib/firebase-admin';
import { createHash, createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
export const AIO_LOG_TTL = 48 * 60 * 60 * 1000;
export type AioAttempt = { slot: number; model: string; status: number; durationMs: number };
export type AioLogEntry = {
  requestId: string; intent: string; sourceIds: string[]; toolNames?: string[];
  provider?: string; model?: string; requestedModel?: string; usedFallback?: boolean;
  latencyMs: number; success: boolean; errorCode?: string; authenticated: boolean;
  createdAt: number; channel?: 'aio' | 'snuzeiiii' | 'developer'; attempts?: AioAttempt[];
  question?: string; response?: string;
};
function key() {
  const secret = process.env.AIO_LOG_ENCRYPTION_KEY || process.env.CRON_SECRET;
  return secret ? createHash('sha256').update('aio-log-v1:' + secret).digest() : null;
}
function redact(text: string) {
  return text.replace(/(?:gsk_|sk-)[A-Za-z0-9_-]{12,}/g, '[redacted key]')
    .replace(/Bearer\s+[A-Za-z0-9._~+/-]+/gi, '[redacted token]')
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[redacted email]')
    .replace(/\b(?:\d[ -]?){13,19}\b/g, '[redacted number]')
    .replace(/\b(?:password|passcode|otp|api[ _-]?key|secret)\s*[:=]\s*\S+/gi, '[redacted credential]');
}
function seal(question: string, response: string) {
  const k = key(); if (!k) return undefined;
  const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', k, iv);
  const bytes = Buffer.concat([cipher.update(JSON.stringify({question:redact(question),response:redact(response)}),'utf8'),cipher.final()]);
  return [iv,cipher.getAuthTag(),bytes].map(b=>b.toString('base64url')).join('.');
}
export function openAioLogContent(value: unknown): {question:string;response:string} | null {
  try {
    const k=key(); if (!k || typeof value !== 'string') return null;
    const [iv,tag,data]=value.split('.').map(v=>Buffer.from(v,'base64url'));
    const decipher=createDecipheriv('aes-256-gcm',k,iv); decipher.setAuthTag(tag);
    return JSON.parse(Buffer.concat([decipher.update(data),decipher.final()]).toString('utf8'));
  } catch { return null; }
}
let lastPurge=0;
export async function writeAioLog(entry: AioLogEntry) {
  try {
    const {question,response,...metadata}=entry;
    const content=typeof question==='string' && typeof response==='string' ? seal(question,response) : undefined;
    const safe=JSON.parse(JSON.stringify({...metadata,content,expiresAt:entry.createdAt+AIO_LOG_TTL}));
    // Do not trust client-supplied request IDs as Firebase paths.
    const id=String(entry.createdAt)+'-'+randomBytes(12).toString('hex');
    await adminDb.ref('aioLogs/'+id).set(safe);
    if(Date.now()-lastPurge>15*60*1000){lastPurge=Date.now();await purgeExpiredAioLogs().catch(()=>{lastPurge=0;});}
  } catch { console.error('[AIO observability] Failed to write log'); }
}
export async function purgeExpiredAioLogs(now=Date.now()) {
  const ref=adminDb.ref('aioLogs');
  let count=0;
  for(let batch=0;batch<10;batch++){
    const cutoff=now-AIO_LOG_TTL;
    let snapshot;
    try {snapshot=await ref.orderByChild('createdAt').endAt(cutoff).limitToFirst(500).get();}
    catch {snapshot=await ref.orderByKey().startAt('1000000000000-').endAt(String(cutoff)+'-\uf8ff').limitToFirst(500).get();}
    const updates: Record<string,null>={};
    snapshot.forEach(child=>{const time=Number(child.val()?.createdAt);if(child.key&&Number.isFinite(time)&&time>0&&time<=cutoff)updates[child.key]=null;});
    const size=Object.keys(updates).length;
    if(size)await ref.update(updates);
    count+=size;
    if(size<500)break;
  }
  return count;
}
