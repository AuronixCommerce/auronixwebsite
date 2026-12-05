import {SVGRenderer} from 'three/addons/renderers/SVGRenderer.js';
import {sceneById} from '@/lib/spatial/blueprints';
import {businessWorld} from './business-models';

/** Local vector projection keeps the same Three.js geometry on phones and non-WebGL browsers. */
export function mountSpatialScene(host:HTMLElement,onFailure:()=>void){
 const element=host.parentElement!;
 const brief=sceneById(element.dataset.spatialId||'commerce-journey');
 const renderer=new SVGRenderer();renderer.setQuality('high');renderer.setPrecision(2);renderer.overdraw=.25;
 renderer.domElement.setAttribute('aria-hidden','true');renderer.domElement.setAttribute('focusable','false');host.appendChild(renderer.domElement);
 let world=businessWorld(brief,document.documentElement.classList.contains('dark'));
 let width=1,height=1,paused=false,disposed=false,failed=false,editing=false,frame=0,last=0,time=0;
 let pointerX=0,pointerY=0;
 const fps=()=>width<600?14:20;
 function schedule(){if(!frame&&!disposed&&!failed&&!document.hidden)frame=requestAnimationFrame(render);}
 function render(now:number){
  frame=0;if(disposed||failed||document.hidden)return;
  if(now-last<1000/fps()&&!paused&&!editing){schedule();return;}
  const delta=Math.min(Math.max(0,(now-last)/1000),.1);last=now;if(!paused&&!editing)time+=delta;
  try{world.animate(time,pointerX,pointerY);renderer.render(world.scene,world.camera);renderer.domElement.style.backgroundColor='transparent';element.dataset.spatialReady='true';}
  catch{failed=true;renderer.domElement.remove();world.dispose();delete element.dataset.spatialReady;onFailure();return;}
  if(!paused&&!editing)schedule();
 }
 const resize=()=>{
  width=Math.max(1,host.clientWidth);height=Math.max(1,host.clientHeight);
  renderer.setSize(width,height);
  const aspect=width/height,span=Math.max(1.65,3.25/aspect);
  world.camera.left=-span*aspect;world.camera.right=span*aspect;world.camera.top=span;world.camera.bottom=-span;world.camera.updateProjectionMatrix();schedule();
 };
 const theme=new MutationObserver(()=>{if(disposed||failed)return;world.dispose();world=businessWorld(brief,document.documentElement.classList.contains('dark'));resize();});
 theme.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 const observer=new ResizeObserver(resize);observer.observe(host);
 const visibility=()=>{cancelAnimationFrame(frame);frame=0;last=performance.now();schedule();};
 const focus=()=>{editing=Boolean(document.activeElement?.matches('input,textarea,select,[contenteditable=true]'));schedule();};
 const pointer=(event:PointerEvent)=>{if(event.pointerType==='touch'||paused)return;const rect=element.getBoundingClientRect();pointerX=(event.clientX-rect.left)/rect.width-.5;pointerY=(event.clientY-rect.top)/rect.height-.5;};
 const leave=()=>{pointerX=0;pointerY=0;};
 element.parentElement?.addEventListener('pointermove',pointer,{passive:true});element.parentElement?.addEventListener('pointerleave',leave);
 document.addEventListener('visibilitychange',visibility);document.addEventListener('focusin',focus);document.addEventListener('focusout',focus);
 resize();
 return {pause(value:boolean){paused=value;last=performance.now();schedule();},dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);theme.disconnect();observer.disconnect();element.parentElement?.removeEventListener('pointermove',pointer);element.parentElement?.removeEventListener('pointerleave',leave);document.removeEventListener('visibilitychange',visibility);document.removeEventListener('focusin',focus);document.removeEventListener('focusout',focus);world.dispose();renderer.clear();renderer.domElement.remove();delete element.dataset.spatialReady;}};
}
