'use client';

import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { TradeRoutes } from './trade-routes';
import Link from 'next/link';
import { ArrowUpRight, ImageIcon, Orbit } from 'lucide-react';
import { SpatialStage } from './spatial-stage';

const chapters = [
  {matches:/^\/(seller|supplier|partners|partner-portal|become-a-supplier|our-process|partnership-call)/,
    art:'goods', label:'Supplier partnerships', href:'/seller/application/track', action:'Track an application'},
  {matches:/^\/(solutions|marketplace-expertise|why-work-with-us|guides?|blog)/,
    art:'freight', label:'Marketplace operations', href:'/supplier', action:'Become a supplier'},
  {matches:/^\/(contact|help|faq|support|status)/,art:'summit',label:'Auronix support',href:'/aio/chat',action:'Ask AIO'},
  {matches:/^\/(privacy|cookie|terms|disclaimer|company-verification)/,art:'goods',label:'Company information',href:'/contact',action:'Contact Auronix'},
  {matches:/.*/,art:'summit',label:'Auronix Commerce LLC',href:'/#companies',action:'Explore our family'}
];

export function ChapterArt(){
  const path=usePathname()||'/';
  const chapter=chapters.find(item=>item.matches.test(path))!;
  const [diagram,toggle]=useState(false);
  return <div className="chapter-art" data-art={chapter.art}>
    <div className="chapter-frame">
      {diagram ? <SpatialStage/> : <div className="chapter-print" aria-hidden="true"><TradeRoutes compact/><span>{chapter.label}</span></div>}
    </div>
    <div className="chapter-tools">
      <Link href={chapter.href===path?'/contact':chapter.href}>{chapter.href===path?'Contact Auronix':chapter.action} <ArrowUpRight size={16}/></Link>
      <button type="button" onClick={()=>toggle(!diagram)} aria-pressed={diagram}>
        {diagram ? <><ImageIcon size={16}/> Photo</> : <><Orbit size={16}/> Motion view</>}
      </button>
    </div>
  </div>
}
