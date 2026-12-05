const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');
const T=require('three');
const {harness}=require('../helpers/route-harness.cjs');

function sceneHarness(){
 const frames=new Map(),renderers=[],resizeObservers=[],themeObservers=[];
 let sequence=0,clock=0;
 class Element extends EventTarget{
  dataset={spatialScene:'supply',spatialSeed:'17'};clientWidth=390;clientHeight=190;
  removeAttribute(name){if(name==='data-spatial-ready')delete this.dataset.spatialReady;}
  getBoundingClientRect(){return {left:24,top:120,width:this.clientWidth,height:this.clientHeight};}
 }
 const element=new Element(),canvas=new Element(),document=new EventTarget();
 canvas.parentElement=element;canvas.getContext=()=>({});
 document.hidden=false;document.activeElement=null;document.documentElement={classList:{contains:()=>false}};
 class Renderer{
  constructor(options){this.canvas=options.canvas;this.renders=[];this.disposals=0;this.contextLosses=0;renderers.push(this);}
  setClearColor(){} setPixelRatio(value){this.pixelRatio=value;} setSize(width,height){this.size=[width,height];}
  render(scene,camera){this.renders.push({scene,aspect:camera.aspect});}
  dispose(){this.disposals++;} forceContextLoss(){this.contextLosses++;}
 }
 const code=ts.transpileModule(fs.readFileSync('components/site/spatial-engine.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
 const module={exports:{}};
 vm.runInNewContext(code,{exports:module.exports,module,require:id=>id==='three'?{...T,WebGLRenderer:Renderer}:harness().load('lib/spatial/policy.ts'),document,navigator:{hardwareConcurrency:4},devicePixelRatio:3,performance:{now:()=>clock},requestAnimationFrame:cb=>{frames.set(++sequence,cb);return sequence;},cancelAnimationFrame:id=>frames.delete(id),ResizeObserver:class{constructor(cb){this.cb=cb;resizeObservers.push(this);}observe(){}disconnect(){this.disconnected=true;}},MutationObserver:class{constructor(cb){this.cb=cb;themeObservers.push(this);}observe(){}disconnect(){this.disconnected=true;}}});
 let failures=0;
 const engine=module.exports.mountSpatialScene(canvas,()=>failures++);
 return {element,canvas,document,engine,renderer:renderers[0],frames,resizeObservers,themeObservers,get failures(){return failures;},step(now=clock+100){clock=now;const pending=[...frames.values()];frames.clear();pending.forEach(cb=>cb(now));}};
}

test('a scene sizes and projects into its own section through mobile layout changes',()=>{
 const s=sceneHarness();s.step();
 assert.equal(s.renderer.canvas.parentElement,s.element);
 assert.deepEqual(s.renderer.size,[390,190]);assert.equal(s.renderer.renders.at(-1).aspect,390/190);
 assert.ok(s.renderer.pixelRatio<=1.15);
 s.element.clientWidth=320;s.element.clientHeight=150;s.resizeObservers[0].cb();s.step();
 assert.deepEqual(s.renderer.size,[320,150]);assert.equal(s.renderer.renders.at(-1).aspect,320/150);
 s.engine.dispose();
});

test('paused and hidden scenes stop their animation loops and release resources when removed',()=>{
 const s=sceneHarness();s.step();
 const geometries=new Set(),materials=new Set(),disposed=new Set();
 s.renderer.renders.at(-1).scene.traverse(object=>{if(object.geometry)geometries.add(object.geometry);for(const material of [object.material].flat().filter(Boolean))materials.add(material);});
 for(const resource of [...geometries,...materials])resource.addEventListener('dispose',()=>disposed.add(resource));
 s.engine.pause(true);s.step();assert.equal(s.frames.size,0);
 s.engine.pause(false);s.step();assert.equal(s.frames.size,1);
 s.document.hidden=true;s.document.dispatchEvent(new Event('visibilitychange'));assert.equal(s.frames.size,0);
 s.document.hidden=false;s.document.dispatchEvent(new Event('visibilitychange'));s.step();assert.equal(s.frames.size,1);
 s.engine.dispose();s.engine.dispose();
 assert.equal(s.frames.size,0);assert.equal(s.renderer.disposals,1);assert.equal(s.renderer.contextLosses,1);
 assert.equal(disposed.size,geometries.size+materials.size);assert.ok(s.resizeObservers[0].disconnected);assert.ok(s.themeObservers[0].disconnected);
});

test('context loss removes the rendered-ready state and stops drawing instead of leaving a floating frame',()=>{
 const s=sceneHarness();s.step();assert.equal(s.element.dataset.spatialReady,'true');
 s.canvas.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
 assert.equal(s.failures,1);assert.equal(s.element.dataset.spatialReady,undefined);assert.equal(s.frames.size,0);
 const count=s.renderer.renders.length;s.step();assert.equal(s.renderer.renders.length,count);s.engine.dispose();
});
