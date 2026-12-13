import {AioLaunchExperience} from '@/components/site/aio-launch';
import {buildSeo} from '@/lib/seo';
export const metadata=buildSeo({title:'Goodbye, AIO One',description:'The final chapter of AIO One. Join the countdown to the AIO website chat transition.',path:'/aio/one/goodbye'});
export default function GoodbyeAioOne(){return <AioLaunchExperience kind="farewell"/>;}
