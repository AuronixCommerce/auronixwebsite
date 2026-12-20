import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Package, Truck, RotateCcw } from 'lucide-react';
import { buildSeo } from '@/lib/seo';
import { KESAR_LANE as brand } from '@/lib/brands/kesar-lane';
import { KesarLaneToolkit, KesarLaneWordmark } from '@/components/brands/kesar-lane-feature';
import styles from '@/components/brands/kesar-lane.module.css';

export const metadata = {
  ...buildSeo({title:'Kesar Lane | Auronix Commerce',description:'Meet Kesar Lane, Auronix Commerce’s Pakistan-focused retail brand for everyday car essentials and practical tools. Explore the brand, toolkit and storefront.',path:brand.path,image:`${brand.path}/opengraph-image`,keywords:['Kesar Lane','car essentials Pakistan','practical tools','46-Piece Repair Toolkit']}),
  title: {absolute:'Kesar Lane | Auronix Commerce'},
};

export default function KesarLanePage() {
  return <div className={styles.page}>
    <section className={styles.hero} aria-labelledby="kesar-title">
      <div className={styles.wrap}>
        <div className={styles.breadcrumb}><Link href="/">Auronix Commerce</Link><span aria-hidden="true">/</span><span>Kesar Lane</span></div>
        <div className={styles.heroGrid}>
          <div className={styles.heroCopy}>
            <span className={styles.eyebrow}>A retail brand by Auronix Commerce LLC</span>
            <KesarLaneWordmark/>
            <h1 id="kesar-title">Everyday car<br/><em>essentials.</em></h1>
            <p>Practical tools. Useful accessories. A retail brand built around the everyday needs of shoppers in Pakistan.</p>
            <div className={styles.actions}>
              <a className={styles.primary} href={brand.store} target="_blank" rel="noopener noreferrer">Shop Kesar Lane <ArrowUpRight size={18} aria-hidden="true"/><span className="sr-only"> (opens in a new tab)</span></a>
              <a className={styles.secondary} href="#storefront">See the storefront <ArrowRight size={18} aria-hidden="true"/></a>
            </div>
          </div>
          <div className={styles.heroVisual}>
            <Image className={styles.brandBackdrop} src={`${brand.assets}/brand-artwork.jpg`} alt="" fill priority sizes="(max-width: 760px) 100vw, 50vw"/>
            <div className={styles.heroProduct}><KesarLaneToolkit priority/></div>
            <span className={styles.heroVisualLabel}>FOR THE CAR. THE GARAGE. THE EVERYDAY.</span>
          </div>
        </div>
        <nav className={styles.sectionNav} aria-label="Kesar Lane page sections"><a href="#the-idea">The idea</a><a href="#storefront">The storefront</a><a href="#the-toolkit">The toolkit</a><a href="#shopping-details">Shopping details</a><span>PART OF AURONIX COMMERCE</span></nav>
      </div>
    </section>

    <section className={`${styles.wrap} ${styles.idea}`} id="the-idea" aria-labelledby="kesar-idea-heading">
      <div><span className={styles.eyebrow}>THE IDEA BEHIND THE BRAND</span><h2 id="kesar-idea-heading">Useful things.<br/>A clear purpose.</h2></div>
      <div className={styles.ideaText}><p className={styles.lead}>A tool for a small repair. An accessory that earns its place in the car. Everyday essentials should start with an everyday need.</p><p>Auronix built Kesar Lane to bring that focus to a Pakistan-facing retail store. The brand centres on practical tools and car accessories, with product details that help shoppers decide what suits the job.</p><div className={styles.parentNote}><span>AURONIX COMMERCE LLC</span><p>The parent brand behind Kesar Lane. Discover the story here; browse products and place orders in the Kesar Lane store.</p></div></div>
    </section>

    <section className={styles.walkthrough} id="storefront" aria-labelledby="storefront-heading">
      <div className={styles.wrap}>
        <div className={styles.sectionHeading}><div><span className={styles.eyebrow}>A LOOK INSIDE</span><h2 id="storefront-heading">Meet the storefront.</h2></div><p>From the first look to the product details, a focused place to find something useful.</p></div>
        <div className={styles.walkGrid}>
          <figure className={styles.homeCapture}><div className={styles.browserFrame}><span aria-hidden="true"><i/><i/><i/></span><span>kesarlane.myshopify.com</span><ArrowUpRight size={15} aria-hidden="true"/></div><Image src={`${brand.assets}/storefront-home.jpg`} width={1350} height={635} alt="Kesar Lane storefront homepage with its original orange-and-cream artwork, wordmark and Shop Now button" sizes="(max-width: 760px) 92vw, 62vw"/><figcaption><strong>A warm welcome.</strong><span>The Kesar Lane homepage, with the brand’s original artwork and a direct route to the catalogue.</span></figcaption></figure>
          <figure className={styles.productCapture}><div className={styles.galleryCapture}><Image src={`${brand.assets}/storefront-product.jpg`} width={850} height={860} alt="Cropped view of the live toolkit product page showing the Kesar Lane header and product image gallery" sizes="(max-width: 760px) 92vw, 35vw"/></div><figcaption><strong>A closer look at the kit.</strong><span>Real product photography and gallery views on the 46-Piece Repair Toolkit page.</span></figcaption></figure>
          <figure className={styles.codCapture}><div><span className={styles.eyebrow}>A FAMILIAR WAY TO PAY</span><h3>Cash on Delivery.</h3><p>Available on eligible orders. Check the store for the payment options offered when you order.</p></div><div><Image src={`${brand.assets}/storefront-cod.jpg`} width={405} height={65} alt="The Buy with Cash on Delivery button shown on Kesar Lane’s toolkit product page" sizes="(max-width: 760px) 82vw, 405px"/><figcaption>A detail from the live product page.</figcaption></div></figure>
        </div>
        <p className={styles.captureNote}>Storefront views captured in December 2026. Visit the live store for current products and shopping information.</p>
        <a className={styles.textLink} href={brand.store} target="_blank" rel="noopener noreferrer">Explore the live storefront <ArrowUpRight size={18} aria-hidden="true"/><span className="sr-only"> (opens in a new tab)</span></a>
      </div>
    </section>

    <section className={styles.toolkit} id="the-toolkit" aria-labelledby="toolkit-heading"><div className={`${styles.wrap} ${styles.toolkitGrid}`}>
      <div className={styles.toolkitPhoto}><KesarLaneToolkit/><span>THE 46-PIECE REPAIR TOOLKIT</span></div>
      <div className={styles.toolkitCopy}><span className={styles.eyebrow}>FEATURED IN THE STORE</span><h2 id="toolkit-heading">A small kit.<br/>For everyday fixes.</h2><p>The 46-Piece Repair Toolkit brings sockets, driver bits and a ratchet together in a compact carry case. A practical starting point for common adjustments around the home, garage or car.</p><ul><li>Tools organised together in one case</li><li>Easy to keep on a shelf or close at hand</li><li>Check sizes and compatibility before ordering</li></ul><a className={styles.lightButton} href={brand.toolkit} target="_blank" rel="noopener noreferrer">View the 46-Piece Repair Toolkit <ArrowUpRight size={18} aria-hidden="true"/><span className="sr-only"> (opens in a new tab)</span></a><p className={styles.productNote}>Current specifications, price and availability are shown in the Kesar Lane store.</p></div>
    </div></section>

    <section className={`${styles.wrap} ${styles.shopping}`} id="shopping-details" aria-labelledby="shopping-heading">
      <div className={styles.sectionHeading}><div><span className={styles.eyebrow}>BEFORE YOU ORDER</span><h2 id="shopping-heading">A few useful details.</h2></div><p>Shopping takes place with Kesar Lane. Review the store’s current information before placing an order.</p></div>
      <div className={styles.shoppingGrid}>
        <article><Package size={25} strokeWidth={1.5} aria-hidden="true"/><h3>Cash on Delivery</h3><p>Cash on Delivery is available on eligible orders. Review the payment options in the store when you order.</p><a href={brand.shopping} target="_blank" rel="noopener noreferrer">Payment information <ArrowUpRight size={16} aria-hidden="true"/><span className="sr-only"> (opens in a new tab)</span></a></article>
        <article><Truck size={25} strokeWidth={1.5} aria-hidden="true"/><h3>Delivery in Pakistan</h3><p>Check the store’s delivery information and confirm availability for your address before placing an order.</p><a href={brand.shopping} target="_blank" rel="noopener noreferrer">Delivery information <ArrowUpRight size={16} aria-hidden="true"/><span className="sr-only"> (opens in a new tab)</span></a></article>
        <article><RotateCcw size={25} strokeWidth={1.5} aria-hidden="true"/><h3>Returns, explained</h3><p>You can request a return within 30 days of receiving your order. Contact Kesar Lane before sending an item back.</p><a href={brand.returns} target="_blank" rel="noopener noreferrer">Read the returns policy <ArrowUpRight size={16} aria-hidden="true"/><span className="sr-only"> (opens in a new tab)</span></a></article>
      </div>
    </section>

    <section className={styles.closing}><div className={styles.wrap}><KesarLaneWordmark/><span className={styles.eyebrow}>YOUR NEXT EVERYDAY ESSENTIAL</span><h2>Explore the<br/>Kesar Lane store.</h2><a className={styles.primary} href={brand.store} target="_blank" rel="noopener noreferrer">Explore the Kesar Lane store <ArrowUpRight size={18} aria-hidden="true"/><span className="sr-only"> (opens in a new tab)</span></a><Link className={styles.backLink} href="/">Back to Auronix Commerce</Link></div></section>
  </div>;
}
