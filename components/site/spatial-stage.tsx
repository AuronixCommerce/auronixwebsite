'use client';
import {useEffect,useRef,useState} from 'react';
import {usePathname} from 'next/navigation';
import {Pause,Play} from 'lucide-react';
import {SPATIAL_EVENT,SPATIAL_STORAGE,type SpatialKind} from '@/lib/spatial/policy';
import {pageScene} from '@/lib/spatial/blueprints';
import {BusinessPoster} from './business-poster';

export function SpatialStage({size='page',className='',controls=false}:{kind?:SpatialKind;size?:'hero'|'page'|'mini';className?:string;controls?:boolean}){
 const pathname=usePathname()||'/',brief=pageScene(pathname);
 const viewport=useRef<HTMLDivElement>(null),host=useRef<HTMLDivElement>(null);
 const [paused,setPaused]=useState(false),[reduced,setReduced]=useState(false),[available,setAvailable]=useState(true);
 useEffect(()=>{
  const element=viewport.current,node=host.current;if(!element||!node)return;
  let disposed=false,visible=false,loading=false,failed=false;
  let engine:ReturnType<typeof import('./spatial-engine').mountSpatialScene>|undefined;
  const query=matchMedia('(prefers-reduced-motion: reduce)');
  const connection=navigator as Navigator & {connection?:{saveData?:boolean};deviceMemory?:number};
  const constrained=Boolean(connection.connection?.saveData)||(connection.deviceMemory!==undefined&&connection.deviceMemory<2)||matchMedia('(forced-colors: active)').matches;
  const sync=()=>{
   let manual=false;try{manual=localStorage.getItem(SPATIAL_STORAGE)==='1';}catch{}
   setPaused(manual);setReduced(query.matches);setAvailable(!constrained&&!failed);
   if(!visible||constrained){engine?.dispose();engine=undefined;return;}
   engine?.pause(manual||query.matches);
   if(disposed||engine||loading||failed)return;
   loading=true;
   void import('./spatial-engine').then(({mountSpatialScene})=>{
    if(disposed||!visible||constrained)return;
    engine=mountSpatialScene(node,()=>{failed=true;setAvailable(false);});
    let current=manual;try{current=localStorage.getItem(SPATIAL_STORAGE)==='1';}catch{}
    engine.pause(current||query.matches);
   }).catch(()=>{failed=true;setAvailable(false);}).finally(()=>{loading=false;});
  };
  const observer=new IntersectionObserver(entries=>{visible=entries.some(entry=>entry.isIntersecting);sync();},{rootMargin:'60px'});
  observer.observe(element);sync();query.addEventListener('change',sync);window.addEventListener(SPATIAL_EVENT,sync);window.addEventListener('storage',sync);
  return()=>{disposed=true;observer.disconnect();query.removeEventListener('change',sync);window.removeEventListener(SPATIAL_EVENT,sync);window.removeEventListener('storage',sync);engine?.dispose();};
 },[pathname]);
 return <div className={`spatial-stage spatial-stage--${size} ${className}`} data-page-scene={brief.id} style={{'--scene-accent':brief.accent} as React.CSSProperties}>
  <div className="spatial-scene-heading" aria-hidden="true"><span>{brief.title}</span><i/></div>
  <div ref={viewport} className="spatial-viewport" data-spatial-id={brief.id} aria-hidden="true"><BusinessPoster brief={brief}/><div ref={host} className="spatial-drawing"/></div>
  <div className="spatial-scene-labels" aria-hidden="true">{brief.labels.map(label=><span key={label}>{label}</span>)}</div>
  {controls&&available&&<button type="button" className="spatial-motion-toggle" disabled={reduced} aria-label={reduced?'Motion follows your reduced-motion setting':paused?'Play page animation':'Pause page animation'} aria-pressed={paused||reduced} onClick={()=>{try{localStorage.setItem(SPATIAL_STORAGE,paused?'0':'1');}catch{}setPaused(!paused);window.dispatchEvent(new CustomEvent(SPATIAL_EVENT,{detail:{paused:!paused}}));}}>{paused||reduced?<Play size={13}/>:<Pause size={13}/>}<span>{reduced?'Still':paused?'Play':'Pause'}</span></button>}
 </div>;
}
