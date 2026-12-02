import { createHash } from "crypto";
import { adminDb } from "@/lib/firebase-admin";

export const emailThreadKey = (id: string) => createHash("sha256").update(id.trim()).digest("hex");
export const validTicketId = (id: unknown): id is string => typeof id === "string" && /^[\w-]{1,160}$/.test(id);
export type ReplyThread = { ticketId?: string; kind?: "supplier" | "seller" | "developer" | "billing"; reference?: string; name?: string; customerMessage?: string };

/** Link business notifications to a real ticket, without placing credentials or OTPs in history. */
export async function prepareReplyThread(thread: ReplyThread, recipient: string, subject: string) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) throw Error("Invalid thread recipient.");
  let ticketId = thread.ticketId;
  let created = false;
  if (!ticketId && thread.kind && thread.reference) {
    ticketId = `${thread.kind}-${emailThreadKey(`${thread.reference}:${recipient.toLowerCase()}`).slice(0,32)}`;
    const now = Date.now();
    const result = await adminDb.ref(`tickets/${ticketId}`).transaction(current => {
      if (current) return;
      return { name:thread.name || "", email:recipient.toLowerCase(), subject, category:thread.kind === "billing" ? "Billing" : "Partnership", message:thread.customerMessage || `A ${thread.kind} request was submitted. Please explain the next steps while the request awaits team review.`, status:"open", source:`${thread.kind}-application`, applicationReference:thread.reference, createdAt:now, updatedAt:now };
    });
    created = result.committed;
  }
  if (!validTicketId(ticketId)) throw Error("Invalid email thread.");
  return { ticketId, created };
}

export async function registerThreadMessage(messageId: string, ticketId: string, recipient: string) {
  if (!validTicketId(ticketId)) throw Error("Invalid email thread.");
  await adminDb.ref(`emailThreadIndex/${emailThreadKey(messageId)}`).set({ ticketId, recipient:recipient.toLowerCase(), createdAt:Date.now() });
}

export async function ticketEmailHeaders(ticketId: string) {
  const ticket = (await adminDb.ref(`tickets/${ticketId}`).get()).val();
  const last = String(ticket?.lastInboundMessageId || "");
  return /^<[^\s<>]{1,498}>$/.test(last) ? { inReplyTo:last, references:[last] } : {};
}
