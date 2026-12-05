import {RouteArtwork} from '@/components/site/route-artwork';
import Link from 'next/link';
import {ArrowUpRight,ArrowRight} from 'lucide-react';
import {AuronixMark} from './auronix-mark';

export function AioNextPreview({compact=false}:{compact?:boolean}){
 return <aside className={`aio-next-preview${compact?' is-compact':''}`} data-feedback-label="AIO 3 early access announcement"><div className="aio-next-symbol"><AuronixMark/><span>3</span></div><div><span className="aio-next-status"><i/>COMING SOON · LIMITED EARLY ACCESS</span><h2>The next chapter. AIO 3.</h2><p>Be part of what comes next. Early access will open in limited waves.</p></div><Link href="/aio/3">Explore AIO 3 <ArrowUpRight size={17}/></Link></aside>;
}

export function AioNextHero(){
 return <section className="aio-next-hero ax-wrap" data-feedback-label="AIO 3 announcement"><span className="aio-next-status"><i/>COMING SOON · LIMITED EARLY ACCESS</span><div className="aio-next-hero-mark"><AuronixMark/><span>3</span></div><h1>Something next.<br/><em>Something AIO.</em></h1><RouteArtwork/><p>AIO 3 is the next chapter of the Auronix assistant experience. We’re preparing a limited early-access release, shaped by the people who use it.</p><div className="aio-next-actions"><Link href="/support/contact?from=aio3" className="ax-btn">Request early access <ArrowRight size={17}/></Link><Link href="/aio/chat" className="ax-btn ax-btn-secondary">Use AIO today <ArrowUpRight size={17}/></Link></div><p className="aio-next-fine">Requests are reviewed by the Auronix team. A request does not guarantee an invitation. AIO 3 is not yet available in chat or the API.</p></section>;
}
