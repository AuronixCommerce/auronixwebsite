import { adminDb } from "@/lib/firebase-admin";
import { requireAdmin } from "@/lib/server-auth";
import { handleAdminTicketRead } from "@/lib/support/ticket-access";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request:Request){
  return handleAdminTicketRead(request,{authorize:requireAdmin,readTickets:async()=>(await adminDb.ref("tickets").get()).val()});
}
