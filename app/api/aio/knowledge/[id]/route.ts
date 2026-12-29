import {getPrivateObject} from "@/lib/server-r2";
import { NextResponse } from "next/server";
import { adminDb } from "@/lib/firebase-admin";
import { verifyIdToken } from "@/lib/server-auth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!/^[\w-]{1,160}$/.test((await params).id))
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  const document = (
    await adminDb.ref(`aioKnowledgeDocuments/${(await params).id}`).get()
  ).val();
  if (!document || document.status !== "approved")
    return NextResponse.json(
      { error: "Source is no longer published." },
      { status: 404 },
    );
  if (document.visibility !== "public") {
    try {
      await verifyIdToken(request);
    } catch {
      return NextResponse.json(
        { error: "Sign in to read this approved source." },
        { status: 401 },
      );
    }
  }
  let bytes: Buffer;
  try {
    if (document.storageKey) {
      if (document.storageKey !== `knowledge-documents/${(await params).id}/source.pdf`) throw new Error();
      bytes = (await getPrivateObject(document.storageKey)).body;
    } else {
      bytes = Buffer.from(document.pdf, "base64");
    }
  } catch {
    return NextResponse.json({error:"Source not available."},{status:503});
  }
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="auronix-knowledge.pdf"',
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
