import * as T from 'three';
import {intersectSpatialRect,spatialBudget,type SpatialKind,type SpatialRect} from '@/lib/spatial/policy';

type View = {element:HTMLElement;scene:T.Scene;camera:T.PerspectiveCamera;group:T.Group;core:T.Mesh;stars:T.Points;floaters:{object:T.Object3D;x:number;y:number;z:number;phase:number}[];rect:DOMRect;clip:SpatialRect;visible:boolean;signature:string;dispose:()=>void};
const colors:Record<SpatialKind,[string,string,string]>={commerce:['#91e8cf','#7cafff','#e9f6ff'],supply:['#7ee0c1','#73a5e9','#e7f4f0'],intelligence:['#a7b6ff','#6cdbf3','#e6eaff'],developer:['#8fafff','#a1f0de','#e0e8ff'],marketplace:['#ffae4d','#ffd594','#f2f6ff'],knowledge:['#b9b5ff','#90bedc','#f1ecff'],operations:['#8cd9dc','#91b5ed','#e9f4fb']};

function makeView(element:HTMLElement,compact:boolean,dark:boolean,particles:number):Omit<View,'rect'|'clip'|'visible'> {
  const kind=(element.dataset.spatialScene || 'commerce') as SpatialKind;
  const palette=colors[kind] || colors.commerce;
  const gain=Number(element.dataset.spatialOpacity || 1);
  let seed=Number(element.dataset.spatialSeed || 17);
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();
  const ownGeometry=<G extends T.BufferGeometry>(value:G)=>{geometries.add(value);return value;};
  const ownMaterial=<M extends T.Material>(value:M)=>{materials.add(value);return value;};
  const material=(color:string,metalness=.3,roughness=.28,opacity=1)=>ownMaterial(new T.MeshStandardMaterial({color,metalness,roughness,transparent:gain<1||opacity<1,opacity:opacity*gain,depthWrite:gain===1&&opacity===1}));
  const pearl=material(dark?'#dcecff':'#284d75',.65,.19);
  const accent=material(palette[0],.55,.23);
  const glass=material(dark?'#9cb5d9':'#98b5d2',.42,.22,.35);
  const wire=ownMaterial(new T.LineBasicMaterial({color:dark?palette[1]:'#52769a',transparent:true,opacity:.48*gain}));
  const scene=new T.Scene(),group=new T.Group();scene.add(group);
  scene.add(new T.AmbientLight('#e2efff',2.4));
  const key=new T.DirectionalLight('#ffffff',4.8);key.position.set(-3,5,5);scene.add(key);
  const rim=new T.PointLight(palette[0],24,12);rim.position.set(3,1,3);scene.add(rim);
  const fill=new T.DirectionalLight('#91b8ff',2.5);fill.position.set(2,-3,-2);scene.add(fill);
  const camera=new T.PerspectiveCamera(34,1,.1,40);camera.position.set(0,0,8.2);
  const core=new T.Mesh(ownGeometry(new T.TorusGeometry(.78,.18,compact?14:24,compact?48:80)),pearl);
  core.rotation.set(.2,-.38,-.12);group.add(core);
  const floaters:View['floaters']=[];
  const addFloat=(object:T.Object3D,x:number,y:number,z:number)=>{object.position.set(x,y,z);floaters.push({object,x,y,z,phase:random()*Math.PI*2});group.add(object);};
  const orbit=(radius:number,x:number,y:number,z:number)=>{
    const points=Array.from({length:97},(_,i)=>new T.Vector3(Math.cos(i/96*Math.PI*2)*radius,Math.sin(i/96*Math.PI*2)*radius,0));
    const line=new T.Line(ownGeometry(new T.BufferGeometry().setFromPoints(points)),wire);
    line.rotation.set(x,y,z);group.add(line);
    const bead=new T.Mesh(ownGeometry(new T.SphereGeometry(.055,12,8)),accent);
    addFloat(bead,Math.cos(z)*radius,Math.sin(z)*radius,.28);
  };
  orbit(1.36,.7,.25,.15);orbit(1.75,-.7,.4,-.35);
  if(kind==='intelligence'||kind==='developer')orbit(2.05,.3,1.1,.8);

  const cubeGeometry=ownGeometry(new T.BoxGeometry(.32,.32,.32));
  const cubeEdges=ownGeometry(new T.EdgesGeometry(cubeGeometry));
  const addCube=(x:number,y:number,z:number,index:number,scale=1)=>{
    const object=new T.Group(),cube=new T.Mesh(cubeGeometry,index%2?glass:accent);
    object.add(cube,new T.LineSegments(cubeEdges,wire));object.rotation.set(.3+random(),.4+random(),random()*.3);object.scale.setScalar(scale);addFloat(object,x,y,z);
  };
  if(kind==='supply'){
    for(let i=0;i<7;i++){const angle=i/7*Math.PI*2;addCube(Math.cos(angle)*1.65,Math.sin(angle)*1.4,(i%3-1)*.3,i,i%2?1.2:.8);}
  }else if(kind==='developer'){
    const frameGeometry=ownGeometry(new T.EdgesGeometry(ownGeometry(new T.BoxGeometry(1.75,1.75,1.75))));
    for(let i=0;i<3;i++){const frame=new T.LineSegments(frameGeometry,wire);frame.rotation.set(.45+i*.35,.55+i*.3,.1+i*.4);frame.scale.setScalar(1+i*.15);group.add(frame);}
    for(let i=0;i<5;i++){const angle=i/5*Math.PI*2;addCube(Math.cos(angle)*1.9,Math.sin(angle)*1.5,.2,i,.5);}
  }else if(kind==='knowledge'){
    const sheetGeometry=ownGeometry(new T.BoxGeometry(.7,1.02,.045));
    const lineGeometry=ownGeometry(new T.BoxGeometry(.43,.022,.012));
    for(let i=0;i<3;i++){
      const panel=new T.Group(),sheet=new T.Mesh(sheetGeometry,i%2?glass:accent);panel.add(sheet);
      for(let j=0;j<4;j++){const line=new T.Mesh(lineGeometry,pearl);line.position.set(0,.24-j*.14,.035);line.scale.x=j===3?.6:1;panel.add(line);}
      panel.rotation.set(-.15,i===0?-.5:.4,(i-1)*-.2);addFloat(panel,(i-1)*1.28,(i%2?-.7:.8),-.35);
    }
  }else if(kind==='intelligence'||kind==='operations'){
    const positions:T.Vector3[]=[];
    const sphereGeometry=ownGeometry(new T.IcosahedronGeometry(.11,1));
    for(let i=0;i<8;i++){
      const angle=i/8*Math.PI*2,point=new T.Vector3(Math.cos(angle)*1.85,Math.sin(angle)*1.42,Math.sin(i*2)*.55);
      positions.push(point);addFloat(new T.Mesh(sphereGeometry,i%2?accent:pearl),point.x,point.y,point.z);
    }
    const connections:T.Vector3[]=[];positions.forEach((point,i)=>{connections.push(point,positions[(i+3)%positions.length]);});
    const links=new T.LineSegments(ownGeometry(new T.BufferGeometry().setFromPoints(connections)),ownMaterial(new T.LineBasicMaterial({color:palette[1],transparent:true,opacity:.15*gain})));group.add(links);
  }else{
    for(let i=0;i<6;i++){const angle=i/6*Math.PI*2+.3;addCube(Math.cos(angle)*1.7,Math.sin(angle)*1.42,Math.sin(angle)*.45,i,i%2?.85:1.15);}
  }
  const starPositions=new Float32Array(particles*3);
  for(let i=0;i<particles;i++){const angle=random()*Math.PI*2,radius=1.1+random()*1.7;starPositions[i*3]=Math.cos(angle)*radius;starPositions[i*3+1]=Math.sin(angle)*radius*.8;starPositions[i*3+2]=(random()-.5)*1.9;}
  const starGeometry=ownGeometry(new T.BufferGeometry());starGeometry.setAttribute('position',new T.BufferAttribute(starPositions,3));
  const stars=new T.Points(starGeometry,ownMaterial(new T.PointsMaterial({color:dark?palette[2]:'#607eaa',size:compact?.024:.018,transparent:true,opacity:.6*gain,depthWrite:false})));group.add(stars);
  return {element,scene,camera,group,core,stars,floaters,signature:`${kind}:${element.dataset.spatialSeed}:${gain}:${dark}:${compact}`,dispose:()=>{geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());element.removeAttribute('data-spatial-ready');scene.clear();}};
}

