import { randomUUID } from "crypto";
import { ImapFlow, type FetchMessageObject } from "imapflow";
import { simpleParser } from "mailparser";
import { adminDb } from "@/lib/firebase-admin";
import { ingestSupportEmail } from "./inbound";
import { imapCredentials, imapCredentialSources } from "@/lib/email/credentials";

import { InboundEmailError, inboundFailure, type InboundStage } from './inbound-diagnostics';

export function inboundConfiguration() {
  const credentials=imapCredentials();
  const rawHost=(process.env.IMAP_HOST || 'imap.hostinger.com').trim();
  const host=/^(?=.{1,253}$)[a-zA-Z0-9.-]+$/.test(rawHost)?rawHost:'';
  const port=Number(process.env.IMAP_PORT || 993);
  return { mailboxConfigured:Boolean(credentials.user && credentials.password), webhookConfigured:Boolean(process.env.INBOUND_EMAIL_WEBHOOK_SECRET), transport:"imap", mailbox:credentials.user, host, port:Number.isFinite(port)?port:0, credentialSources:imapCredentialSources() };
}
/** Only receiver-added authentication results may authorize an automatic reply. */
export function authenticatedInbound(lines:readonly {key:string;line:string}[], sender:string) {
  const domain=sender.split("@")[1]?.toLowerCase();
  const trusted=(process.env.IMAP_AUTH_SERVER_SUFFIX || "hostinger.com,hostinger.io").toLowerCase().split(",").map(value=>value.trim()).filter(Boolean);
  const results=lines.filter(h=>h.key.toLowerCase() === "authentication-results");
  const first=results[0]?.line.replace(/^authentication-results:\s*/i,"").replace(/\r?\n\s+/g," ");
  if (!first || !domain) return false;
  const server=first.split(";")[0].trim().toLowerCase();
  if (!trusted.some(suffix=>server === suffix || server.endsWith(`.${suffix}`))) return false;
  if (/\bdmarc\s*=\s*pass\b/i.test(first)) return true;
  const escaped=domain.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  return new RegExp(`\\bdkim\\s*=\\s*pass\\b[^;]*\\bheader\\.d\\s*=\\s*(?:[\\w-]+\\.)*${escaped}(?:[;\\s]|$)`,"i").test(first);
}

function configuredClient() {
  const config=inboundConfiguration();
  if(!config.mailboxConfigured || !config.host || !Number.isInteger(config.port) || config.port<1 || config.port>65535)throw new InboundEmailError(inboundFailure(null,'configuration'));
  return new ImapFlow({host:config.host,port:config.port,secure:true,auth:{user:config.mailbox,pass:imapCredentials().password},logger:false,maxResponseSize:3_000_000,connectionTimeout:8000,greetingTimeout:8000,socketTimeout:10000,disableAutoIdle:true});
}

async function closeMailbox(client:ImapFlow|undefined,connected:boolean){
  if(!client)return;
  try{if(connected)await client.logout();else client.close();}catch{try{client.close();}catch{}}
}

/** Login and open INBOX read-only. Never fetch messages, advance cursors or send replies. */
export async function verifyInboundMailbox() {
  let client:ImapFlow|undefined,connected=false,stage:InboundStage='configuration';
  try{
    client=configuredClient();client.on('error',()=>{});
    stage='connect';await client.connect();connected=true;
    stage='mailbox';const lock=await client.getMailboxLock('INBOX',{readOnly:true});
    try{if(!client.mailbox)throw Error('INBOX unavailable');}finally{lock.release();}
    return {status:'healthy' as const,checkedAt:Date.now()};
  }catch(error){throw new InboundEmailError(inboundFailure(error,stage));}
  finally{await closeMailbox(client,connected);}
}

