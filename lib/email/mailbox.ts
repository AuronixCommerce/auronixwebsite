import { randomUUID } from "crypto";
import { ImapFlow, type FetchMessageObject } from "imapflow";
import { simpleParser } from "mailparser";
import { adminDb } from "@/lib/firebase-admin";
import { ingestSupportEmail } from "./inbound";

export function inboundConfiguration() {
  return { mailboxConfigured:Boolean((process.env.IMAP_PASSWORD || process.env.SMTP_PASSWORD || process.env.SMTP_PASS) && (process.env.IMAP_USER || process.env.SMTP_USER)), webhookConfigured:Boolean(process.env.INBOUND_EMAIL_WEBHOOK_SECRET), transport:"imap", mailbox:process.env.IMAP_USER || process.env.SMTP_USER || "" };
}
/** Only receiver-added authentication results may authorize an automatic reply. */
export function authenticatedInbound(lines:readonly {key:string;line:string}[], sender:string) {
  const domain=sender.split("@")[1]?.toLowerCase();
  const trusted=(process.env.IMAP_AUTH_SERVER_SUFFIX || "hostinger.com").toLowerCase();
  const results=lines.filter(h=>h.key.toLowerCase() === "authentication-results");
  const first=results[0]?.line.replace(/^authentication-results:\s*/i,"").replace(/\r?\n\s+/g," ");
  if (!first || !domain) return false;
  const server=first.split(";")[0].trim().toLowerCase();
  if (!(server === trusted || server.endsWith(`.${trusted}`))) return false;
  if (/\bdmarc\s*=\s*pass\b/i.test(first)) return true;
  const escaped=domain.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  return new RegExp(`\\bdkim\\s*=\\s*pass\\b[^;]*\\bheader\\.d\\s*=\\s*(?:[\\w-]+\\.)*${escaped}(?:[;\\s]|$)`,"i").test(first);
}

export async function syncInboundMailbox() {
  const config=inboundConfiguration();
  if (!config.mailboxConfigured) throw Error("Incoming email requires mailbox credentials.");
  const now=Date.now(),lease=randomUUID(),leaseRef=adminDb.ref("workerHealth/inboundEmailLease");
  const claimed=await leaseRef.transaction(v=>v?.until>now?undefined:{lease,until:now+120000});
  if (!claimed.committed) return {busy:true,processed:0,synced:0,ticketIds:[] as string[]};
  const client=new ImapFlow({host:process.env.IMAP_HOST || "imap.hostinger.com",port:Number(process.env.IMAP_PORT || 993),secure:true,auth:{user:config.mailbox,pass:process.env.IMAP_PASSWORD || process.env.SMTP_PASSWORD || process.env.SMTP_PASS || ""},logger:false,maxResponseSize:3_000_000,connectionTimeout:8000,greetingTimeout:8000,socketTimeout:10000,disableAutoIdle:true});
  client.on("error",()=>{});
  const healthRef=adminDb.ref("workerHealth/inboundEmail");
  let processed=0,synced=0,more=false;
  const ticketIds:string[]=[];
  try {
    await client.connect();
    const lock=await client.getMailboxLock("INBOX",{readOnly:true});
    try {
      const box=client.mailbox;
      if (!box) throw Error("Incoming mailbox could not be opened.");
      const state=(await healthRef.get()).val() || {};
      const validity=String(box.uidValidity);
      const cursor=state.uidValidity === validity ? Number(state.lastUid || 0) : 0;
      const startedAt=Number(state.startedAt) || now;
      let candidates: FetchMessageObject[];
      if (!box.exists) candidates=[];
      else if (!cursor) candidates=await client.fetchAll(`${Math.max(1,box.exists-29)}:*`,{uid:true,size:true,internalDate:true});
      else {
        const found=await client.search({uid:`${cursor+1}:*`},{uid:true});
        const uids=Array.isArray(found)?found.filter(n=>n>cursor).sort((a,b)=>a-b):[];
        more=uids.length>30;
        candidates=uids.length?await client.fetchAll(uids.slice(0,30),{uid:true,size:true,internalDate:true},{uid:true}):[];
      }
      await healthRef.update({startedAt,uidValidity:validity,lastUid:cursor,status:"syncing"});
      for (const metadata of candidates.sort((a,b)=>a.uid-b.uid)) {
        if (Date.now()-now>22000) {more=true;break;}
        if (metadata.size && metadata.size>2_000_000) {
          await adminDb.ref(`emailInboundEvents/oversized-${validity}-${metadata.uid}`).set({status:"oversized",subject:"Email exceeds automatic processing limit; review the mailbox.",createdAt:Date.now()});
        } else if (!(metadata.internalDate && new Date(metadata.internalDate).getTime()<startedAt-300000)) {
          const fetched=await client.fetchOne(String(metadata.uid),{source:true},{uid:true});
          if (!fetched || !fetched.source) throw Error("Incoming message could not be read.");
          const mail=await simpleParser(fetched.source,{skipImageLinks:true,skipTextToHtml:true,maxHtmlLengthToParse:2_000_000});
          const sender=mail.from?.value?.[0]?.address || "";
          const auto=String(mail.headers.get("auto-submitted") || "no").toLowerCase() !== "no" || /bulk|list|junk/i.test(String(mail.headers.get("precedence") || "")) || mail.headers.has("list-id") || /auto_reply|all/i.test(String(mail.headers.get("x-auto-response-suppress") || "")) || /delivery-status/i.test(String((mail.headers.get("content-type") as any)?.value || ""));
          const own=[config.mailbox,process.env.MAIL_FROM || "",process.env.MAIL_SUPPORT_EMAIL || ""];
          const result=await ingestSupportEmail({messageId:mail.messageId || `<imap-${validity}-${metadata.uid}@auronixcommerce.com>`,from:sender,name:mail.from?.value?.[0]?.name,subject:mail.subject || "",text:mail.text || "",inReplyTo:mail.inReplyTo,references:Array.isArray(mail.references)?mail.references:mail.references?[mail.references]:[],automated:auto,authenticated:authenticatedInbound(mail.headerLines,sender),attachmentNames:mail.attachments.map(a=>a.filename || "Attachment")},own);
          if (result.status === "synced") {synced++;if(result.autoReplyAllowed)ticketIds.push(result.ticketId);}
        }
        processed++;
        await healthRef.update({lastUid:metadata.uid,updatedAt:Date.now()});
      }
    } finally { lock.release(); }
    await healthRef.update({checkedAt:Date.now(),status:"healthy",processed,synced,more,error:""});
    await adminDb.ref("emailAlerts/inbound-sync").update({resolved:true,resolvedAt:Date.now()});
    return {busy:false,processed,synced,more,ticketIds};
  } catch(error) {
    // Operational status is visible in admin; never log credentials or full email content.
    await healthRef.update({checkedAt:Date.now(),status:"failed",error:"Incoming email connection failed. Check mailbox configuration and retry."});
    await adminDb.ref("emailAlerts/inbound-sync").set({jobId:"inbound-sync",subject:"Incoming email sync needs attention",status:"failed",message:"Replies cannot reach tickets until the mailbox connection succeeds. Check IMAP credentials and webhook configuration.",createdAt:Date.now(),resolved:false});
    throw error;
  } finally {
    try { await client.logout(); } catch { client.close(); }
    await leaseRef.transaction(v=>v?.lease === lease?{lease:"",until:0}:undefined);
  }
}