export function mountSpatialWorld(canvas:HTMLCanvasElement,onFailure:()=>void) {
  const context=canvas.getContext('webgl2',{alpha:true,antialias:false,powerPreference:'low-power'});
  if(!context)throw new Error('WebGL is unavailable; use the static scene.');
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:false,powerPreference:'low-power'});
  renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;renderer.autoClear=false;
  let width=innerWidth,height=innerHeight,paused=false,disposed=false,lost=false,editing=false,frame=0,last=0,time=0,dirty=true,settleUntil=performance.now()+1000;
  let budget=spatialBudget(width,height,devicePixelRatio,navigator.hardwareConcurrency);
  const views=new Map<HTMLElement,View>(),pointer=new T.Vector2(),smoothed=new T.Vector2();
  let hosts:HTMLElement[]=[];
  const dark=()=>document.documentElement.classList.contains('dark');
  const clear=()=>{views.forEach(view=>view.dispose());views.clear();};
  const resize=()=>{width=innerWidth;height=innerHeight;budget=spatialBudget(width,height,devicePixelRatio,navigator.hardwareConcurrency);renderer.setPixelRatio(budget.pixelRatio);renderer.setSize(width,height,false);dirty=true;schedule();};
  const measure=()=>{
    hosts=Array.from(document.querySelectorAll<HTMLElement>('[data-spatial-scene]'));
    views.forEach(view=>{view.visible=false;});
    for(const [element,view] of Array.from(views))if(!element.isConnected||!hosts.includes(element)){view.dispose();views.delete(element);}
    let visible=0;
    for(const element of hosts){
      const rect=element.getBoundingClientRect();
      let clip=intersectSpatialRect(rect,{left:0,top:0,right:width,bottom:height});
      if(!clip||rect.width<10||rect.height<10)continue;
      // Honor scroll containers and hidden drawers so objects never paint over another panel.
      for(let ancestor=element.parentElement;ancestor&&ancestor!==document.body;ancestor=ancestor.parentElement){
        const style=getComputedStyle(ancestor);
        if(style.display==='none'||style.visibility==='hidden'){clip=null;break;}
        if(/hidden|clip|auto|scroll/.test(style.overflow+style.overflowY+style.overflowX)){
          const bounds=ancestor.getBoundingClientRect();clip=clip&&intersectSpatialRect(clip,bounds);if(!clip)break;
        }
      }
      if(!clip||visible++>=5)continue;
      const signature=`${element.dataset.spatialScene}:${element.dataset.spatialSeed}:${Number(element.dataset.spatialOpacity||1)}:${dark()}:${budget.compact}`;
      let view=views.get(element);
      if(view&&view.signature!==signature){view.dispose();views.delete(element);view=undefined;}
      if(!view){view={...makeView(element,budget.compact,dark(),budget.particles),rect,clip,visible:true};views.set(element,view);}
      view.visible=true;view.rect=rect;view.clip=clip;view.camera.aspect=rect.width/rect.height;view.camera.updateProjectionMatrix();
    }
    dirty=false;
  };
  const render=(now:number)=>{
    frame=0;if(disposed||lost||document.hidden)return;
    if(now-last<1000/budget.fps&&!paused&&!editing){frame=requestAnimationFrame(render);return;}
    const delta=Math.min((now-last)/1000,.08);last=now;if(!paused&&!editing)time+=delta;
    if(dirty||now<settleUntil)measure();
    smoothed.lerp(pointer,.065);
    renderer.setScissorTest(false);renderer.clear();renderer.setScissorTest(true);
    for(const view of Array.from(views.values())){
      const {rect,element}=view;
      const visible=intersectSpatialRect(rect,{left:0,top:0,right:width,bottom:height});
      if(!visible||!view.visible||!element.isConnected||!hosts.includes(element))continue;
      const clip=view.clip;
      view.group.rotation.set(Math.sin(time*.18)*.06+smoothed.y*.08,Math.sin(time*.14)*.2+smoothed.x*.16,-.07);
      view.core.rotation.y=-.38+Math.sin(time*.24)*.22;view.core.rotation.z=-.12+time*.045;
      view.stars.rotation.z=time*.018;
      for(const item of view.floaters){item.object.position.y=item.y+Math.sin(time*.65+item.phase)*.075;item.object.position.z=item.z+Math.cos(time*.42+item.phase)*.07;item.object.rotation.y+=paused||editing?0:delta*.11;}
      renderer.setViewport(rect.left,height-rect.bottom,rect.width,rect.height);
      renderer.setScissor(clip.left,height-clip.bottom,clip.right-clip.left,clip.bottom-clip.top);
      renderer.render(view.scene,view.camera);element.dataset.spatialReady='true';
    }
    if(!paused&&!editing)frame=requestAnimationFrame(render);
  };
  function schedule(){if(!frame&&!disposed&&!lost&&!document.hidden)frame=requestAnimationFrame(render);}
  const invalidate=()=>{dirty=true;schedule();};
  const scan=()=>{settleUntil=performance.now()+850;invalidate();};
  const onPointer=(event:PointerEvent)=>{if(event.pointerType==='touch')return;pointer.set(event.clientX/Math.max(width,1)-.5,.5-event.clientY/Math.max(height,1));};
  const onVisibility=()=>{cancelAnimationFrame(frame);frame=0;last=performance.now();if(!document.hidden)invalidate();};
  const onFocus=()=>{editing=Boolean(document.activeElement?.matches('input,textarea,select,[contenteditable=true]'));schedule();};
  const onLost=(event:Event)=>{event.preventDefault();lost=true;cancelAnimationFrame(frame);frame=0;clear();onFailure();};
  const mutation=new MutationObserver(scan);mutation.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-spatial-scene','data-spatial-seed','data-spatial-opacity']});
  const theme=new MutationObserver(()=>{clear();invalidate();});theme.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  const observer=new ResizeObserver(invalidate);observer.observe(document.body);
  window.addEventListener('resize',resize,{passive:true});window.addEventListener('scroll',invalidate,{passive:true,capture:true});window.addEventListener('pointermove',onPointer,{passive:true});document.addEventListener('visibilitychange',onVisibility);document.addEventListener('focusin',onFocus);document.addEventListener('focusout',onFocus);canvas.addEventListener('webglcontextlost',onLost);
  resize();
  return {
    pause(value:boolean){paused=value;last=performance.now();schedule();},
    dispose(){disposed=true;cancelAnimationFrame(frame);mutation.disconnect();theme.disconnect();observer.disconnect();window.removeEventListener('resize',resize);window.removeEventListener('scroll',invalidate,true);window.removeEventListener('pointermove',onPointer);document.removeEventListener('visibilitychange',onVisibility);document.removeEventListener('focusin',onFocus);document.removeEventListener('focusout',onFocus);canvas.removeEventListener('webglcontextlost',onLost);clear();renderer.dispose();renderer.forceContextLoss();},
  };
}
