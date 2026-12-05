'use client';
import {useEffect} from 'react';
import {SPATIAL_EVENT,SPATIAL_STORAGE} from '@/lib/spatial/policy';

export function SpatialWorld() {
  useEffect(()=>{
    const preference=matchMedia('(prefers-reduced-motion: reduce)');
    const sync=()=>{
      let paused=preference.matches;
      try{paused=paused||localStorage.getItem(SPATIAL_STORAGE)==='1';}catch{}
      document.documentElement.dataset.spatialPaused=String(paused);
    };
    sync();preference.addEventListener('change',sync);window.addEventListener(SPATIAL_EVENT,sync);window.addEventListener('storage',sync);
    return()=>{preference.removeEventListener('change',sync);window.removeEventListener(SPATIAL_EVENT,sync);window.removeEventListener('storage',sync);delete document.documentElement.dataset.spatialPaused;};
  },[]);
  return null;
}
