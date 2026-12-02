import { activityEmail } from "@/lib/email/activity";
import { randomBytes, createHash } from "crypto";
import { NextResponse } from "next/server";
import { supportRequestSchema } from "@/lib/support/request";
import { scheduleOfflineSupport } from "@/lib/support/dispatch";
export const maxDuration = 60;
import { adminDb } from "@/lib/firebase-admin";
import {
  protectPublicRequest,
  publicRequestErrorResponse,
} from "@/lib/server-protection";
import { TICKET_CATEGORIES } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = supportRequestSchema;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    await protectPublicRequest(request, "aio-support-ticket", body, {
      limit: 8,
      windowMs: 60 * 60_000,
    });

    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Review the support request.",
          fields: Object.fromEntries(parsed.error.issues.map(issue => [String(issue.path[0]), issue.message])),
        },
        { status: 400 },
      );
    }

    const category = TICKET_CATEGORIES.find(
      (item) => item.toLowerCase() === parsed.data.category.toLowerCase(),
    );

    if (!category) {
      return NextResponse.json(
        { success: false, error: "Choose a valid support category." },
        { status: 400 },
      );
    }

    const now = Date.now();
    const ref = adminDb.ref("tickets").push();

    const replyToken = randomBytes(32).toString("hex");
    await ref.set({
      replyTokenHash: createHash("sha256").update(replyToken).digest("hex"),
      name: parsed.data.name,
      email: parsed.data.email.toLowerCase(),
      category,
      subject: parsed.data.subject,
      message: parsed.data.message,
      status: "open",
      source: "aio",
      createdAt: now,
      updatedAt: now,
    });

    scheduleOfflineSupport(String(ref.key));
    await activityEmail({to:parsed.data.email,event:"support-created",title:"Your Auronix support request was received",body:"A support request was recorded using this email address. The team will reply to your request. If you did not contact us, you can ignore this confirmation.",reference:String(ref.key),href:"/support/contact"});
    return NextResponse.json(
      {
        success: true,
        ticketId: ref.key,
        replyToken,
      },
      {
        status: 201,
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch (error) {
    const blocked = publicRequestErrorResponse(error);
    if (blocked) {
      return NextResponse.json(blocked.body, { status: blocked.status });
    }

    console.error("[AIO support ticket] Failed:", error);
    return NextResponse.json(
      {
        success: false,
        error: "AIO could not create the support ticket. Please try again.",
      },
      { status: 503 },
    );
  }
}
