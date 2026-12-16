import { createHash } from "crypto";
import { adminDb } from "@/lib/firebase-admin";
import { emailThreadKey, validTicketId } from "./threading";

export type IncomingMail = { messageId:string; from:string; name?:string; subject:string; text:string; inReplyTo?:string; references?:string[]; automated?:boolean; authenticated?:boolean; attachmentNames?:string[] };
const normalizeSubject = (s:string) => s.replace(/^(?:(?:re|fw|fwd)\s*:\s*)+/gi, "").replace(/\[AX:[\w-]+\]\s*/g, "").trim().toLowerCase();
export function newReplyText(text:string) {
  const lines = text.replace(/\r\n/g,"\n").split("\n");
  const output:string[]=[];
  for (let i=0;i<lines.length;i++) {
    const line=lines[i];
    if (/^\s*>/.test(line) || /^\s*-{2,}\s*(?:original|forwarded) message\s*-*/i.test(line) || /^\s*On .{3,300}wrote:\s*$/i.test(line) || /^\s*_{5,}\s*$/.test(line)) break;
    // Outlook's quoted header begins with From, followed by Sent/Date and To.
    if (/^From:\s+.+@/i.test(line) && /\n(?:Sent|Date):/i.test(lines.slice(i,i+4).join("\n"))) break;
    output.push(line);
  }
  return output.join("\n").trim().slice(0,10000);
}
export function emailShouldBeIgnored(mail:IncomingMail, ownAddresses:string[]) {
  return mail.automated === true || ownAddresses.map(s=>s.toLowerCase()).includes(mail.from.toLowerCase()) || /^(?:mailer-daemon|postmaster|no-?reply|do-?not-?reply)@/i.test(mail.from);
}
export async function ingestSupportEmail(mail:IncomingMail, ownAddresses:string[]) {
  const sender=mail.from.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sender) || emailShouldBeIgnored(mail,ownAddresses)) return {status:"ignored" as const};
  const reply=newReplyText(mail.text);
  const attachmentOnly=!reply && !!mail.attachmentNames?.length;
  const content=reply || (attachmentOnly ? "Customer sent attachments without a text message. Review the files in the mailbox." : "");
  if (!content) return {status:"empty" as const};
  const autoReplyAllowed=mail.authenticated === true && !attachmentOnly;
  let ticketId="";
  const references=[mail.inReplyTo,...(mail.references || [])].filter((s):s is string=>typeof s === "string").slice(-25).reverse();
  for (const id of references) {
    const match=(await adminDb.ref(`emailThreadIndex/${emailThreadKey(id)}`).get()).val();
    if (match?.recipient === sender && validTicketId(match.ticketId)) { ticketId=match.ticketId;break; }
  }
  if (!ticketId) {
    const marker=mail.subject.match(/\[AX:([\w-]{1,160})\]/)?.[1];
    if (validTicketId(marker)) {
      const ticket=(await adminDb.ref(`tickets/${marker}`).get()).val();
      if (String(ticket?.email || "").toLowerCase() === sender) ticketId=marker;
    }
  }
  // Legacy emails lacked a reference. Match only one exact subject for this sender.
  if (!ticketId) {
    const snapshot=await adminDb.ref("tickets").orderByChild("email").equalTo(sender).limitToFirst(100).get();
    const candidates=Object.entries(snapshot.val() || {});
    const matches=candidates.filter(([,t]:any)=>normalizeSubject(String(t.subject || "")) === normalizeSubject(mail.subject));
    if (matches.length === 1 && candidates.length < 100) ticketId=matches[0][0];
  }
  const eventId=createHash("sha256").update(`${sender}:${mail.messageId}`).digest("hex");
  if (!ticketId) {
    await adminDb.ref(`emailInboundEvents/${eventId}`).set({status:"unmatched",sender,subject:mail.subject.slice(0,200),createdAt:Date.now()});
    return {status:"unmatched" as const};
  }
  const key=`email-${eventId}`, now=Date.now();
  let reason="duplicate";
  const result=await adminDb.ref(`tickets/${ticketId}`).transaction(ticket=>{
    // Firebase may first call this updater with an empty local cache. Returning
    // null reaches the server and retries against the real ticket; undefined aborts.
    if (ticket === null) {reason="sender-mismatch";return null;}
    if (!ticket || String(ticket.email || "").toLowerCase() !== sender) {reason="sender-mismatch";return;}
    reason="duplicate";
    if (ticket.messages?.[key]) return;
    const receivedAt=Math.max(now,Number(ticket.updatedAt || 0)+1);
    const attachments=(mail.attachmentNames || []).slice(0,20).map(s=>s.slice(0,200));
    return {...ticket,messages:{...(ticket.messages || {}),[key]:{role:"customer",content,createdAt:receivedAt,source:"email",messageId:mail.messageId.slice(0,500),autoReplyAllowed,attachmentNames:attachments}},status:"open",lastCustomerReplyAt:receivedAt,updatedAt:receivedAt,lastInboundMessageId:mail.messageId.slice(0,500),lastInboundEmailAt:receivedAt};
  });
  if (!result.committed || !result.snapshot.exists()) return {status:reason as "duplicate"|"sender-mismatch"};
  await adminDb.ref(`emailInboundEvents/${eventId}`).set({status:autoReplyAllowed ? "synced" : "review-required",ticketId,sender,subject:mail.subject.slice(0,200),createdAt:now});
  return {status:"synced" as const,ticketId,autoReplyAllowed};
}