export async function syncInboundMailbox() {
  const config=inboundConfiguration(),now=Date.now(),lease=randomUUID();
  let client:ImapFlow|undefined,connected=false,claimedLease=false,stage:InboundStage='configuration';
  let leaseRef:ReturnType<typeof adminDb.ref>|undefined;
  let processed=0,synced=0,more=false;
  const ticketIds:string[]=[];
  try {
    client=configuredClient();client.on('error',()=>{});
    stage='storage';
    leaseRef=adminDb.ref('workerHealth/inboundEmailLease');
    const claimed=await leaseRef.transaction(v=>v?.until>now?undefined:{lease,until:now+120000});
    if(!claimed.committed)return {busy:true,processed:0,synced:0,ticketIds};
    claimedLease=true;
    const healthRef=adminDb.ref('workerHealth/inboundEmail');
    stage='connect';
    await client.connect();connected=true;
    stage='mailbox';
    const lock=await client.getMailboxLock("INBOX",{readOnly:true});
    try {
      const box=client.mailbox;
      if (!box) throw Error("Incoming mailbox could not be opened.");
      stage='storage';
      const state=(await healthRef.get()).val() || {};
      const validity=String(box.uidValidity);
      const cursor=state.uidValidity === validity ? Number(state.lastUid || 0) : 0;
      const startedAt=Number(state.startedAt) || now;
      stage='read';
      let candidates: FetchMessageObject[];
      if (!box.exists) candidates=[];
      else if (!cursor) candidates=await client.fetchAll(`${Math.max(1,box.exists-29)}:*`,{uid:true,size:true,internalDate:true});
      else {
        const found=await client.search({uid:`${cursor+1}:*`},{uid:true});
        const uids=Array.isArray(found)?found.filter(n=>n>cursor).sort((a,b)=>a-b):[];
        more=uids.length>30;
        candidates=uids.length?await client.fetchAll(uids.slice(0,30),{uid:true,size:true,internalDate:true},{uid:true}):[];
      }
      stage='storage';
      await healthRef.update({startedAt,uidValidity:validity,lastUid:cursor,status:"syncing"});
      for (const metadata of candidates.sort((a,b)=>a.uid-b.uid)) {
        if (Date.now()-now>22000) {more=true;break;}
        if (metadata.size && metadata.size>2_000_000) {
          stage='storage';
          await adminDb.ref(`emailInboundEvents/oversized-${validity}-${metadata.uid}`).set({status:"oversized",subject:"Email exceeds automatic processing limit; review the mailbox.",createdAt:Date.now()});
        } else if (!(metadata.internalDate && new Date(metadata.internalDate).getTime()<startedAt-300000)) {
          stage='read';
          const fetched=await client.fetchOne(String(metadata.uid),{source:true},{uid:true});
          if (!fetched || !fetched.source) throw Error("Incoming message could not be read.");
          stage='process';
          const mail=await simpleParser(fetched.source,{skipImageLinks:true,skipTextToHtml:true,maxHtmlLengthToParse:2_000_000});
          const sender=mail.from?.value?.[0]?.address || "";
          const auto=String(mail.headers.get("auto-submitted") || "no").toLowerCase() !== "no" || /bulk|list|junk/i.test(String(mail.headers.get("precedence") || "")) || mail.headers.has("list-id") || /auto_reply|all/i.test(String(mail.headers.get("x-auto-response-suppress") || "")) || /delivery-status/i.test(String((mail.headers.get("content-type") as any)?.value || ""));
          const own=[config.mailbox,process.env.MAIL_FROM || "",process.env.MAIL_SUPPORT_EMAIL || ""];
          const result=await ingestSupportEmail({messageId:mail.messageId || `<imap-${validity}-${metadata.uid}@auronixcommerce.com>`,from:sender,name:mail.from?.value?.[0]?.name,subject:mail.subject || "",text:mail.text || "",inReplyTo:mail.inReplyTo,references:Array.isArray(mail.references)?mail.references:mail.references?[mail.references]:[],automated:auto,authenticated:authenticatedInbound(mail.headerLines,sender),attachmentNames:mail.attachments.map(a=>a.filename || "Attachment")},own);
          if (result.status === "synced") {synced++;if(result.autoReplyAllowed)ticketIds.push(result.ticketId);}
        }
        processed++;
        stage='storage';
        await healthRef.update({lastUid:metadata.uid,updatedAt:Date.now()});
      }
    } finally { lock.release(); }
    stage='storage';
    await healthRef.update({checkedAt:Date.now(),lastSuccessAt:Date.now(),status:"healthy",processed,synced,more,error:"",errorCode:"",errorStage:""});
    await adminDb.ref("emailAlerts/inbound-sync").update({resolved:true,resolvedAt:Date.now()});
    return {busy:false,processed,synced,more,ticketIds};
  } catch(error) {
    const failure=inboundFailure(error,stage);
    console.error('[Inbound email]',{code:failure.code,stage:failure.stage});
    await Promise.allSettled([
      Promise.resolve().then(()=>adminDb.ref('workerHealth/inboundEmail').update({checkedAt:Date.now(),status:'failed',error:failure.message,errorCode:failure.code,errorStage:failure.stage})),
      Promise.resolve().then(()=>adminDb.ref('emailAlerts/inbound-sync').set({jobId:'inbound-sync',subject:'Incoming email sync needs attention',status:'failed',message:failure.message,code:failure.code,stage:failure.stage,createdAt:Date.now(),resolved:false})),
    ]);
    throw new InboundEmailError(failure);
  } finally {
    await closeMailbox(client,connected);
    if(claimedLease&&leaseRef){try{// A cold Firebase transaction first sees null. Return null to reach the server,
      // then retry against its real value; undefined would abort before releasing our lease.
      await leaseRef.transaction(v=>v===null?null:v?.lease === lease?{lease:'',until:0}:undefined);}catch{console.error('[Inbound email]',{code:'INBOUND_LEASE_RELEASE_FAILED',stage:'storage'});}}
  }
}
