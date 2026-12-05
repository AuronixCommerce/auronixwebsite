import * as T from 'three';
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
 const models=(type:BusinessObject):T.Group=>{
  const g=new T.Group();
  switch(type){
   case 'parcel':
    box(g,0,.38,0,.85,.72,.72,accent);box(g,0,.75,0,.14,.018,.73,paper);box(g,0,.38,.366,.14,.72,.015,paper);box(g,.23,.49,.38,.2,.14,.018,paper);break;
   case 'warehouse':{
    box(g,0,.49,0,1.5,.98,.92,paper);const roof=shape(g,[[-.84,0],[.84,0],[0,.42]],1.03,ink);roof.position.set(0,.98,-.52);
    box(g,0,.33,.475,.56,.65,.03,ink);for(let i=0;i<4;i++)box(g,0,.13+i*.14,.5,.51,.025,.02,pale);
    box(g,-.52,.65,.48,.24,.24,.03,accent);box(g,.52,.65,.48,.24,.24,.03,accent);break;}
   case 'catalog':
    box(g,0,.77,0,1.13,1.54,.1,paper);box(g,-.24,1.33,.065,.48,.06,.015,ink);
    for(let i=0;i<4;i++){const x=i%2?.26:-.26,y=i<2?1.02:.49;box(g,x,y,.11,.36,.35,.08,i%2?accent:pale);box(g,x,y-.24,.07,.35,.025,.02,ink);}break;
   case 'store':
    box(g,0,.55,0,1.3,1.1,.75,paper);box(g,-.29,.43,.39,.5,.7,.035,ink);box(g,.32,.36,.39,.33,.71,.035,pale);
    for(let i=0;i<6;i++)box(g,-.54+i*.216,1.13,.13,.216,.16,1.08,i%2?paper:accent);
    box(g,-.27,.35,.45,.16,.17,.12,accent);box(g,-.48,.27,.45,.14,.13,.12,paper);break;
   case 'truck':
    box(g,-.28,.6,0,1.15,.78,.69,paper);box(g,.58,.4,0,.53,.54,.69,accent);box(g,.65,.72,0,.38,.19,.64,accent);box(g,.73,.68,.354,.21,.2,.02,ink);
    for(const x of [-.65,.62])for(const z of [-.37,.37]){const wheel=cylinder(g,x,.17,z,.16,.16,.09,ink);wheel.rotation.x=Math.PI/2;const hub=cylinder(g,x,.17,z*1.12,.065,.065,.012,pale);hub.rotation.x=Math.PI/2;}break;
   case 'document':case 'receipt':
    box(g,0,.72,0,1,1.44,.07,paper);box(g,-.22,1.27,.05,.27,.12,.02,accent);rules(g,1.02,.05);
    if(type==='receipt'){for(let i=0;i<4;i++){const tooth=shape(g,[[-.12,0],[.12,0],[0,-.12]],.07,paper);tooth.position.set(-.37+i*.25,0,-.035);}box(g,.18,.18,.05,.38,.06,.02,ink);}break;
   case 'envelope':
    box(g,0,.43,0,1.35,.84,.12,accent);line(g,[[-.66,.83,.071],[0,.38,.071],[.66,.83,.071]]);
    box(g,0,1.03,-.09,1.08,.7,.05,paper);rules(g,1.21,-.055);break;
   case 'calendar':
    box(g,0,.77,0,1.2,1.53,.12,paper);box(g,0,1.34,.08,1.2,.3,.06,accent);
    for(let i=0;i<9;i++)box(g,-.35+(i%3)*.35,1.02-Math.floor(i/3)*.3,.08,.18,.15,.025,i===4?accent:pale);
    for(const x of [-.35,.35])box(g,x,1.52,0,.06,.24,.15,ink);break;
   case 'clock':{
    const dial=cylinder(g,0,.61,0,.57,.57,.12,paper,24);dial.rotation.x=Math.PI/2;
    line(g,[[0,.61,.08],[0,.96,.08]]);line(g,[[0,.61,.08],[.27,.61,.08]]);ball(g,0,.61,.1,.04,ink);break;}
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
   case 'chart':
    for(let i=0;i<4;i++){const h=[.42,.83,.64,1.26][i];box(g,-.57+i*.38,h/2,0,.23,h,.38,i===3?accent:pale);}line(g,[[-.68,.67,.23],[-.22,1.03,.23],[.16,.88,.23],[.65,1.5,.23]]);break;
   case 'bell':
    cylinder(g,0,.64,0,.23,.5,.7,accent);cylinder(g,0,.28,0,.57,.57,.08,ink);ball(g,0,.14,0,.11,pale);ball(g,0,1.04,0,.08,ink);break;
   case 'people':
    for(let i=0;i<3;i++){const x=(i-1)*.44,scale=i===1?1:.8;const person=new T.Group();cylinder(person,0,.37,0,.16,.21,.65,i===1?accent:ink);ball(person,0,.88,0,.18,pale);person.scale.setScalar(scale);person.position.set(x,0,i===1?.2:-.1);g.add(person);}break;
   case 'settings':
    box(g,0,.76,0,1.32,1.51,.08,paper);for(let i=0;i<3;i++){const x=(i-1)*.35;box(g,x,.78,.055,.035,1.07,.02,pale);box(g,x,[.53,1.03,.74][i],.12,.23,.19,.1,i===1?accent:ink);}break;
   case 'nodes':{
    const points=[[-.7,.9,0],[-.28,1.43,-.3],[.45,1.2,.1],[.72,.55,0],[0,.22,.35],[-.53,.35,-.2]];
    points.forEach((p,i)=>{line(g,[p,points[(i+1)%points.length]]);line(g,[p,points[(i+3)%points.length]]);ball(g,p[0],p[1],p[2],i===2?.18:.1,i%2?accent:ink);});break;}
   case 'plane':
    shape(g,[[-.7,.26],[.75,.8],[-.14,-.12],[0,.42]],.025,accent);line(g,[[-.7,.26,.04],[0,.42,.04],[.75,.8,.04]]);g.rotation.x=-.15;break;
   case 'lock':{
    box(g,0,.4,0,.83,.72,.32,accent);const arch=new T.Mesh(own(new T.TorusGeometry(.28,.07,6,14,Math.PI)),ink);arch.position.y=.84;g.add(arch);ball(g,0,.45,.18,.065,ink);box(g,0,.34,.18,.05,.16,.02,ink);break;}
   case 'scales':
    cylinder(g,0,.7,0,.045,.045,1.4,ink);box(g,0,1.35,0,1.5,.06,.08,ink);box(g,0,.04,0,.65,.08,.48,pale);
    for(const x of [-.65,.65]){line(g,[[x,1.35,0],[x-.25,.64,0],[x+.25,.64,0],[x,1.35,0]]);cylinder(g,x,.61,0,.31,.19,.08,accent);}break;
   case 'folder':
    box(g,0,.16,0,1.28,.1,.88,ink);box(g,0,.31,-.15,1.1,.08,.72,paper);box(g,0,.48,-.28,1,.08,.65,pale);box(g,-.38,.55,-.55,.35,.12,.05,accent);break;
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
 const actors=brief.actors.map((actor,index)=>{const object=models(actor.object);object.position.set(actor.x,actor.y,actor.z);object.scale.setScalar(actor.scale);object.rotation.y=actor.object==='truck'?.15:index%2?-.13:.12;root.add(object);return {object,actor,index};});
 scene.add(new T.AmbientLight('#ffffff',.65));const light=new T.DirectionalLight('#ffffff',.7);light.position.set(-3,7,6);scene.add(light);
 const camera=new T.OrthographicCamera(-3.5,3.5,2.3,-2.3,.1,40);camera.position.set(6.8,4.6,8.5);camera.lookAt(0,.65,0);
 let disposed=false;
 return {scene,camera,root,
  animate(time:number,pointerX=0,pointerY=0){root.rotation.y=pointerX*.045;root.rotation.x=pointerY*.02;for(const {object,actor,index} of actors){const wave=Math.sin(time*.8+index*.9);object.position.set(actor.x,actor.y,actor.z);object.rotation.z=0;
   if(actor.motion==='lift')object.position.y+=.05+.05*wave;
   if(actor.motion==='glide')object.position.x+=Math.sin(time*.35+index)*.18;
   if(actor.motion==='sway')object.rotation.z=wave*.025;
   if(actor.motion==='turn')object.rotation.y=.15+Math.sin(time*.4)*.2;
   if(actor.motion==='pulse')object.position.y+=Math.sin(time*.6)*.035;
  }},
  dispose(){if(disposed)return;disposed=true;geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());scene.clear();},
 };
}
