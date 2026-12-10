import Link from 'next/link';
import { SNUZEIIII_SEARCH_URL } from '@/lib/snuzeiiii';
export function SnuzeiiiiPromo() {
  return <section className="sn-promo ax-wrap" aria-labelledby="snuzeiiii-promo-title">
    <div className="sn-promo-art" aria-hidden="true"><span/><span/><img src="/snuzeiiii/mark.svg" alt="" width="104" height="104"/></div>
    <div className="sn-promo-copy"><span className="sn-eyebrow">PROUDLY INTRODUCING · BY AURONIX</span><h2 id="snuzeiiii-promo-title">Meet Snuzeiiii.<br/>Your curiosity, set free.</h2><p>Our free search experience, with smart search tools and AIO Overviews that bring the sources along.</p><div className="sn-actions"><Link href="/snuzeiiii" className="sn-button">Discover Snuzeiiii</Link><a href={SNUZEIIII_SEARCH_URL} className="sn-link" target="_top">Start searching</a></div></div><span className="sn-promo-label">WEB · IMAGES · NEWS · VIDEOS</span>
  </section>;
}
