import { timingSafeEqual } from "crypto";
import { inboundFailure } from "@/lib/email/inbound-diagnostics";
import { after, NextResponse } from "next/server";
import { syncInboundMailbox } from "@/lib/email/mailbox";
import { autoReplyToTicket, processOfflineSupport } from "@/lib/support/offline";
import { processEmailQueue } from "@/lib/server-mail";
export const runtime="nodejs";
export const maxDuration=60;
export async function POST(request:Request) {
  const secret=process.env.INBOUND_EMAIL_WEBHOOK_SECRET || "";
  if (!secret) return NextResponse.json({error:"Incoming email is not configured."},{status:503});
  const token=(request.headers.get("authorization") || "").replace(/^Bearer /,"");
  const left=Buffer.from(token),right=Buffer.from(secret);
  if (left.length !== right.length || !timingSafeEqual(left,right)) return NextResponse.json({error:"Unauthorized."},{status:401});
  // The event is a wake-up only. Fetch authentic, complete messages from IMAP rather than trusting a truncated payload.
  try {
    const result=await syncInboundMailbox();
    if (result.busy) return NextResponse.json({error:"Mailbox sync is busy. Retry delivery.",code:"INBOUND_SYNC_BUSY"},{status:503,headers:{"Retry-After":"10"}});
    after(async()=>{
      await Promise.allSettled(Array.from(new Set(result.ticketIds)).map(id=>autoReplyToTicket(id)));
      await processEmailQueue().catch(()=>undefined);
    });
    return NextResponse.json({success:true,processed:result.processed,synced:result.synced,more:Boolean(result.more),...(result.more?{code:"INBOUND_MORE_MESSAGES"}:{})},{status:result.more?503:200,headers:result.more?{"Retry-After":"5"}:{}});
  } catch(error) {const failure=inboundFailure(error);return NextResponse.json({error:"Mailbox sync failed; retry delivery.",code:failure.code},{status:503,headers:{"Retry-After":"30"}});}
}
