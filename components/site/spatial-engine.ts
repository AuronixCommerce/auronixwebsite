import {SVGRenderer} from 'three/addons/renderers/SVGRenderer.js';
import {sceneById} from '@/lib/spatial/blueprints';
import {businessWorld} from './business-models';

/** Autoplay is driven by elapsed time. Legacy pause storage and focused forms cannot stop it. */
export function mountSpatialScene(host:HTMLElement,onFailure:()=>void){
 const element=host.parentElement!,brief=sceneById(element.dataset.spatialId||'commerce-journey');
 const renderer=new SVGRenderer();renderer.setQuality('high');renderer.setPrecision(2);renderer.overdraw=.25;
 renderer.domElement.setAttribute('aria-hidden','true');renderer.domElement.setAttribute('focusable','false');host.appendChild(renderer.domElement);
 let world=businessWorld(brief,document.documentElement.classList.contains('dark'));
 let width=1,height=1,disposed=false,failed=false,reduced=false,frame=0,lastDraw=-Infinity,lastTick=performance.now(),elapsed=0,draws=0;
 function schedule(){if(!frame&&!disposed&&!failed&&!document.hidden)frame=requestAnimationFrame(render);}
 function render(now:number){
  frame=0;if(disposed||failed||document.hidden)return;
  if(now-lastDraw<1000/(reduced?14:width<600?24:30)){schedule();return;}
  elapsed+=Math.max(0,(now-lastTick)/1000);lastTick=now;lastDraw=now;
  try{
   world.animate(elapsed,0,0,reduced?.45:1);renderer.render(world.scene,world.camera);renderer.domElement.style.backgroundColor='transparent';
   element.dataset.spatialReady='true';element.dataset.spatialState='playing';element.dataset.spatialFrame=String(++draws);
  }catch{failed=true;renderer.domElement.remove();world.dispose();delete element.dataset.spatialReady;element.dataset.spatialState='fallback';onFailure();return;}
  schedule();
 }
 const resize=()=>{
  width=Math.max(1,host.clientWidth);height=Math.max(1,host.clientHeight);renderer.setSize(width,height);
  const aspect=width/height,span=Math.max(1.65,3.25/aspect);
  world.camera.left=-span*aspect;world.camera.right=span*aspect;world.camera.top=span;world.camera.bottom=-span;world.camera.updateProjectionMatrix();schedule();
 };
 const theme=new MutationObserver(()=>{if(disposed||failed)return;world.dispose();world=businessWorld(brief,document.documentElement.classList.contains('dark'));resize();});
 theme.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 const observer=new ResizeObserver(resize);observer.observe(host);
 const visibility=()=>{cancelAnimationFrame(frame);frame=0;lastTick=performance.now();schedule();};
 document.addEventListener('visibilitychange',visibility);resize();
 return {setReducedMotion(value:boolean){reduced=value;schedule();},dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);theme.disconnect();observer.disconnect();document.removeEventListener('visibilitychange',visibility);world.dispose();renderer.clear();renderer.domElement.remove();delete element.dataset.spatialReady;delete element.dataset.spatialState;delete element.dataset.spatialFrame;}};
}
