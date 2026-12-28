'use client';

import { useEffect, useRef, useState } from 'react';
import { TradeRoutes } from './trade-routes';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Globe2, ChevronRight, ChevronLeft } from 'lucide-react';

const routes = [
  {name:'Overview', image:'/brand/alps.webp'},
  {name:'Sourcing', image:'/brand/commerce.webp'},
  {name:'Distribution', image:'/commerce-ocean.webp'},
] as const;

export function Horizon() {
  const [index,setIndex]=useState(0);
  const [visited,remember]=useState([0]);
  const hero = useRef<HTMLElement>(null);
  useEffect(()=>{
    const el=hero.current;
    if(!el) return;
    const enabled=window.matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
    let frame=0;
    function reset(){
      cancelAnimationFrame(frame);
      el?.style.removeProperty('--pan-x');
      el?.style.removeProperty('--pan-y');
    }
    function move(event:PointerEvent){
      if(!enabled.matches || event.pointerType==='touch')return;
      const {clientX,clientY}=event;
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>{
        if(!el)return;
        const rect=el.getBoundingClientRect();
        el.style.setProperty('--pan-x',((clientX-rect.left)/rect.width-.5)*20+'px');
        el.style.setProperty('--pan-y',((clientY-rect.top)/rect.height-.5)*12+'px');
      });
    }
    el.addEventListener('pointermove',move,{passive:true});
    el.addEventListener('pointerleave',reset);
    enabled.addEventListener('change',reset);
    return ()=>{
      reset();
      el.removeEventListener('pointermove',move);
      el.removeEventListener('pointerleave',reset);
      enabled.removeEventListener('change',reset);
    };
  },[]);
  function select(next:number){
    const position=(next+routes.length)%routes.length;
    remember(items=>items.includes(position)?items:[...items,position]);
    setIndex(position);
  }
  return <section ref={hero} className="ax-hero horizon" data-view={index} aria-label="Auronix Commerce" aria-roledescription="carousel">
    <div className="hz-landscape" aria-hidden="true">
      {routes.map((r,i)=>visited.includes(i)&&<div data-visible={index===i} key={r.name} style={{backgroundImage:'url('+r.image+')'}}/>)}
    </div>
    <div aria-hidden="true" className="hz-mist"/>
    <div className="ax-wrap ax-hero-grid">
      <div className="ax-hero-copy" aria-live="polite" aria-atomic="true">
      {index===0?<div className="hz-intro" key="overview">
        <span className="ax-kicker"><i/> FLORIDA-BASED · U.S. MARKETPLACE OPERATIONS</span><h1><span>Wholesale sourcing.</span><br/><span>Marketplace execution.</span><br/><em>Built for the U.S. market.</em></h1><p>Auronix Commerce connects wholesale procurement, product evaluation, and Amazon.com marketplace operations—with a clear path for qualified supplier partners.</p><div className="ax-actions"><Link href="/supplier" className="ax-btn ax-btn-mint">Become a supplier <ArrowUpRight size={18}/></Link><Link href="/solutions" className="ax-text-link">Explore our capabilities <ArrowRight size={17}/></Link>
      </div></div>:index===1?<div className="hz-intro" key="suppliers">
        <span className="ax-kicker"><i/>Supplier partnerships</span>
        <h1><span>What makes a product</span><br/><em>right for our catalog?</em></h1>
        <p>We review product categories, wholesale terms, and marketplace fit. Share your catalog or follow an application you’ve already started.</p>
        <div className="ax-actions"><Link className="ax-btn ax-btn-mint" href="/supplier">Supplier guide <ArrowUpRight size={18}/></Link><Link className="ax-text-link" href="/seller/application/track">Track an application <ArrowRight size={17}/></Link></div>
      </div>:<div className="hz-intro" key="distribution">
        <span className="ax-kicker"><i/>Marketplace operations</span>
        <h1><span>From warehouse</span><br/><em>to doorstep.</em></h1>
        <p>See how Auronix connects inventory, product listings and fulfillment for customers on Amazon.com.</p>
        <div className="ax-actions"><Link className="ax-btn ax-btn-mint" href="/marketplace-expertise">Marketplace expertise <ArrowUpRight size={18}/></Link><Link className="ax-text-link" href="/amazon-store">Explore AuronixDirect <ArrowRight size={17}/></Link></div>
      </div>}
      </div>
    </div>
    <TradeRoutes scene={index}/>
    <div className="ax-wrap hz-base">
      <div className="hz-geo"><Globe2 size={16}/><span>Florida, United States<small>Amazon.com · FBM / FBA fulfillment workflows</small></span></div>
      <div className="hz-dock" role="group" aria-label="Choose a chapter">
        <button type="button" onClick={()=>select(index-1)} aria-label="Previous chapter"><ChevronLeft size={18}/></button>
        <div className="hz-selector">
        {routes.map((r,i)=><button type="button" key={r.name} aria-pressed={index===i} onClick={()=>select(i)}>{r.name}</button>)}
        </div>
        <button type="button" onClick={()=>select(index+1)} aria-label="Next chapter"><ChevronRight size={18}/></button>
      </div>
      <a className="hz-family" href="#companies">Explore the Auronix family <ArrowRight size={16}/></a>
    </div>
  </section>
}
