import {AioLaunchExperience} from '@/components/site/aio-launch';
import {buildSeo} from '@/lib/seo';
export const metadata=buildSeo({title:'Hello, AIO 3 — The next chapter',description:'Meet AIO 3, the next considered website chat mode. Count down to December 20, 2026.',path:'/aio/3'});
export default function AioThreePage(){return <AioLaunchExperience kind="welcome"/>;}
