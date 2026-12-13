import { AioChatWorkspace } from '@/components/site/aio-chat-workspace';
import { buildSeo } from '@/lib/seo';
export const metadata=buildSeo({title:'Chat with AIO',description:'A dedicated workspace for the AIO assistant and its selectable chat modes. Get answers, manage reply preferences, and save your conversation.',path:'/aio/chat'});
export default function AioChatPage(){return <AioChatWorkspace/>;}
