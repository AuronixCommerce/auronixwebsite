import { adminDb } from "@/lib/firebase-admin";
import {
  partner,
  response,
  failure,
  guard,
  PortalError,
  notify,
} from "@/lib/partner/server";
import { text, validId } from "@/lib/partner/model";
import { publicCallSlots, publicCallSchedule, missingCallIndex, callTimeZone, callDate } from "@/lib/partner/booking";
import { mergePublishedCallPlan, publishedCallSlot } from "@/lib/partner/call-plan";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const ref = adminDb.ref("partnershipSlots");
    let snapshot;
    try { snapshot = await ref
      .orderByChild("startsAt")
      .startAt(Date.now())
      .limitToFirst(1000)
      .get(); } catch(error) {
      // Older installations may not have the recommended startsAt index yet.
      // A bounded key-ordered read still supplies real availability; other failures remain errors.
      if(!missingCallIndex(error))throw error;
      console.warn('[Partnership calls] startsAt index unavailable; using bounded availability read.');
      snapshot=await ref.limitToLast(1000).get();
    }
    const merged=mergePublishedCallPlan(snapshot.val());
    return response({ slots:publicCallSlots(merged),schedule:publicCallSchedule(merged) });
  } catch (error) {
    return failure(error);
  }
}
export async function POST(request: Request) {
  try {
    const user = await partner(),
      body = await request.json();
    await guard(request, "partner-booking", body, 10);
    if (!validId(body.slotId))
      throw new PortalError("Choose an available time.");
    const ref = adminDb.ref(`partnershipSlots/${body.slotId}`),
      now = Date.now();
    if (body.action === "cancel") {
      const result = await ref.transaction((s) =>
        !s ||
        s.email !== user.email ||
        s.status !== "booked" ||
        s.startsAt <= now
          ? undefined
          : {
              ...s,
              status: "open",
              email: null,
              bookingId: null,
              bookedAt: null,
            },
      );
      if (!result.committed)
        throw new PortalError(
          "This booking cannot be cancelled here. Contact the team.",
          409,
        );
      await adminDb
        .ref(`partnershipBookings/${body.slotId}-${user.key}`)
        .update({ status: "cancelled", updatedAt: now });
      await notify(
        user.email,
        "Partnership call cancelled",
        "Your call has been cancelled. You can select another available time.",
        "booking",
      );
      return response({ success: true });
    }
    if (body.action !== "book" || body.confirmed !== true)
      throw new PortalError("Review and confirm the booking.");
    const name = text(body.name, 120),
      topic = text(body.topic, 1500);
    if (name.length < 2 || topic.length < 5)
      throw new PortalError(
        "Enter your name and what you would like to discuss.",
      );
    const id = `${body.slotId}-${user.key}`;
    const result = await ref.transaction((stored) => {
      const s=stored || publishedCallSlot(body.slotId,now);
      return !s || !publicCallSlots({slot:s},now).length
        ? undefined
        : {
            ...s,
            status: "booked",
            email: user.email,
            bookingId: id,
            bookedAt: now,
          };
    }
    );
    if (!result.committed) {
      const existingSlot=result.snapshot.val();
      if(existingSlot?.status==='booked'&&existingSlot.email===user.email&&existingSlot.bookingId===id){
        const existing=(await adminDb.ref(`partnershipBookings/${id}`).get()).val();
        if(existing?.status==='confirmed'&&existing.email===user.email)return response({success:true,booking:{id:existing.id,slotId:existing.slotId,email:existing.email,name:existing.name,topic:existing.topic,startsAt:Number(existing.startsAt),duration:Number(existing.duration),timeZone:callTimeZone(existing.timeZone),displayTimeZone:callTimeZone(existing.displayTimeZone,callTimeZone(existing.timeZone)),meetingUrl:existing.meetingUrl||'',status:existing.status,createdAt:existing.createdAt},emailStatus:'existing',replayed:true});
      }
      throw new PortalError(
        "That time was just booked. Refresh and choose another.",
        409,
      );
    }
    const slot = result.snapshot.val();
    const booking = {
      id,
      slotId: body.slotId,
      email: user.email,
      name,
      topic,
      startsAt: Number(slot.startsAt),
      duration: Number(slot.duration),
      timeZone: callTimeZone(slot.timeZone),
      displayTimeZone: callTimeZone(body.timeZone,callTimeZone(slot.timeZone)),
      meetingUrl: slot.meetingUrl || "",
      status: "confirmed",
      createdAt: now,
    };
    try {
      await adminDb.ref(`partnershipBookings/${id}`).set(booking);
    } catch (error) {
      await ref.transaction((s) =>
        s?.bookingId === id
          ? {
              ...s,
              status: "open",
              email: null,
              bookingId: null,
              bookedAt: null,
            }
          : undefined,
      );
      throw error;
    }
    let emailStatus='failed';
    try { emailStatus = await notify(
      user.email,
      "Your Auronix partnership call is booked",
      `Your call is confirmed for ${callDate(Number(slot.startsAt),booking.displayTimeZone)} (${booking.displayTimeZone}, ${slot.duration} minutes). ${slot.meetingUrl ? "Join: " + slot.meetingUrl : "The team will send connection details before your call."}`,
      "booking",
      id,
    ); } catch {
      // The appointment is already committed. A notification failure must not invite a second booking.
      console.error('[Partnership calls] Booking saved; confirmation notification needs attention.');
    }
    return response({ success: true, booking, emailStatus });
  } catch (error) {
    return failure(error);
  }
}
