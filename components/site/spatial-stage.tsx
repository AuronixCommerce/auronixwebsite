'use client';
import {useEffect,useRef} from 'react';
import {usePathname} from 'next/navigation';
import type {SpatialKind} from '@/lib/spatial/policy';
import {pageScene} from '@/lib/spatial/blueprints';
import {BusinessPoster} from './business-poster';

export function SpatialStage({size='page',className=''}:{kind?:SpatialKind;size?:'hero'|'page'|'mini';className?:string}){
 const pathname=usePathname()||'/',brief=pageScene(pathname);
 const viewport=useRef<HTMLDivElement>(null),host=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const element=viewport.current,node=host.current;if(!element||!node)return;
  let disposed=false,visible=false,loading=false,failed=false;
  let engine:ReturnType<typeof import('./spatial-engine').mountSpatialScene>|undefined;
  const query=matchMedia('(prefers-reduced-motion: reduce)');
  const sync=()=>{
   if(!visible){engine?.dispose();engine=undefined;return;}
   engine?.setReducedMotion(query.matches);
   if(disposed||engine||loading||failed)return;
   loading=true;
   void import('./spatial-engine').then(({mountSpatialScene})=>{
    if(disposed||!visible)return;
    engine=mountSpatialScene(node,()=>{failed=true;});engine.setReducedMotion(query.matches);
   }).catch(()=>{failed=true;element.dataset.spatialState='fallback';}).finally(()=>{loading=false;});
  };
  const observer=new IntersectionObserver(entries=>{visible=entries.some(entry=>entry.isIntersecting);sync();},{rootMargin:'60px'});
  observer.observe(element);sync();query.addEventListener('change',sync);
  return()=>{disposed=true;observer.disconnect();query.removeEventListener('change',sync);engine?.dispose();};
 },[pathname]);
 return <div className={`spatial-stage spatial-stage--${size} ${className}`} data-page-scene={brief.id} data-spatial-autoplay="true" style={{'--scene-accent':brief.accent} as React.CSSProperties}>
  <div className="spatial-scene-heading" aria-hidden="true"><span>{brief.title}</span><i/></div>
  <div ref={viewport} className="spatial-viewport" data-spatial-id={brief.id} aria-hidden="true"><BusinessPoster brief={brief}/><div ref={host} className="spatial-drawing"/></div>
  <div className="spatial-scene-labels" aria-hidden="true">{brief.labels.map(label=><span key={label}>{label}</span>)}</div>
 </div>;
}
