import Link from 'next/link';
import { Search, Sparkles, SlidersHorizontal, Bookmark } from 'lucide-react';
import { SNUZEIIII_SEARCH_URL } from '@/lib/snuzeiiii';
import { SnuzeiiiiBrand } from './snuzeiiii-brand';
import { SnuzeiiiiExperience } from './snuzeiiii-experience';
export function SnuzeiiiiPromo() {
  return <section className="sn-promo sn-promo-expanded ax-wrap" aria-labelledby="snuzeiiii-promo-title">
    <div className="sn-promo-copy"><span className="sn-eyebrow">PROUDLY INTRODUCING · BY AURONIX</span><SnuzeiiiiBrand className="sn-promo-brand"/><h2 id="snuzeiiii-promo-title">Your curiosity.<br/><em>Set free.</em></h2><p>Meet Snuzeiiii, our free search experience. Discover the web with smart search tools and AIO Overviews that keep the sources close.</p><div className="sn-promo-features"><Link href="/snuzeiiii#aio-overview"><Sparkles size={16}/>AIO Overviews</Link><Link href="/snuzeiiii#explore"><SlidersHorizontal size={16}/>Smart search</Link><Link href="/snuzeiiii#search-tools"><Bookmark size={16}/>Saved finds</Link></div><div className="sn-actions"><a href={SNUZEIIII_SEARCH_URL} className="sn-button" target="_top"><Search size={17}/> Search free</a><Link href="/snuzeiiii" className="sn-link">Discover Snuzeiiii</Link></div></div>
    <div className="sn-promo-art-v2"><SnuzeiiiiExperience variant="hero"/></div>
  </section>;
}
