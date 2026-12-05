'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
/** Progressive enhancement: content is readable before JS and with reduced motion. */
export function MotionRuntime() {
 const pathname=usePathname();
 useEffect(()=>{
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  if(preference.matches)return;
  const animations=new Set<Animation>();
  const seen=new WeakSet<Element>();let frame=0;let index=0;
  const observer=new IntersectionObserver(entries=>{
   for(const entry of entries){if(!entry.isIntersecting)continue;const element=entry.target;observer.unobserve(element);const delay=(index++%4)*55;
    const animation=element.animate([{opacity:.15,transform:'translateY(22px)',filter:'blur(7px)'},{opacity:1,transform:'translateY(0)',filter:'blur(0px)'}],{duration:720,delay,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'});
    animations.add(animation);animation.onfinish=()=>animations.delete(animation);
   }
  },{threshold:.06});
  const scan=()=>{document.querySelectorAll('.ax-hero-copy,.ax-commerce-board,.ax-pathways,.ax-section-heading,.ax-capability,.ax-approach-grid>div,.ax-approach li,.ax-principles article,.ax-cta,.ac-page-hero-grid,.ac-section-heading,.ax-page-heading,.ax-stat-card,.ax-panel,.ax-content-metrics,.ax-partner-room,.ax-auth-form>div,.ax-auth-story>div,.dev-benefits>article,.dev-card,.amazon-intro,.amazon-journey li,.ac-faq-item,.spatial-story-card>div:last-child').forEach(element=>{if(seen.has(element))return;seen.add(element);observer.observe(element)})};
  scan();const mutations=new MutationObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(scan)});mutations.observe(document.body,{childList:true,subtree:true});
  const stop=()=>{if(preference.matches){observer.disconnect();animations.forEach(a=>a.cancel());animations.clear()}};preference.addEventListener('change',stop);
  let pointerFrame=0,hovered:HTMLElement|null=null;
  const reset=()=>{if(hovered){hovered.style.removeProperty('--spatial-tilt-x');hovered.style.removeProperty('--spatial-tilt-y');hovered=null}};
  const move=(event:PointerEvent)=>{if(event.pointerType==='touch'||preference.matches||document.documentElement.dataset.spatialPaused==='true')return;const target=(event.target as Element)?.closest<HTMLElement>('.ax-capability,.ax-stat-card,.ac-feature,.dev-benefits>article')||null;if(target!==hovered)reset();hovered=target;cancelAnimationFrame(pointerFrame);if(target)pointerFrame=requestAnimationFrame(()=>{const rect=target.getBoundingClientRect(),x=(event.clientX-rect.left)/rect.width,y=(event.clientY-rect.top)/rect.height;target.style.setProperty('--spatial-tilt-x',`${(y-.5)*-4}deg`);target.style.setProperty('--spatial-tilt-y',`${(x-.5)*4}deg`);target.style.setProperty('--spatial-glow-x',`${x*100}%`);target.style.setProperty('--spatial-glow-y',`${y*100}%`);})};
  document.addEventListener('pointermove',move,{passive:true});document.documentElement.addEventListener('mouseleave',reset);
  return()=>{cancelAnimationFrame(frame);cancelAnimationFrame(pointerFrame);reset();document.removeEventListener('pointermove',move);document.documentElement.removeEventListener('mouseleave',reset);observer.disconnect();mutations.disconnect();animations.forEach(a=>a.cancel());preference.removeEventListener('change',stop)};
 },[pathname]);
 return null;
}
