const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');
const {harness}=require('../helpers/route-harness.cjs');
function sceneHarness(){
 const frames=new Map(),renderers=[],resizeObservers=[],themeObservers=[];let sequence=0,clock=0;
 class Element extends EventTarget{dataset={spatialId:'supplier-workbench'};clientWidth=390;clientHeight=190;style={};setAttribute(){}appendChild(child){this.child=child;}remove(){this.removed=true;}getBoundingClientRect(){return {left:24,top:120,width:this.clientWidth,height:this.clientHeight};}}
 const element=new Element(),host=new Element(),document=new EventTarget();host.parentElement=element;element.parentElement=new Element();document.hidden=false;document.activeElement=null;document.documentElement={classList:{contains:()=>false}};
 class Renderer{constructor(){this.domElement=new Element();this.renders=[];renderers.push(this);}setQuality(){}setPrecision(){}setSize(width,height){this.size=[width,height];}clear(){}render(scene,camera){if(this.fail)throw Error('Render unavailable');this.renders.push({scene,aspect:(camera.right-camera.left)/(camera.top-camera.bottom)});}}
 const h=harness(),code=ts.transpileModule(fs.readFileSync('components/site/spatial-engine.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,module={exports:{}};
 vm.runInNewContext(code,{exports:module.exports,module,require:id=>id.includes('SVGRenderer')?{SVGRenderer:Renderer}:h.load(id.startsWith('@/')?id.slice(2)+'.ts':'components/site/business-models.ts'),document,performance:{now:()=>clock},requestAnimationFrame:cb=>{frames.set(++sequence,cb);return sequence;},cancelAnimationFrame:id=>frames.delete(id),ResizeObserver:class{constructor(cb){this.cb=cb;resizeObservers.push(this);}observe(){}disconnect(){this.disconnected=true;}},MutationObserver:class{constructor(cb){this.cb=cb;themeObservers.push(this);}observe(){}disconnect(){this.disconnected=true;}}});
 let failures=0;const engine=module.exports.mountSpatialScene(host,()=>failures++);
 return {element,host,document,engine,renderer:renderers[0],frames,resizeObservers,themeObservers,get failures(){return failures;},step(now=clock+100){clock=now;const pending=[...frames.values()];frames.clear();pending.forEach(cb=>cb(now));}};
}
test('a scene sizes and projects into its own section through mobile layout changes',()=>{
 const s=sceneHarness();s.step();assert.equal(s.host.child,s.renderer.domElement);assert.deepEqual(s.renderer.size,[390,190]);assert.equal(s.renderer.renders.at(-1).aspect,390/190);
 s.host.clientWidth=320;s.host.clientHeight=150;s.resizeObservers[0].cb();s.step();assert.deepEqual(s.renderer.size,[320,150]);assert.ok(Math.abs(s.renderer.renders.at(-1).aspect-320/150)<.0001);s.engine.dispose();
});
test('autoplay keeps advancing during form focus, suspends in hidden tabs and resumes automatically',()=>{
 const s=sceneHarness();s.step();const resources=new Set(),disposed=new Set();s.renderer.renders.at(-1).scene.traverse(o=>{if(o.geometry)resources.add(o.geometry);for(const m of [o.material].flat().filter(Boolean))resources.add(m);});for(const r of resources)r.addEventListener('dispose',()=>disposed.add(r));
 assert.equal(s.element.dataset.spatialState,'playing');const before=Number(s.element.dataset.spatialFrame);
 s.document.activeElement={matches:()=>true};s.document.dispatchEvent(new Event('focusin'));s.step();assert.ok(Number(s.element.dataset.spatialFrame)>before);assert.equal(s.frames.size,1);
 s.document.hidden=true;s.document.dispatchEvent(new Event('visibilitychange'));assert.equal(s.frames.size,0);s.step(100000);
 s.document.hidden=false;s.document.dispatchEvent(new Event('visibilitychange'));s.step(100100);assert.equal(s.frames.size,1);assert.equal(s.element.dataset.spatialState,'playing');
 s.engine.dispose();s.engine.dispose();assert.equal(s.frames.size,0);assert.equal(disposed.size,resources.size);assert.ok(s.renderer.domElement.removed);assert.ok(s.resizeObservers[0].disconnected);assert.ok(s.themeObservers[0].disconnected);
});
test('failed drawing restores the static illustration and removes the partial drawing',()=>{
 const s=sceneHarness();s.step();assert.equal(s.element.dataset.spatialReady,'true');s.renderer.fail=true;s.step();assert.equal(s.failures,1);assert.equal(s.element.dataset.spatialReady,undefined);assert.equal(s.frames.size,0);assert.ok(s.renderer.domElement.removed);s.engine.dispose();
});
test('theme and reduced-motion changes preserve a running scene',()=>{
 const s=sceneHarness();s.step();const previous=s.renderer.renders.at(-1).scene;s.engine.setReducedMotion(true);s.step();assert.equal(s.frames.size,1);s.document.documentElement.classList.contains=()=>true;s.themeObservers[0].cb();s.step();assert.notEqual(s.renderer.renders.at(-1).scene,previous);assert.equal(previous.children.length,0);assert.equal(s.frames.size,1);s.engine.dispose();
});
test('core business pages have purpose-specific models instead of a repeated logo scene',()=>{
 const h=harness(),{pageScene,PAGE_SCENES}=h.load('lib/spatial/blueprints.ts'),{businessWorld}=h.load('components/site/business-models.ts');
 assert.deepEqual(pageScene('/').actors.map(a=>a.object),['warehouse','parcel','store']);assert.deepEqual(pageScene('/supplier').actors.map(a=>a.object),['parcel','catalog','folder']);assert.deepEqual(pageScene('/partnership-call').actors.map(a=>a.object),['calendar','clock']);assert.deepEqual(pageScene('/aio/developers').actors.map(a=>a.object),['code','server','document']);
 assert.equal(new Set(Object.values(PAGE_SCENES).map(s=>s.id)).size,Object.keys(PAGE_SCENES).length);
 for(const brief of Object.values(PAGE_SCENES))for(const dark of [false,true]){const world=businessWorld(brief,dark);world.animate(100,.3,.2);world.scene.updateMatrixWorld(true);world.scene.traverse(o=>{assert.ok(o.position.toArray().every(Number.isFinite),brief.id);if(o.geometry)assert.ok(o.geometry.getAttribute('position').count>0,brief.id);});world.dispose();assert.equal(world.scene.children.length,0);}
});
test('page lookup covers production routes, aliases and private links without storing URL tokens',()=>{
 const {pageScene,PAGE_SCENES}=harness().load('lib/spatial/blueprints.ts');
 const walk=p=>fs.readdirSync(p,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(p+'/'+e.name):e.name==='page.tsx'?[p+'/'+e.name]:[]);
 for(const file of walk('app')){const route=file.slice(3,-9)||'/';if(['/ui-preview','/help/[slug]'].includes(route))continue;const actual=pageScene(route);assert.ok(route==='/'||actual.id!=='commerce-journey',route);}
 assert.equal(pageScene('/become-a-supplier'),PAGE_SCENES['/supplier']);assert.equal(pageScene('/cookies'),PAGE_SCENES['/cookie-policy']);assert.equal(pageScene('/seller/activate/private-test-token').id,'seller-invitation');assert.equal(pageScene('/go/private-test-token').id,'secure-link-handoff');assert.equal(pageScene('/help/email-verification').id,'help-email-verification');assert.equal(pageScene('/aio/developers/console?token=private').id,'developer-workbench');
});

test('shipments, API packets and clock hands follow visible, task-specific sequences',()=>{
 const h=harness(),{businessWorld}=h.load('components/site/business-models.ts'),{pageScene,PAGE_SCENES}=h.load('lib/spatial/blueprints.ts'),{shipmentFrame}=h.load('lib/spatial/motion.ts');
 const start=shipmentFrame(2),arrive=shipmentFrame(7);assert.ok(start.sourceDoor>.8);assert.ok(start.x<-.8);assert.ok(arrive.x>1);assert.ok(arrive.marketDoor>.6);
 const home=businessWorld(pageScene('/'),false);home.animate(2);const parcel=home.root.getObjectByName('model-parcel'),x=parcel.position.x;home.animate(7);assert.ok(parcel.position.x-x>2);home.dispose();
 const api=businessWorld(pageScene('/aio/developers'),false);api.animate(.4);const packet=api.root.getObjectByName('request-packet-0'),first=packet.position.x;api.animate(2.8);assert.ok(packet.position.x-first>1.4);api.dispose();
 const call=businessWorld(pageScene('/partnership-call'),false);call.animate(1);const hand=call.root.getObjectByName('minute-hand'),rotation=hand.rotation.z,day=call.root.getObjectByName('calendar-selection').position.clone();call.animate(4);assert.ok(Math.abs(hand.rotation.z-rotation)>1);assert.ok(!call.root.getObjectByName('calendar-selection').position.equals(day));call.dispose();
 const pose=world=>{world.scene.updateMatrixWorld(true);const result=[];world.root.traverse(o=>result.push(o.visible,...o.matrixWorld.elements));return result;};
 for(const brief of Object.values(PAGE_SCENES)){const world=businessWorld(brief,false);world.animate(2.5);const a=pose(world);world.animate(5.5);assert.notDeepEqual(pose(world),a,brief.id+' must visibly advance');world.dispose();}
});

test('a previously stored pause cannot prevent automatic startup',async()=>{
 const effects=[],refs=[{current:{dataset:{},parentElement:{}}},{current:{}}],h=harness();let reads=0,mounts=0,reduced=null,disposed=0;
 const media=new EventTarget();media.matches=false;
 const mod={exports:{}},code=ts.transpileModule(fs.readFileSync('components/site/spatial-stage.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 vm.runInNewContext(code,{module:mod,exports:mod.exports,require:id=>{
  if(id==='react')return {useEffect:fn=>effects.push(fn),useRef:()=>refs.shift()};
  if(id==='next/navigation')return {usePathname:()=>'/supplier'};
  if(id==='./business-poster')return {BusinessPoster:()=>null};
  if(id==='./spatial-engine')return {mountSpatialScene:()=>{mounts++;return {setReducedMotion:v=>{reduced=v;},dispose:()=>{disposed++;}};}};
  if(id.startsWith('@/'))return h.load(id.slice(2)+'.ts');return require(id);
 },localStorage:{getItem:()=>{reads++;return '1';}},matchMedia:()=>media,IntersectionObserver:class{constructor(cb){this.cb=cb;}observe(){this.cb([{isIntersecting:true}]);}disconnect(){}}});
 const tree=mod.exports.SpatialStage({}),cleanup=effects[0]();await new Promise(resolve=>setImmediate(resolve));assert.equal(mounts,1);assert.equal(reduced,false);assert.equal(reads,0);assert.equal(tree.props['data-spatial-autoplay'],'true');cleanup();assert.equal(disposed,1);
});
