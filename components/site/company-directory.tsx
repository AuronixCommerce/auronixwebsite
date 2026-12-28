'use client';

import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';

const properties = [
  { id: 'retail', name: 'AuronixDirect', category: 'U.S. retail', headline: 'AuronixDirect', summary: 'Our storefront on Amazon US. See the products we source from wholesale suppliers and bring to customers.', url: '/amazon-store', action: 'Explore the storefront' },
  { id: 'aio', name: 'AIO', category: 'Auronix Intelligence', headline: 'AIO', summary: 'Ask a question about working with Auronix, or use our API to build an assistant for your own product.', url: '/aio/chat', action: 'Chat with AIO', more: '/aio/developers', moreLabel: 'AIO for Developers' },
  { id: 'search', name: 'Snuzeiiii', category: 'Web search', headline: 'Snuzeiiii', summary: 'Search the web and follow the original sources behind AIO Overviews.', url: 'https://snuzeiiii.auronixcommerce.com/', action: 'Search the web', more: '/snuzeiiii', moreLabel: 'Discover Snuzeiiii' },
  { id: 'web', name: 'Websites', category: 'Web design & development', headline: 'Auronix Websites', summary: 'Plan a site for your business and review a free personalised homepage concept before committing to development.', url: 'https://websites.auronixcommerce.com/', action: 'Visit the studio', more: 'https://websites.auronixcommerce.com/demos', moreLabel: 'View live demos' },
  { id: 'film', name: 'Clipmoss', category: 'Product films', headline: 'Clipmoss Studio', summary: 'Share your product footage and explore short-form edits for Reels, TikTok and YouTube Shorts.', url: 'https://clipmoss.auronixcommerce.com/', action: 'Visit Clipmoss' },
  { id: 'lane', name: 'Kesar Lane', category: 'Retail brand', headline: 'Kesar Lane', summary: 'Explore the online shop we designed for our range of tools and everyday car accessories.', url: 'https://websites.auronixcommerce.com/work/kesar-lane', action: 'See the project' },
];

export function CompanyDirectory() {
  const [current, setCurrent] = useState(0);
  const tabs = useRef<HTMLDivElement>(null);
  const indexOf = (n: number) => (n + properties.length) % properties.length;
  function change(index: number, focus = false) {
    const next = indexOf(index);
    setCurrent(next);
    if (focus) tabs.current?.querySelectorAll('button')[next]?.focus({preventScroll: true});
  }
  return <section id="companies" className="ax-wrap parent-directory" aria-labelledby="family-heading">
    <div className="parent-directory-heading">
      <div><span className="ax-kicker">AURONIX COMMERCE LLC</span><h2 id="family-heading">The Auronix family.</h2></div>
      <div className="parent-controls">
        <span aria-live="polite" aria-atomic="true"><span className="sr-only">{properties[current].headline} </span>0{current+1} / 0{properties.length}</span>
        <button type="button" aria-label="Previous brand" onClick={()=>change(current-1)}><ArrowLeft size={20}/></button>
        <button type="button" aria-label="Next brand" onClick={()=>change(current+1)}><ArrowRight size={20}/></button>
      </div>
    </div>
    <div className="parent-tabs" ref={tabs} role="tablist" aria-label="Brands and products">
      {properties.map((item,i)=><button key={item.id} type="button" role="tab"
        id={'company-'+item.id} aria-controls={'panel-'+item.id} aria-selected={i===current} tabIndex={i===current?0:-1}
        onClick={()=>change(i)} onKeyDown={event=>{
          const next: Record<string,number> = {ArrowLeft:i-1,ArrowRight:i+1,ArrowDown:i+1,ArrowUp:i-1,Home:0,End:properties.length-1};
          if(Object.prototype.hasOwnProperty.call(next,event.key)){ event.preventDefault();change(next[event.key],true); }
        }}><small aria-hidden="true">0{i+1}</small>{item.name}<ArrowUpRight size={16} aria-hidden="true"/></button>)}
    </div>
    {properties.map((item,i)=><div className={'parent-feature pf-'+item.id} key={item.id} id={'panel-'+item.id}
      role="tabpanel" aria-labelledby={'company-'+item.id} tabIndex={0} hidden={i!==current}>
      <div aria-hidden="true" className="pf-cover"><i/><i/><i/></div>
      <div className="pf-text">
        <span>{item.category}</span><h3>{item.headline}</h3><p>{item.summary}</p>
        <div><Link href={item.url}>{item.action} <ArrowUpRight size={17}/></Link>
        {item.more && <Link href={item.more}>{item.moreLabel} <ArrowRight size={16}/></Link>}</div>
      </div>
    </div>)}
  </section>;
}

