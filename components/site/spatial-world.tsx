'use client';

import {useEffect,useRef} from 'react';
import {SPATIAL_EVENT,SPATIAL_STORAGE} from '@/lib/spatial/policy';
import {SpatialStage} from './spatial-stage';

/** All scene windows share one lazily loaded WebGL context. */
export function SpatialWorld() {
  const canvas=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    let disposed=false,engine:Awaited<ReturnType<typeof import('./spatial-engine').mountSpatialWorld>>|undefined;
    let loading=false,manual=false;
    const preference=matchMedia('(prefers-reduced-motion: reduce)');
    const connection=(navigator as Navigator & {connection?:{saveData?:boolean};deviceMemory?:number});
    const constrained=Boolean(connection.connection?.saveData)||(connection.deviceMemory!==undefined&&connection.deviceMemory<2)||matchMedia('(forced-colors: active)').matches;
    try{manual=localStorage.getItem(SPATIAL_STORAGE)==='1';}catch{}
    const sync=(event?:Event)=>{
      const detail=(event as CustomEvent<{paused?:boolean}>)?.detail;
      if(typeof detail?.paused==='boolean')manual=detail.paused;
      else try{manual=localStorage.getItem(SPATIAL_STORAGE)==='1';}catch{}
      const paused=manual||preference.matches;
      document.documentElement.dataset.spatialPaused=String(paused);
      engine?.pause(paused);
      if(paused||constrained||loading||engine||disposed||!canvas.current)return;
      loading=true;
      void import('./spatial-engine').then(({mountSpatialWorld})=>{
        if(disposed||!canvas.current)return;
        engine=mountSpatialWorld(canvas.current,()=>{document.documentElement.dataset.spatialState='fallback';});
        engine.pause(manual||preference.matches);
        document.documentElement.dataset.spatialState='ready';
      }).catch(()=>{document.documentElement.dataset.spatialState='fallback';}).finally(()=>{loading=false;});
    };
    // Let the page's text, forms and primary controls become interactive first.
    const idle=window.setTimeout(sync,450);
    preference.addEventListener('change',sync);window.addEventListener(SPATIAL_EVENT,sync);window.addEventListener('storage',sync);
    return()=>{disposed=true;clearTimeout(idle);preference.removeEventListener('change',sync);window.removeEventListener(SPATIAL_EVENT,sync);window.removeEventListener('storage',sync);engine?.dispose();delete document.documentElement.dataset.spatialState;delete document.documentElement.dataset.spatialPaused;};
  },[]);
  return <><div className="spatial-edge"><SpatialStage size="edge"/></div><canvas ref={canvas} className="spatial-world-canvas" aria-hidden="true" tabIndex={-1}/></>;
}
