import {NextResponse} from 'next/server';
import {adminDb} from '@/lib/firebase-admin';
import {publicFaqSearchItems} from '@/lib/design/site-search';
export const dynamic='force-dynamic';
export const maxDuration=15;
export async function GET(){
 try{return NextResponse.json({items:publicFaqSearchItems((await adminDb.ref('faqs').get()).val())},{headers:{'Cache-Control':'public, max-age=60, stale-while-revalidate=300'}});}
 catch{return NextResponse.json({items:[],unavailable:true},{headers:{'Cache-Control':'no-store'}});}
}
