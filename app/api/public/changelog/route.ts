import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { mergePublicReleases } from '@/lib/public-updates';
export const dynamic='force-dynamic';
export async function GET(){
  try {
    const snapshot=await adminDb.ref('siteChangelog').get();
    return NextResponse.json(mergePublicReleases(snapshot.val()),{headers:{'Cache-Control':'public, max-age=60, stale-while-revalidate=300'}});
  } catch {
    return NextResponse.json(mergePublicReleases(null),{headers:{'Cache-Control':'no-store'}});
  }
}
