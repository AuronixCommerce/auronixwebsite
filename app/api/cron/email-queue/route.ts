import { after } from "next/server";
import { inboundConfiguration, syncInboundMailbox } from "@/lib/email/mailbox";
import { autoReplyToTicket, processOfflineSupport } from "@/lib/support/offline";
import { NextResponse } from "next/server";
import { processEmailQueue } from "@/lib/server-mail";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`)
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const incoming=inboundConfiguration().mailboxConfigured ? await syncInboundMailbox() : {configured:false};
  after(async()=>{
    const ids="ticketIds" in incoming ? incoming.ticketIds : [];
    await Promise.allSettled(Array.from(new Set(ids)).map(id=>autoReplyToTicket(id)));
    await Promise.allSettled([processOfflineSupport(),processEmailQueue()]);
  });
  return NextResponse.json({success:true,incoming});
}
