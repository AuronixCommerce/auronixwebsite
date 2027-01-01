import { projectCustomerMessages, validTicketId } from '@/lib/support/ticket-access';
import { createHash } from "crypto";
import { userFacingError } from "@/lib/user-facing-error";
import { NextResponse } from "next/server";

import { adminDb } from "@/lib/firebase-admin";
import { generateGroqResponse } from "@/lib/server-groq";
import { sendTicketResponseEmail } from "@/lib/server-mail";

import { verifyIdToken } from "@/lib/server-auth";
import { scheduleOfflineSupport } from "@/lib/support/dispatch";
export const maxDuration = 60;
import { protectPublicRequest } from "@/lib/server-protection";
export async function POST(request: Request) {
  let user;
  try {
    user = await verifyIdToken(request);
  } catch {
    user = null;
  }
  try {
    const body = await request.json();
    await protectPublicRequest(request, body.action === "read" ? "support-read" : "support-reply", body, {
      limit: body.action === "read" ? 120 : 20,
      windowMs: body.action === "read" ? 15 * 60_000 : 60 * 60_000,
    });
    const id = String(body.ticketId || ""),
      message = String(body.message || "").trim();
    if (!validTicketId(id))
      return NextResponse.json(
        { error: "Review the ticket and message." },
        { status: 400 },
      );
    const ref = adminDb.ref(`tickets/${id}`),
      ticket = (await ref.get()).val();
    const owned =
      !!user && (ticket?.sellerUid === user.uid || ticket?.uid === user.uid);
    const token = String(body.replyToken || "");
    const tokenValid =
      /^[a-f0-9]{64}$/.test(token) &&
      ticket?.replyTokenHash ===
        createHash("sha256").update(token).digest("hex");
    if (!ticket || (!owned && !tokenValid))
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    if (body.action === "read") return NextResponse.json({success:true,status:ticket.status,messages:projectCustomerMessages(ticket.messages).map(({role,content,createdAt})=>({role,content,createdAt}))},{headers:{'Cache-Control':'private, no-store'}});
    if (!message || message.length > 5000) return NextResponse.json({error:'Enter a message up to 5000 characters.'},{status:400});
    await ref
      .child("messages")
      .push()
      .set({ role: "customer", content: message, createdAt: Date.now() });
    await ref.update({
      status: "open",
      updatedAt: Date.now(),
      lastCustomerReplyAt: Date.now(),
    });
    scheduleOfflineSupport(id);
    return NextResponse.json({ success: true, automated: false, replyPending: true });
  } catch {
    return NextResponse.json(
      { error: "Unable to save this reply." },
      { status: 503 },
    );
  }
}
