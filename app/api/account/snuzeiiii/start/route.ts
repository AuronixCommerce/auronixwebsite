import { NextResponse } from 'next/server';
import { makeAuthorization, SNUZE_FLOW_COOKIE } from '@/lib/snuzeiiii-authorization';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(request:Request){const flow=makeAuthorization(new URL(request.url).searchParams.get('next'));const r=NextResponse.redirect(flow.url);r.headers.set('Cache-Control','private, no-store');r.headers.set('Referrer-Policy','no-referrer');r.cookies.set(SNUZE_FLOW_COOKIE,flow.cookie,{httpOnly:true,secure:true,sameSite:'lax',path:'/',maxAge:600});return r;}
