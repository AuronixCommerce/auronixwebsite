import { NextResponse } from 'next/server';
// Provider sign-in now requires explicit Scout consent and a one-use code.
export async function POST(){return NextResponse.json({error:'Start sign-in with Scout again.'},{status:410,headers:{'Cache-Control':'private, no-store'}});}
