'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
/** Progressive enhancement: content is readable before JS and with reduced motion. */
export function MotionRuntime() {
 const pathname=usePathname();
 useEffect(()=>{
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  if(preference.matches)return;
  let pointerFrame=0,hovered:HTMLElement|null=null;
  const reset=()=>{if(hovered){hovered.style.removeProperty('--spatial-tilt-x');hovered.style.removeProperty('--spatial-tilt-y');hovered=null}};
  const move=(event:PointerEvent)=>{if(event.pointerType==='touch'||preference.matches||document.documentElement.dataset.spatialPaused==='true')return;const target=(event.target as Element)?.closest<HTMLElement>('.ax-capability,.ax-stat-card,.ac-feature,.dev-benefits>article')||null;if(target!==hovered)reset();hovered=target;cancelAnimationFrame(pointerFrame);if(target)pointerFrame=requestAnimationFrame(()=>{const rect=target.getBoundingClientRect(),x=(event.clientX-rect.left)/rect.width,y=(event.clientY-rect.top)/rect.height;target.style.setProperty('--spatial-tilt-x',`${(y-.5)*-4}deg`);target.style.setProperty('--spatial-tilt-y',`${(x-.5)*4}deg`);target.style.setProperty('--spatial-glow-x',`${x*100}%`);target.style.setProperty('--spatial-glow-y',`${y*100}%`);})};
  document.addEventListener('pointermove',move,{passive:true});document.documentElement.addEventListener('mouseleave',reset);
  return()=>{cancelAnimationFrame(pointerFrame);reset();document.removeEventListener('pointermove',move);document.documentElement.removeEventListener('mouseleave',reset);};
 },[pathname]);
 return null;
}
