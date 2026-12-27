import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Plus } from 'lucide-react';
import { AmazonLink } from '@/components/site/amazon-link';
import { SiteIntelligence } from '@/components/site/site-intelligence';

const stages = [
 ['Product sourcing','Share your catalog, wholesale pricing, minimum order quantities and any restrictions on where products can be sold. We review the fit for our U.S. retail channels.','/supplier','Send your catalog'],
 ['Marketplace preparation','We check product identifiers, listing details and packaging requirements before planning an order.','/marketplace-expertise','Explore marketplace operations'],
 ['Order fulfillment','Depending on the product and the order, we ship directly to customers or use Fulfillment by Amazon.','/our-process','See our process'],
 ['Ongoing supply','We review stock levels, product performance and lead times to decide when to reorder.','/partners','Partner with us']
];
const network = [
 ['Auronix Websites','Custom websites and online stores','https://websites.auronixcommerce.com'],
 ['Clipmoss Studio','Short-form product video editing','https://clipmoss.auronixcommerce.com'],
 ['Snuzeiiii','AI-assisted web search','/snuzeiiii'],
 ['Auronix Intelligence','AI tools and chat','/aio']
];

export default function Home(){
 return <div className="co-home">
  <section className="co-cover">
   <div className="co-sea" aria-hidden="true" />
   <div className="co-wrap co-intro">
    <div className="co-caption">Auronix Commerce LLC <i/> Florida, USA</div>
    <h1><span>From supplier</span><span>to <em>storefront.</em></span></h1>
    <p>We buy wholesale from brands and distributors and sell to customers across the United States through AuronixDirect.</p>
    <div className="co-actions">
     <Link href="/supplier" className="co-button">Become a supplier <ArrowUpRight/></Link>
     <Link href="/solutions" className="co-button co-clear">Explore solutions <ArrowRight/></Link>
    </div>
   </div>
   <nav aria-label="Quick links" className="co-strip co-wrap">
    {[['Track application','/seller/application/track'],['Partner portal','/partner-portal'],['Amazon store','/amazon-store']].map(([title,href])=><Link key={title} href={href}>{title}<ArrowUpRight/></Link>)}
   </nav>
  </section>
  <section className="co-wrap co-pair">
    <div><div className="co-caption">Our process</div><h2>How we work<br/>with suppliers.</h2>
     <Link className="co-link" href="/about">About Auronix <ArrowRight/></Link></div>
    <div className="co-steps">{stages.map(([label,body,href,action],index)=><details key={label} open={index===0}>
     <summary><small>0{index+1}</small>{label}<Plus/></summary>
     <div><p>{body}</p><Link className="co-link" href={href}>{action}<ArrowRight/></Link></div>
    </details>)}</div>
  </section>
  <section className="co-retail"><div className="co-wrap">
    <div><div className="co-caption">Our retail storefront</div><h2>AuronixDirect</h2><p>Explore our current selection on Amazon US.</p></div>
    <AmazonLink/>
  </div></section>
  <section className="co-wrap co-pair">
   <div><div className="co-caption">Beyond retail</div><h2>Inside Auronix.</h2><p>Meet the studios and digital products we build alongside our commerce business.</p></div>
   <div className="co-network">{network.map(([title,body,href])=><Link href={href} key={href}><span>{title}<small>{body}</small></span><ArrowUpRight/></Link>)}</div>
  </section>
  <SiteIntelligence featured/>
  <section className="co-wrap co-end"><h2>Have a catalog to share?</h2><Link className="co-button" href="/contact">Contact our team <ArrowRight/></Link></section>
 </div>
}