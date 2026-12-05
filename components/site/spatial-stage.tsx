'use client';

import {useEffect, useRef, useState} from 'react';
import {usePathname} from 'next/navigation';
import {Pause, Play} from 'lucide-react';
import {SPATIAL_CAPTIONS, SPATIAL_EVENT, SPATIAL_STORAGE, spatialKind, spatialSeed, type SpatialKind} from '@/lib/spatial/policy';

export function SpatialStage({kind, size='page', className='', controls=false}: {kind?:SpatialKind;size?:'hero'|'page'|'mini';className?:string;controls?:boolean}) {
  const pathname=usePathname() || '/';
  const variant=kind || spatialKind(pathname);
  const [paused,setPaused]=useState(false),[reduced,setReduced]=useState(false),[available,setAvailable]=useState(true);
  const viewport=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const element=viewport.current,node=canvas.current;
    if(!element||!node)return;
    let disposed=false,visible=false,loading=false,failed=false;
    let engine:ReturnType<typeof import('./spatial-engine').mountSpatialScene>|undefined;
    const connection=navigator as Navigator & {connection?:{saveData?:boolean};deviceMemory?:number};
    const constrained=Boolean(connection.connection?.saveData)||(connection.deviceMemory!==undefined&&connection.deviceMemory<2)||matchMedia('(forced-colors: active)').matches;

    const query=matchMedia('(prefers-reduced-motion: reduce)');
    const sync=()=>{
      let manual=false;
      try{manual=localStorage.getItem(SPATIAL_STORAGE)==='1';}catch{}
      setReduced(query.matches);setPaused(manual);
      const disabled=query.matches||constrained;
      setAvailable(!disabled&&!failed);
      if(disabled||!visible){engine?.dispose();engine=undefined;return;}
      engine?.pause(manual);
      if(disposed||engine||loading||failed)return;
      loading=true;
      void import('./spatial-engine').then(({mountSpatialScene})=>{
        if(disposed||!visible||query.matches)return;
        engine=mountSpatialScene(node,()=>{failed=true;setAvailable(false);});
        let current=manual;try{current=localStorage.getItem(SPATIAL_STORAGE)==='1';}catch{}
        engine.pause(current);
      }).catch(()=>{failed=true;setAvailable(false);}).finally(()=>{loading=false;});
    };
    const observer=new IntersectionObserver(entries=>{visible=entries.some(entry=>entry.isIntersecting);sync();},{rootMargin:'80px'});
    observer.observe(element);sync();
    query.addEventListener('change',sync);window.addEventListener(SPATIAL_EVENT,sync);window.addEventListener('storage',sync);
    return()=>{disposed=true;observer.disconnect();query.removeEventListener('change',sync);window.removeEventListener(SPATIAL_EVENT,sync);window.removeEventListener('storage',sync);engine?.dispose();};
  },[pathname,variant]);
  return <div className={`spatial-stage spatial-stage--${size} spatial-stage--${variant} ${className}`} data-spatial-kind={variant}>
    <div ref={viewport} className="spatial-viewport" data-spatial-scene={variant} data-spatial-seed={spatialSeed(pathname)} data-spatial-opacity="1" aria-hidden="true">
      <div className="spatial-grid"/>
      <div className="spatial-fallback"><i className="spatial-fallback-orbit"/><i className="spatial-fallback-orbit"/><span className="spatial-fallback-o"/>{[0,1,2,3].map(n=><i className={`spatial-fallback-block spatial-fallback-block-${n}`} key={n}/>)}</div>
      <canvas ref={canvas} className="spatial-scene-canvas" tabIndex={-1}/>
    </div>
    {size==='hero'&&<><div className="spatial-coordinate" aria-hidden="true"><span>AURONIX / CONNECTED COMMERCE</span><span>01 — ∞</span></div><div className="spatial-floating-label spatial-label-source">Source<span>Supplier relationships</span></div><div className="spatial-floating-label spatial-label-market">Connect<span>Marketplace opportunity</span></div><div className="spatial-scene-caption"><span className="spatial-caption-line"/><p>{SPATIAL_CAPTIONS[variant]}</p></div></>}
    {controls&&available&&<button type="button" className="spatial-motion-toggle" disabled={reduced} aria-label={reduced?'3D motion reduced by your device preference':paused?'Play 3D animations':'Pause 3D animations'} title={reduced?'Your reduced-motion preference is respected':paused?'Play 3D animations':'Pause 3D animations'} aria-pressed={paused||reduced} onClick={()=>{
      try{localStorage.setItem(SPATIAL_STORAGE,paused?'0':'1');}catch{}
      setPaused(!paused);window.dispatchEvent(new CustomEvent(SPATIAL_EVENT,{detail:{paused:!paused}}));
    }}>{paused||reduced?<Play size={14}/>:<Pause size={14}/>}<span>{reduced?'Reduced motion':paused?'Play 3D':'Pause 3D'}</span></button>}
  </div>;
}
