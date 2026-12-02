import { adminDb } from "@/lib/firebase-admin";
import { guard, response, failure, PortalError } from "@/lib/partner/server";
import { text, emailAddress, isEmail } from "@/lib/partner/model";
import { feedbackPath, sanitizeFeedbackLocation } from "@/lib/feedback-location";
export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const body = await request.json();
    await guard(request, "website-feedback", body, 6);
    const message = text(body.message, 3000),
      kind = text(body.kind, 40),
      path = feedbackPath(body.path);
    if (
      message.length < 10 ||
      !["Broken page", "Confusing step", "Suggestion"].includes(kind) ||
      !path
    )
      throw new PortalError("Describe the issue in at least 10 characters.");
    const email = body.contactConsent === true ? emailAddress(body.email) : "";
    if (email && !isEmail(email))
      throw new PortalError("Enter a valid reply email.");
    const location = sanitizeFeedbackLocation(body.location);
    if (body.location != null && !location) throw new PortalError("Choose the block or area that needs attention.");
    const ref = adminDb.ref("websiteFeedback").push();
    await ref.set({
      id: ref.key,
      message,
      kind,
      path,
      ...(location ? { location } : {}),
      locationDetail: text(body.locationDetail, 240),
      email,
      status: "new",
      createdAt: Date.now(),
    });
    return response({ success: true, reference: ref.key }, 201);
  } catch (error) {
    return failure(error);
  }
}
