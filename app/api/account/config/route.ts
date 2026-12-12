import { NextResponse } from 'next/server';
export const dynamic='force-dynamic';
// These are public browser configuration values, never server credentials.
export async function GET(){
 const apiKey=process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
 if(!apiKey)return NextResponse.json({error:'Account setup is temporarily unavailable.'},{status:503});
 return NextResponse.json({apiKey,turnstileSiteKey:process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY||''},{headers:{'Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
}
