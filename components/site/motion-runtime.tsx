'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// Smooth real wheel input without translating the document or overriding native
// touch, keyboard, dialog, chat, form, or nested scrolling.
const NATIVE_SCROLL = '[data-native-scroll], [data-scroll-lock], [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], [aria-modal="true"], textarea, select, input, [contenteditable="true"], .aio-window, .aio-workspace-sidebar, .ax-sidebar, .ax-mega, canvas, iframe';
function wheelSurface(event: WheelEvent): Element | null {
  const root=document.scrollingElement;
  if(!root || !document.body)return null;
  let workspace:Element|null=null;
  for(const node of event.composedPath()){
    if(!(node instanceof Element))continue;
    if(node.matches(NATIVE_SCROLL))return null;
    if(node===root || node===document.body || node===document.documentElement)continue;
    const style=window.getComputedStyle(node);
    if(/^(auto|scroll|overlay)$/.test(style.overflowY) && node.scrollHeight>node.clientHeight+1){
      // Only the main workspace should be eased. Its inner panels stay native.
      if(node.matches('.ac-workspace-main')){workspace=node;break;}
      return null;
    }
    if(/^(auto|scroll|overlay)$/.test(style.overflowX) && node.scrollWidth>node.clientWidth+1)return null;
  }
  if(workspace)return workspace;
  const bodyStyle=window.getComputedStyle(document.body);
  const rootStyle=window.getComputedStyle(root);
  if(bodyStyle.position==='fixed'||/^(hidden|clip)$/.test(bodyStyle.overflowY)||/^(hidden|clip)$/.test(rootStyle.overflowY))return null;
  return root;
}
function useSmoothWheel(pathname:string|null){
  useEffect(()=>{
    const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame=0, surface:Element|null=null, destination=0, position=0, written=0, previous=0;
    const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
    const maximum=(node:Element)=>Math.max(0,node.scrollHeight-node.clientHeight);
    const disabled=()=>reduce.matches||document.documentElement.dataset.acReduceMotion==='true'||document.body?.hasAttribute('data-scroll-locked')||Boolean(document.querySelector('[aria-modal="true"][data-state="open"]'));
    const stop=()=>{if(frame)cancelAnimationFrame(frame);frame=0;surface=null;previous=0;};
    const step=(time:number)=>{
      frame=0;
      const node=surface;
      if(!node||!node.isConnected||disabled()||Math.abs(node.scrollTop-written)>2){stop();return;}
      const elapsed=previous?clamp(time-previous,1,50):16.7;
      previous=time;
      destination=clamp(destination,0,maximum(node));
      // Time-based damping gives the same feel on 60 Hz and 120 Hz displays.
      const distance=destination-position;
      position=Math.abs(distance)<0.6?destination:position+distance*(1-Math.exp(-elapsed/78));
      node.scrollTo({top:position,behavior:'instant' as ScrollBehavior});
      written=node.scrollTop;
      if(Math.abs(destination-position)<0.6){
        node.scrollTo({top:destination,behavior:'instant' as ScrollBehavior});stop();return;
      }
      frame=requestAnimationFrame(step);
    };
    const wheel=(event:WheelEvent)=>{
      if(event.defaultPrevented||!event.cancelable||disabled()||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||!event.deltaY||Math.abs(event.deltaX)>Math.abs(event.deltaY)*0.45){stop();return;}
      const node=wheelSurface(event);
      if(!node){stop();return;}
      const max=maximum(node);
      if(max<1){stop();return;}
      const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?node.clientHeight:1);
      if(!Number.isFinite(delta)){stop();return;}
      if(surface!==node||Math.abs(node.scrollTop-written)>2){stop();surface=node;destination=position=written=node.scrollTop;}
      // Direction reversals take effect immediately instead of fighting momentum.
      if((destination-position)*delta<0)destination=position;
      const next=clamp(destination+delta,0,max);
      if(next===destination && Math.abs(destination-position)<1){stop();return;}
      event.preventDefault();
      const pending=Math.max(300,node.clientHeight*1.35);
      destination=clamp(next,Math.max(0,position-pending),Math.min(max,position+pending));
      if(!frame)frame=requestAnimationFrame(step);
    };
    // Yield to direct interaction and navigation, keeping browser restoration intact.
    window.addEventListener('wheel',wheel,{passive:false});
    window.addEventListener('pointerdown',stop,{passive:true,capture:true});
    window.addEventListener('touchstart',stop,{passive:true,capture:true});
    window.addEventListener('keydown',stop,true);
    window.addEventListener('focusin',stop,true);
    window.addEventListener('hashchange',stop);
    window.addEventListener('popstate',stop);
    window.addEventListener('resize',stop);
    reduce.addEventListener('change',stop);
    return()=>{
      stop();
      window.removeEventListener('wheel',wheel);
      window.removeEventListener('pointerdown',stop,true);
      window.removeEventListener('touchstart',stop,true);
      window.removeEventListener('keydown',stop,true);
      window.removeEventListener('focusin',stop,true);
      window.removeEventListener('hashchange',stop);
      window.removeEventListener('popstate',stop);
      window.removeEventListener('resize',stop);
      reduce.removeEventListener('change',stop);
    };
  },[pathname]);
}

/** Progressive enhancement: content is readable before JS and with reduced motion. */
export function MotionRuntime() {
 const pathname=usePathname();
 useSmoothWheel(pathname);
 useEffect(()=>{
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  if(preference.matches)return;
  let pointerFrame=0,hovered:HTMLElement|null=null;
  const reset=()=>{if(hovered){hovered.style.removeProperty('--spatial-tilt-x');hovered.style.removeProperty('--spatial-tilt-y');hovered=null}};
  const move=(event:PointerEvent)=>{if(event.pointerType==='touch'||preference.matches)return;const target=(event.target as Element)?.closest<HTMLElement>('.ax-capability,.ax-stat-card,.ac-feature,.dev-benefits>article')||null;if(target!==hovered)reset();hovered=target;cancelAnimationFrame(pointerFrame);if(target)pointerFrame=requestAnimationFrame(()=>{const rect=target.getBoundingClientRect(),x=(event.clientX-rect.left)/rect.width,y=(event.clientY-rect.top)/rect.height;target.style.setProperty('--spatial-tilt-x',`${(y-.5)*-4}deg`);target.style.setProperty('--spatial-tilt-y',`${(x-.5)*4}deg`);target.style.setProperty('--spatial-glow-x',`${x*100}%`);target.style.setProperty('--spatial-glow-y',`${y*100}%`);})};
  document.addEventListener('pointermove',move,{passive:true});document.documentElement.addEventListener('mouseleave',reset);
  return()=>{cancelAnimationFrame(pointerFrame);reset();document.removeEventListener('pointermove',move);document.documentElement.removeEventListener('mouseleave',reset);};
 },[pathname]);
 return null;
}
