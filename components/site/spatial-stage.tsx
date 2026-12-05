'use client';

import {useEffect, useState} from 'react';
import {usePathname} from 'next/navigation';
import {Pause, Play} from 'lucide-react';
import {SPATIAL_CAPTIONS, SPATIAL_EVENT, SPATIAL_STORAGE, spatialKind, spatialSeed, type SpatialKind} from '@/lib/spatial/policy';

export function SpatialStage({kind, size='page', className='', controls=false}: {kind?:SpatialKind;size?:'hero'|'page'|'mini'|'edge';className?:string;controls?:boolean}) {
  const pathname=usePathname() || '/';
  const variant=kind || spatialKind(pathname);
  const [paused,setPaused]=useState(false),[reduced,setReduced]=useState(false),[mounted,setMounted]=useState(false);
  useEffect(()=>{
    setMounted(true);
    const query=matchMedia('(prefers-reduced-motion: reduce)');
    const sync=()=>{setReduced(query.matches);try{setPaused(localStorage.getItem(SPATIAL_STORAGE)==='1');}catch{}};
    sync();query.addEventListener('change',sync);window.addEventListener(SPATIAL_EVENT,sync);window.addEventListener('storage',sync);
    return()=>{query.removeEventListener('change',sync);window.removeEventListener(SPATIAL_EVENT,sync);window.removeEventListener('storage',sync);};
  },[]);
  return <div className={`spatial-stage spatial-stage--${size} spatial-stage--${variant} ${className}`} data-spatial-kind={variant}>
    <div className="spatial-viewport" data-spatial-scene={mounted?variant:undefined} data-spatial-seed={spatialSeed(pathname)} data-spatial-opacity={size==='edge' ? '.12' : '1'} aria-hidden="true">
      <div className="spatial-grid"/>
      <div className="spatial-fallback"><i className="spatial-fallback-orbit"/><i className="spatial-fallback-orbit"/><span className="spatial-fallback-o"/>{[0,1,2,3].map(n=><i className={`spatial-fallback-block spatial-fallback-block-${n}`} key={n}/>)}</div>
    </div>
    {size==='hero'&&<><div className="spatial-coordinate" aria-hidden="true"><span>AURONIX / CONNECTED COMMERCE</span><span>01 — ∞</span></div><div className="spatial-floating-label spatial-label-source">Source<span>Supplier relationships</span></div><div className="spatial-floating-label spatial-label-market">Connect<span>Marketplace opportunity</span></div><div className="spatial-scene-caption"><span className="spatial-caption-line"/><p>{SPATIAL_CAPTIONS[variant]}</p></div></>}
    {controls&&<button type="button" className="spatial-motion-toggle" disabled={reduced} aria-label={reduced?'3D motion reduced by your device preference':paused?'Play 3D animations':'Pause 3D animations'} title={reduced?'Your reduced-motion preference is respected':paused?'Play 3D animations':'Pause 3D animations'} aria-pressed={paused||reduced} onClick={()=>{
      try{localStorage.setItem(SPATIAL_STORAGE,paused?'0':'1');}catch{}
      setPaused(!paused);window.dispatchEvent(new CustomEvent(SPATIAL_EVENT,{detail:{paused:!paused}}));
    }}>{paused||reduced?<Play size={14}/>:<Pause size={14}/>}<span>{reduced?'Reduced motion':paused?'Play 3D':'Pause 3D'}</span></button>}
  </div>;
}
