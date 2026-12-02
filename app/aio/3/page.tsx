import Link from 'next/link';
import {AioNextHero} from '@/components/site/aio-next';
import {buildSeo} from '@/lib/seo';
import {ArrowUpRight,Mail,MessageSquare,Users} from 'lucide-react';
export const metadata=buildSeo({title:'AIO 3 — Coming soon',description:'The next chapter of AIO. Request consideration for limited early access, with invitations reviewed by the Auronix team.',path:'/aio/3'});
export default function AioThreePage(){
 return <div className="aio-next-page"><AioNextHero/><section className="ax-wrap aio-next-steps" aria-label="How early access works">{[
  {icon:MessageSquare,n:'01',title:'Tell us what you’re building.',text:'Send an early-access request with the workflows you want to explore and how AIO could help.'},
  {icon:Users,n:'02',title:'A small group. A thoughtful start.',text:'The team will review requests as we prepare limited access. Invitations will depend on availability.'},
  {icon:Mail,n:'03',title:'Hear from Auronix directly.',text:'If selected, you’ll receive next steps at your reply email. There is no published launch date yet.'},
 ].map(({icon:Icon,n,title,text})=><article key={n}><span>{n}<Icon size={19}/></span><h2>{title}</h2><p>{text}</p></article>)}</section><section className="ax-wrap aio-next-note"><h2>A clear promise, before the preview.</h2><p>Features, model availability, pricing and API access will be announced when confirmed. Existing AIO modes remain available while we prepare the next release.</p><Link href="/whats-new" className="ax-text-link">Follow public updates <ArrowUpRight size={16}/></Link></section></div>;
}
