import {cookies} from 'next/headers';
import {redirect} from 'next/navigation';
import {Aio3PreviewChat} from '@/components/site/aio3-preview-chat';
import {AIO_PREVIEW_COOKIE,verifyPreviewGrant} from '@/lib/aio/preview-access';
import {aioThreeLaunched} from '@/lib/aio/launch';
import {buildNoIndexSeo} from '@/lib/seo';
export const dynamic='force-dynamic';
export const metadata=buildNoIndexSeo('AIO 3 Early Access','AIO 3 chat with Snuzeiiii web research.','/aio/3/preview');
export default async function Page(){const jar=await cookies();if(!aioThreeLaunched()&&!verifyPreviewGrant(jar.get(AIO_PREVIEW_COOKIE)?.value||''))redirect('/aio/3#aio-three-early-access');return <div className="aio3-chat-page"><Aio3PreviewChat access="preview"/></div>;}
