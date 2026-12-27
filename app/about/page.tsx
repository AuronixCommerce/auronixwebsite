import type { Metadata } from 'next';
import { SiteLayout } from '@/components/site/site-layout';
import { PageHeader } from '@/components/site/page-header';
import { Section } from '@/components/site/section';

import { CTASection } from '@/components/site/cta-section';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About Auronix Commerce LLC',
  description:
    'Auronix Commerce LLC is a modern commerce company focused on procurement, supplier relationships, distribution, and marketplace operations.',
  alternates: { canonical: '/about' },
};


export default function AboutPage(){
return <SiteLayout>
<PageHeader eyebrow="About Auronix" title="The company behind AuronixDirect." description="Auronix Commerce LLC is a Florida-based online retailer. We buy branded products at wholesale and resell them to U.S. customers."/>
<Section>
<div className="co-story">
{[
 ['01','What we buy','We review wholesale catalogs from brands and distributors. Product identifiers, pricing, order quantities and marketplace policies help us decide which products fit our store.','/supplier','Become a supplier'],
 ['02','Where we sell','AuronixDirect is our retail storefront on Amazon US. We handle listing details, stock planning and fulfillment, either directly or through Fulfillment by Amazon.','/amazon-store','Visit our storefront'],
 ['03','What we build','Our work also includes Auronix Websites for web design, Clipmoss Studio for product videos, Snuzeiiii for search and Auronix Intelligence for AI assistance.','/aio','Meet Auronix Intelligence']
].map(([n,title,body,url,label])=><article key={n}><small>{n}</small><h2>{title}</h2><div><p>{body}</p><Link href={url} className="co-link">{label}</Link></div></article>)}
</div></Section>
<CTASection title="Talk to our team." description="Contact us about your catalog, distribution terms or an existing partnership." buttonText="Contact Auronix" buttonHref="/contact"/>
</SiteLayout>
}