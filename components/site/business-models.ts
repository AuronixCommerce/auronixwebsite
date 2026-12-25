import type {SceneActor} from '@/lib/spatial/blueprints';
import * as T from 'three';
import {sceneCycle,easeMotion,motionWindow,shipmentFrame,packetFrame} from '@/lib/spatial/motion';
import type {BusinessObject,PageScene} from '@/lib/spatial/blueprints';

/** Small architectural models, built specifically for the page briefs. No logo primitives. */
export function businessWorld(brief:PageScene,dark:boolean){
 const scene=new T.Scene(),root=new T.Group();scene.add(root);
 const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();
 const own=<G extends T.BufferGeometry>(geometry:G)=>{geometries.add(geometry);return geometry;};
 const material=(color:string)=>{const m=new T.MeshLambertMaterial({color});materials.add(m);return m;};
 const ink=material(dark?'#a9c5e4':'#294b70'),paper=material(dark?'#344d6b':'#d8e5ef'),accent=material(brief.accent),pale=material(dark?'#536f86':'#b6cbdc'),shadow=material(dark?'#172a3d':'#dce5ec');
 const lineMaterial=new T.LineBasicMaterial({color:dark?'#7f9ab9':'#97aebf',linewidth:1});materials.add(lineMaterial);
 const box=(parent:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material=paper)=>{const object=new T.Mesh(own(new T.BoxGeometry(w,h,d)),m);object.position.set(x,y,z);parent.add(object);return object;};
 const cylinder=(parent:T.Object3D,x:number,y:number,z:number,r1:number,r2:number,h:number,m:T.Material=accent,segments=12)=>{const o=new T.Mesh(own(new T.CylinderGeometry(r1,r2,h,segments)),m);o.position.set(x,y,z);parent.add(o);return o;};
 const ball=(parent:T.Object3D,x:number,y:number,z:number,r:number,m:T.Material=accent)=>{const o=new T.Mesh(own(new T.IcosahedronGeometry(r,1)),m);o.position.set(x,y,z);parent.add(o);return o;};
 const line=(parent:T.Object3D,points:number[][],m:T.Material=lineMaterial)=>{const o=new T.Line(own(new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p as [number,number,number])))),m);o.renderOrder=10;parent.add(o);return o;};
 const shape=(parent:T.Object3D,points:number[][],depth:number,m:T.Material=accent)=>{const s=new T.Shape();points.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();const o=new T.Mesh(own(new T.ExtrudeGeometry(s,{depth,bevelEnabled:false})),m);parent.add(o);return o;};
 const rules=(g:T.Object3D,y=.9,z=.11)=>{for(let i=0;i<4;i++)box(g,-.05,y-i*.18,z,i===3?.42:.65,.025,.015,i===0?accent:pale);};
 const ticks:{owner:T.Group;run:(time:number)=>void}[]=[];
 const models=(type:BusinessObject):T.Group=>{
  const g=new T.Group();g.name=`model-${type}`;
  const tick=(run:(time:number)=>void)=>ticks.push({owner:g,run});
  switch(type){
   case 'parcel':
    box(g,0,.38,0,.85,.72,.72,accent);box(g,0,.75,0,.14,.018,.73,paper);box(g,0,.38,.366,.14,.72,.015,paper);box(g,.23,.49,.38,.2,.14,.018,paper);break;
   case 'warehouse':{
    box(g,0,.49,0,1.5,.98,.92,paper);const roof=shape(g,[[-.84,0],[.84,0],[0,.42]],1.03,ink);roof.position.set(0,.98,-.52);
    box(g,0,.33,.475,.56,.65,.03,ink);
    const shutter=new T.Group();shutter.name='warehouse-shutter';g.add(shutter);
    for(let i=0;i<5;i++)box(shutter,0,.07+i*.13,.5,.52,.1,.025,pale);
    tick(t=>{const open=shipmentFrame(t).sourceDoor;shutter.scale.y=1-open*.92;shutter.position.y=.65*(1-shutter.scale.y);});
    box(g,-.52,.65,.48,.24,.24,.03,accent);box(g,.52,.65,.48,.24,.24,.03,accent);break;}
   case 'catalog':
    box(g,0,.77,0,1.13,1.54,.1,paper);box(g,-.24,1.33,.065,.48,.06,.015,ink);
    for(let i=0;i<4;i++){const x=i%2?.26:-.26,y=i<2?1.02:.49;box(g,x,y,.11,.36,.35,.08,i%2?accent:pale);box(g,x,y-.24,.07,.35,.025,.02,ink);}break;
   case 'store':{
    box(g,0,.55,0,1.3,1.1,.75,paper);box(g,-.29,.43,.39,.5,.7,.035,ink);box(g,.32,.36,.39,.33,.71,.035,ink);
    const door=box(g,.32,.36,.414,.33,.71,.02,pale);door.name='store-door';
    tick(t=>{const open=brief.id==='commerce-journey'?shipmentFrame(t).marketDoor:.5-.5*Math.cos(t*1.15);door.scale.x=1-open*.85;door.position.x=.485-.165*door.scale.x;});
    for(let i=0;i<6;i++)box(g,-.54+i*.216,1.13,.13,.216,.16,1.08,i%2?paper:accent);
    box(g,-.27,.35,.45,.16,.17,.12,accent);box(g,-.48,.27,.45,.14,.13,.12,paper);break;}
   case 'truck':{
    box(g,-.28,.6,0,1.15,.78,.69,paper);box(g,.58,.4,0,.53,.54,.69,accent);box(g,.65,.72,0,.38,.19,.64,accent);box(g,.73,.68,.354,.21,.2,.02,ink);
    const wheels:T.Group[]=[];
    for(const x of [-.65,.62])for(const z of [-.37,.37]){const pivot=new T.Group();pivot.position.set(x,.17,z);g.add(pivot);wheels.push(pivot);const wheel=cylinder(pivot,0,0,0,.16,.16,.09,ink);wheel.rotation.x=Math.PI/2;const hub=cylinder(pivot,0,0,z>0?.055:-.055,.065,.065,.012,pale);hub.rotation.x=Math.PI/2;box(pivot,0,0,z>0?.067:-.067,.24,.025,.012,pale);}
    tick(t=>wheels.forEach(w=>{w.rotation.z=-t*2.4;}));break;}
   case 'document':case 'receipt':
    box(g,0,.72,0,1,1.44,.07,paper);box(g,-.22,1.27,.05,.27,.12,.02,accent);rules(g,1.02,.05);
    if(type==='receipt'){for(let i=0;i<4;i++){const tooth=shape(g,[[-.12,0],[.12,0],[0,-.12]],.07,paper);tooth.position.set(-.37+i*.25,0,-.035);}box(g,.18,.18,.05,.38,.06,.02,ink);}break;
   case 'envelope':{
    box(g,0,.43,0,1.35,.84,.12,accent);line(g,[[-.66,.83,.071],[0,.38,.071],[.66,.83,.071]]);
    const letter=new T.Group();letter.name='envelope-letter';g.add(letter);box(letter,0,1.03,-.09,1.08,.7,.05,paper);rules(letter,1.21,-.055);
    tick(t=>{letter.position.y=-.34+.5*motionWindow(sceneCycle(t,7),.05,.86,.2);});break;}
   case 'calendar':{
    box(g,0,.77,0,1.2,1.53,.12,paper);box(g,0,1.34,.08,1.2,.3,.06,accent);
    for(let i=0;i<9;i++)box(g,-.35+(i%3)*.35,1.02-Math.floor(i/3)*.3,.08,.18,.15,.025,pale);
    const selected=box(g,0,.72,.105,.19,.16,.028,accent);selected.name='calendar-selection';
    tick(t=>{const step=sceneCycle(t,9)*9,day=Math.floor(step),next=(day+1)%9,u=easeMotion(Math.max(0,(step-day-.7)/.3));const x=(d:number)=>-.35+(d%3)*.35,y=(d:number)=>1.02-Math.floor(d/3)*.3;selected.position.x=x(day)+(x(next)-x(day))*u;selected.position.y=y(day)+(y(next)-y(day))*u;});
    for(const x of [-.35,.35])box(g,x,1.52,0,.06,.24,.15,ink);break;}
   case 'clock':{
    const dial=cylinder(g,0,.61,0,.57,.57,.12,paper,24);dial.rotation.x=Math.PI/2;
    const minute=new T.Group(),hour=new T.Group();minute.name='minute-hand';hour.name='hour-hand';minute.position.set(0,.61,.085);hour.position.set(0,.61,.09);g.add(minute,hour);
    box(minute,0,.17,0,.03,.38,.02,ink);box(hour,.12,0,0,.27,.035,.02,ink);ball(g,0,.61,.12,.04,accent);
    tick(t=>{minute.rotation.z=-t*.65;hour.rotation.z=-t*.065;});break;}
   case 'monitor':case 'browser':
    box(g,0,.89,0,1.55,1.02,.11,ink);box(g,0,.9,.065,1.4,.86,.025,paper);
    if(type==='monitor')shape(g,[[-.17,.63],[-.17,1.12],[.27,.88]],.02,accent).position.z=.09;
    else{box(g,0,1.24,.09,1.36,.11,.025,pale);box(g,-.38,.84,.095,.42,.4,.025,accent);box(g,.3,.97,.095,.57,.04,.025,ink);box(g,.3,.78,.095,.57,.025,.025,pale);box(g,.3,.63,.095,.4,.025,.025,pale);}
    box(g,0,.24,-.02,.1,.45,.13,pale);box(g,0,.035,.02,.68,.07,.43,ink);break;
   case 'server':
    for(let i=0;i<3;i++){const x=(i-1)*.43;box(g,x,.67,0,.34,1.34,.6,i===1?accent:paper);for(let j=0;j<5;j++)box(g,x,1.1-j*.18,.31,.22,.045,.02,ink);box(g,x,.13,.32,.07,.04,.02,pale);}break;
   case 'code':
    box(g,0,.78,0,1.5,1.32,.08,ink);line(g,[[-.27,1.04,.06],[-.56,.78,.06],[-.27,.52,.06]]);line(g,[[.27,1.04,.06],[.56,.78,.06],[.27,.52,.06]]);line(g,[[.12,1.12,.06],[-.12,.43,.06]]);break;
   case 'headset':{
    const arc=new T.Mesh(own(new T.TorusGeometry(.57,.065,6,20,Math.PI)),accent);arc.position.y=.69;g.add(arc);
    for(const x of [-.57,.57])box(g,x,.53,0,.22,.5,.3,ink);line(g,[[.59,.43,.04],[.75,.24,.08],[.27,.24,.2]]);ball(g,.27,.24,.2,.07,accent);break;}
   case 'shield':{
    const shield=shape(g,[[0,1.52],[-.57,1.27],[-.49,.55],[0,.07],[.49,.55],[.57,1.27]],.13,accent);shield.position.z=-.06;line(g,[[-.27,.85,.09],[-.06,.62,.09],[.33,1.08,.09]]);break;}
   case 'key':{
    const head=new T.Mesh(own(new T.TorusGeometry(.27,.08,6,18)),accent);head.position.set(-.4,.62,0);g.add(head);box(g,.25,.62,0,.85,.14,.13,ink);box(g,.5,.46,0,.13,.24,.13,ink);box(g,.2,.49,0,.12,.2,.13,ink);break;}
   case 'books':
    for(let i=0;i<3;i++){const b=new T.Group();box(b,0,.65,0,.29,1.3,.75,i===1?accent:ink);box(b,0,1.24,0,.23,.04,.63,paper);box(b,0,.35,.39,.16,.03,.01,paper);box(b,0,.46,.39,.16,.03,.01,paper);b.position.x=(i-1)*.38;b.rotation.z=i===2?-.12:0;g.add(b);}break;
   case 'chart':{
    const bars:T.Mesh[]=[];
    for(let i=0;i<4;i++){const h=[.42,.83,.64,1.26][i],bar=box(g,-.57+i*.38,h/2,0,.23,h,.38,i===3?accent:pale);bar.userData.height=h;bars.push(bar);}
    tick(t=>bars.forEach((bar,i)=>{const progress=motionWindow(sceneCycle(t,7,i*.08),.05,.92,.2);bar.scale.y=.2+.8*progress;bar.position.y=bar.userData.height*bar.scale.y/2;}));
    line(g,[[-.68,.67,.23],[-.22,1.03,.23],[.16,.88,.23],[.65,1.5,.23]]);break;}
   case 'bell':
    cylinder(g,0,.64,0,.23,.5,.7,accent);cylinder(g,0,.28,0,.57,.57,.08,ink);ball(g,0,.14,0,.11,pale);ball(g,0,1.04,0,.08,ink);break;
   case 'people':
    for(let i=0;i<3;i++){const x=(i-1)*.44,scale=i===1?1:.8;const person=new T.Group();cylinder(person,0,.37,0,.16,.21,.65,i===1?accent:ink);ball(person,0,.88,0,.18,pale);person.scale.setScalar(scale);person.position.set(x,0,i===1?.2:-.1);g.add(person);}break;
   case 'settings':{
    box(g,0,.76,0,1.32,1.51,.08,paper);const sliders:T.Mesh[]=[];
    for(let i=0;i<3;i++){const x=(i-1)*.35;box(g,x,.78,.055,.035,1.07,.02,pale);sliders.push(box(g,x,[.53,1.03,.74][i],.12,.23,.19,.1,i===1?accent:ink));}
    tick(t=>sliders.forEach((slider,i)=>{slider.position.y=.43+.7*(.5-.5*Math.cos(t*.9+i*1.8));}));break;}
   case 'nodes':{
    const points=[[-.7,.9,0],[-.28,1.43,-.3],[.45,1.2,.1],[.72,.55,0],[0,.22,.35],[-.53,.35,-.2]];
    points.forEach((p,i)=>{line(g,[p,points[(i+1)%points.length]]);line(g,[p,points[(i+3)%points.length]]);ball(g,p[0],p[1],p[2],i===2?.18:.1,i%2?accent:ink);});
    const signal=ball(g,0,0,0,.12,paper);signal.name='network-signal';
    tick(t=>{const progress=sceneCycle(t,4)*points.length,index=Math.floor(progress),a=points[index],b=points[(index+1)%points.length],u=easeMotion(progress-index);signal.position.set(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u);});break;}
   case 'plane':
    shape(g,[[-.7,.26],[.75,.8],[-.14,-.12],[0,.42]],.025,accent);line(g,[[-.7,.26,.04],[0,.42,.04],[.75,.8,.04]]);g.rotation.x=-.15;break;
   case 'lock':{
    box(g,0,.4,0,.83,.72,.32,accent);const arch=new T.Mesh(own(new T.TorusGeometry(.28,.07,6,14,Math.PI)),ink);arch.position.y=.84;arch.name='lock-shackle';g.add(arch);tick(t=>{const open=motionWindow(sceneCycle(t,6),.18,.86,.22);arch.position.y=.84+open*.2;arch.rotation.y=open*.45;});ball(g,0,.45,.18,.065,ink);box(g,0,.34,.18,.05,.16,.02,ink);break;}
   case 'scales':{
    cylinder(g,0,.7,0,.045,.045,1.4,ink);box(g,0,.04,0,.65,.08,.48,pale);
    const balance=new T.Group();balance.position.y=1.35;balance.name='balance-beam';g.add(balance);box(balance,0,0,0,1.5,.06,.08,ink);
    for(const x of [-.65,.65]){line(balance,[[x,0,0],[x-.25,-.71,0],[x+.25,-.71,0],[x,0,0]]);cylinder(balance,x,-.74,0,.31,.19,.08,accent);}
    tick(t=>{balance.rotation.z=Math.sin(t*.9)*.14;});break;}
   case 'folder':{
    box(g,0,.16,0,1.28,.1,.88,ink);box(g,0,.31,-.15,1.1,.08,.72,paper);const sheet=box(g,0,.48,-.28,1,.08,.65,pale);sheet.name='folder-sheet';box(g,-.38,.55,-.55,.35,.12,.05,accent);
    tick(t=>{const u=motionWindow(sceneCycle(t,7),.08,.9,.24);sheet.position.z=-.28+u*.5;sheet.position.y=.48+u*.12;});break;}
  }
  if(['document','receipt','catalog','browser','code'].includes(type)){
   const scanner=box(g,0,.3,type==='catalog'?.17:.115,type==='browser'?1.1:.76,.035,.018,accent);scanner.name='document-scan';
   tick(t=>{scanner.position.y=.32+(.5-.5*Math.cos(t*1.25))*.76;});
  }
  if(type==='monitor'){
   const progress=box(g,-.48,.54,.1,1,.035,.025,accent);progress.name='video-timeline';tick(t=>{const u=sceneCycle(t,7);progress.scale.x=Math.max(.02,u);progress.position.x=-.52+.5*u;});
  }
  if(type==='books'){
   const book=g.children[2];tick(t=>{book.rotation.z=-.12-motionWindow(sceneCycle(t,7),.15,.8,.2)*.26;});
  }
  if(type==='key')tick(t=>{g.rotation.z=motionWindow(sceneCycle(t,6),.2,.8,.2)*-.5;});
  if(type==='bell')tick(t=>{g.rotation.z=Math.sin(t*7)*motionWindow(sceneCycle(t,7),.05,.35,.08)*.18;});
  if(type==='plane')tick(t=>{const p=sceneCycle(t,7);g.position.x+=Math.sin(p*Math.PI*2)*.42;g.position.y+=Math.sin(p*Math.PI)*.32;g.rotation.z=Math.cos(p*Math.PI*2)*.12;});
  if(type==='headset'){
   const waves=[.15,.3,.45].map((r,i)=>{const wave=line(g,[[.35+r,.45,.25],[.4+r,.6,.25],[.35+r,.76,.25]]);wave.name=`support-wave-${i}`;return wave;});
   tick(t=>waves.forEach((wave,i)=>{wave.visible=sceneCycle(t,2.5,i*.17)<.65;}));
  }
  if(type==='shield'){
   const verification=box(g,0,.18,.11,.7,.04,.025,paper);verification.name='shield-progress';tick(t=>{const u=easeMotion(sceneCycle(t,5));verification.scale.x=.1+.9*u;});
  }
  return g;
 };
 // The low base anchors every object; route/step patterns are part of each composition.
 const base=box(root,0,-.11,0,4.65,.15,2,shadow);base.renderOrder=-100;
 if(brief.floor==='route'){
  line(root,[[-2.05,.005,.65],[-.6,.005,.65],[.1,.005,-.5],[2.05,.005,-.5]]);
  for(let i=0;i<10;i++)box(root,-1.9+i*.41,.01,.75,.12,.014,.022,pale);
 }else if(brief.floor==='steps'){
  for(let i=0;i<3;i++)box(root,-1.4+i*1.4,.11+i*.16,0,1.25,.22+i*.32,1.4,paper);
 }else if(brief.floor==='network'){
  for(const x of [-1.5,0,1.5]){line(root,[[x,.005,-.75],[x,.005,.75]]);ball(root,x,.035,.75,.04,accent);}line(root,[[-1.5,.01,.55],[1.5,.01,.55]]);
 }else if(brief.floor==='desk'){
  box(root,0,-.02,-.78,4.35,.02,.05,pale);box(root,1.8,.012,.59,.6,.014,.24,paper);
 }
 root.traverse(object=>{object.renderOrder=-90;});base.renderOrder=-100;
 const actors=brief.actors.map((actor,index)=>{const object=models(actor.object);object.userData.phase=brief.id==='commerce-journey'?0:index*.8;object.position.set(actor.x,actor.y,actor.z);object.scale.setScalar(actor.scale);object.rotation.y=actor.object==='truck'?.15:index%2?-.13:.12;root.add(object);return {object,actor,index};});
 const packets:T.Mesh[]=[];
 const flows=['api-request-pipeline','developer-workbench','developer-operations','api-release-train','aio-answer-workspace','aio-next-workshop'];
 if(flows.includes(brief.id)){
  line(root,[[-1.8,.12,.72],[1.8,.12,.72]]).renderOrder=-80;
  for(let i=0;i<2;i++){const packet=box(root,0,.18,.72,.22,.16,.18,i?paper:accent);packet.name=`request-packet-${i}`;packets.push(packet);}
 }
 const floorDashes=root.children.filter(o=>o instanceof T.Mesh&&o!==base&&o.position.y===.01);
 scene.add(new T.AmbientLight('#ffffff',.65));const light=new T.DirectionalLight('#ffffff',.7);light.position.set(-3,7,6);scene.add(light);
 const camera=new T.OrthographicCamera(-3.5,3.5,2.3,-2.3,.1,40);camera.position.set(6.8,4.6,8.5);camera.lookAt(0,.65,0);
 // Story order: left to right, one step at a time, with a token handing work on.
 const order=[...actors].sort((a,b)=>a.actor.x-b.actor.x);
 const journey=brief.id==='commerce-journey';
 const token=ball(root,0,0,0,.09,accent);token.name='story-token';token.visible=false;
 const STEP=3.2;
 let disposed=false;
 return {scene,camera,root,
  animate(seconds:number,pointerX=0,pointerY=0,intensity=1){
   const time=seconds*intensity;root.rotation.y=pointerX*.045;root.rotation.x=pointerY*.02;
   for(const {object,actor} of actors){object.position.set(actor.x,actor.y,actor.z);object.rotation.z=0;object.scale.setScalar(actor.scale);object.visible=true;
    if(brief.id==='commerce-journey'&&actor.object==='parcel'){const parcel=shipmentFrame(time);object.position.set(parcel.x,.025,parcel.z);object.scale.setScalar(actor.scale*parcel.scale);object.visible=parcel.scale>.01;}
   }
   const count=order.length;
   const index=journey?(sceneCycle(time,10)<.32?0:sceneCycle(time,10)<.7?1:2):Math.floor(time/STEP)%count;
   const local=((time%STEP)+STEP)%STEP;
   const current=order[Math.min(index,count-1)];
   if(!journey&&count>1){
    const previous=order[(index+count-1)%count];
    const travel=easeMotion(local/.9),grow=easeMotion(local/.45)*easeMotion((STEP-local)/.45);
    for(const {object,actor} of order){const on=object===current.object?grow:0;object.scale.setScalar(actor.scale*(.92+.18*on));object.position.y=actor.y+.14*on;}
    const top=(a:SceneActor)=>a.y+1.75*a.scale;
    const a=previous.actor,b=current.actor,u=index===0?1:travel;
    token.visible=true;token.position.set(a.x+(b.x-a.x)*u,top(a)+(top(b)-top(a))*u+Math.sin(u*Math.PI)*.45,a.z+(b.z-a.z)*u);
   }
   // Only the active step works; the others wait in a finished pose.
   for(const item of ticks){const owned=order.some(a=>a.object===item.owner);item.run(journey||count<2||!owned?time+Number(item.owner.userData.phase||0):item.owner===current.object?local*2:STEP);}
   packets.forEach((packet,i)=>{const p=packetFrame(time,i);packet.position.x=p.x;packet.scale.setScalar(p.scale);packet.visible=p.scale>.01;});
   if(brief.actors.some(a=>a.object==='truck'))floorDashes.forEach((dash,i)=>{dash.position.x=-1.9+((i*.41-time*.35)%4.1+4.1)%4.1;});
   return Math.min(brief.labels.length-1,Math.floor(Math.min(index,count-1)*brief.labels.length/count));
  },
  dispose(){if(disposed)return;disposed=true;geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());scene.clear();},
 };
}
