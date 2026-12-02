import { after } from "next/server";
import { autoReplyToTicket } from "./offline";
import { adminDb } from "@/lib/firebase-admin";
/** Run after the saved receipt returns; keep SMTP/model latency out of submission requests. */
export function scheduleOfflineSupport(ticketId: string) {
  after(async () => {
    try { await autoReplyToTicket(ticketId); }
    catch (error) { console.error('[Offline support] Reply remains pending for retry:', error); }
  });
}
export function scheduleOfflineContact(id: string, message: { name: string; email: string; category: string; message: string; createdAt: number }) {
  after(async () => {
    try {
      const ticketId = `contact-${id}`;
      await adminDb.ref(`tickets/${ticketId}`).transaction(current => current ? {...current, message:message.message, name:message.name, email:message.email, contactMessageId:id} : { ...message, subject: `${message.category} inquiry`, status: 'open', source: 'contact-form', contactMessageId: id, updatedAt: message.createdAt });
      await autoReplyToTicket(ticketId);
    } catch (error) { console.error('[Offline contact] Inquiry remains queued for review:', error); }
  });
}
