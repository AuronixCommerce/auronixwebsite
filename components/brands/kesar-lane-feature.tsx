import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { KESAR_LANE as brand } from '@/lib/brands/kesar-lane';
import styles from './kesar-lane.module.css';

export function KesarLaneWordmark({className = ''}:{className?:string}) {
  return <Image className={`${styles.wordmark} ${className}`} src={`${brand.assets}/wordmark.jpg`} width={695} height={90} alt="Kesar Lane" sizes="(max-width: 600px) 240px, 320px"/>;
}

export function KesarLaneToolkit({className = '',priority = false}:{className?:string;priority?:boolean}) {
  return <picture className={className}>
    <source srcSet={`${brand.assets}/toolkit-640.jpg 640w, ${brand.assets}/toolkit-1280.jpg 1254w`} sizes="(max-width: 760px) 90vw, 560px"/>
    <Image src={`${brand.assets}/toolkit-1280.jpg`} width={1254} height={1254} alt="Open red 46-Piece Repair Toolkit with sockets, driver bits and a ratchet arranged in its carry case" priority={priority}/>
  </picture>;
}

export function KesarLaneFeature() {
  return <section className={styles.feature} aria-labelledby="kesar-feature-heading" data-feedback-label="Kesar Lane featured brand">
    <div className={styles.wrap}>
      <div className={styles.featureGrid}>
        <div className={styles.featureCopy}>
          <span className={styles.eyebrow}>OUR BRANDS / KESAR LANE</span>
          <KesarLaneWordmark/>
          <h2 id="kesar-feature-heading">Everyday car essentials,<br/>by Kesar Lane.</h2>
          <p>Kesar Lane is an Auronix Commerce retail brand for shoppers in Pakistan. Explore practical tools and car essentials, with Cash on Delivery available on eligible orders.</p>
          <div className={styles.actions}>
            <Link className={styles.primary} href={brand.path}>Explore Kesar Lane <ArrowRight size={18} aria-hidden="true"/></Link>
            <a className={styles.secondary} href={brand.store} target="_blank" rel="noopener noreferrer">Visit Store <ArrowUpRight size={18} aria-hidden="true"/><span className="sr-only"> (opens in a new tab)</span></a>
          </div>
        </div>
        <div className={styles.featureVisual}>
          <Image className={styles.brandBackdrop} src={`${brand.assets}/brand-artwork.jpg`} alt="" fill sizes="(max-width: 760px) 100vw, 50vw"/>
          <div className={styles.productMount}><KesarLaneToolkit/></div>
          <div className={styles.visualCaption}><span>AURONIX COMMERCE / RETAIL</span><span>Pakistan</span></div>
        </div>
      </div>
      <div className={styles.featureFoot}><span>A practical addition to the Auronix family.</span><span>Car essentials. Tools. Everyday use.</span></div>
    </div>
  </section>;
}
