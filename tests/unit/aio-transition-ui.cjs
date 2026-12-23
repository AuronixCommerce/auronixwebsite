const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ts=require('typescript');
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const {harness}=require('../helpers/route-harness.cjs');
const root=path.resolve(__dirname,'../..');
function loadPanel(){
 const file='components/site/aio-farewell-chat.tsx';
 const code=ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 const mocks={
  'next/link':({children,...props})=>React.createElement('a',props,children),
  './auronix-mark':{AuronixMark:()=>React.createElement('span',{'data-mark':true})},
  './ai-message-content':{AIMessageContent:({content})=>React.createElement('p',null,content)},
  '@/lib/aio/stream':{},
  '@/lib/aio/launch':harness().load('lib/aio/launch.ts'),
 };
 const mod={exports:{}};new Function('require','module','exports',code)(id=>mocks[id]||require(id),mod,mod.exports);
 return mod.exports.AioFarewellChat;
}
test('retirement preserves the full AIO One chat beneath a disabled overlay',()=>{
 const Panel=loadPanel();
 const open=renderToStaticMarkup(React.createElement(Panel,{launched:false}));
 const closed=renderToStaticMarkup(React.createElement(Panel,{launched:true}));
 assert.match(open,/farewell-input/);assert.doesNotMatch(open,/aio-model-lock-card/);
 assert.match(closed,/<fieldset[^>]*disabled=""/);assert.match(closed,/DISCONTINUED/);assert.match(closed,/aio-model-lock-card/);
 assert.match(closed,/farewell-input/);assert.match(closed,/What would you like to ask/);assert.match(closed,/START WITH A THOUGHT/);
 assert.match(closed,/href="\/aio\/3#aio-three-chat"/);
});
test('AIO 3 chat is visible and locked before launch and becomes usable in place at launch',()=>{
 const Panel=loadPanel();
 const locked=renderToStaticMarkup(React.createElement(Panel,{launched:false,kind:'welcome',lockDetails:React.createElement('div',{role:'timer'},'04 days remaining')}));
 const live=renderToStaticMarkup(React.createElement(Panel,{launched:true,kind:'welcome'}));
 assert.match(locked,/aio-three-input/);assert.match(locked,/<fieldset[^>]*disabled=""/);assert.match(locked,/04 days remaining/);assert.match(locked,/LOCKED UNTIL LAUNCH/);assert.match(locked,/href="#aio-three-early-access"/);assert.match(locked,/Access with password/);
 assert.match(live,/aio-three-input/);assert.match(live,/AVAILABLE NOW/);assert.doesNotMatch(live,/aio-model-lock-card|<fieldset[^>]*disabled|role="timer"/);
 assert.match(live,/Help me think through a difficult decision/);
});

test('an already-open chat unlocks at the deadline and rechecks after a background tab returns',()=>{
 const launch=harness().load('lib/aio/launch.ts');
 const previous={window:global.window,document:global.document,setTimeout:global.setTimeout,clearTimeout:global.clearTimeout,now:Date.now};
 let now=launch.AIO_LAUNCH_AT-1000,state=false,effect,cleanup,scheduled;
 const doc=new EventTarget(),win=new EventTarget();
 try{
  Date.now=()=>now;global.document=doc;global.window=win;
  global.setTimeout=(fn,delay)=>{scheduled={fn,delay};return 1;};global.clearTimeout=()=>{};
  const react={useState:initial=>[initial,next=>{state=next;}],useEffect:fn=>{effect=fn;}};
  const code=ts.transpileModule(fs.readFileSync(path.join(root,'components/site/use-aio-launch-state.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  const mod={exports:{}};const mocks={react,'@/lib/aio/launch':launch,'./aio-farewell-chat':{},'./aio3-early-access':{},'./aio3-preview-chat':{},'./auronix-mark':{},'next/link':{}};
  new Function('require','module','exports',code)(id=>mocks[id]||require(id),mod,mod.exports);
  mod.exports.useAioLaunchState();cleanup=effect();assert.equal(state,false);assert.ok(scheduled.delay>=1000&&scheduled.delay<=1100);
  now=launch.AIO_LAUNCH_AT;scheduled.fn();assert.equal(state,true);
  now=launch.AIO_LAUNCH_AT-1;doc.dispatchEvent(new Event('visibilitychange'));assert.equal(state,false);
  now=launch.AIO_LAUNCH_AT+1;win.dispatchEvent(new Event('focus'));assert.equal(state,true);
  cleanup();state=false;win.dispatchEvent(new Event('focus'));assert.equal(state,false);
 }finally{Date.now=previous.now;for(const key of ['window','document','setTimeout','clearTimeout']){if(previous[key]===undefined)delete global[key];else global[key]=previous[key];}}
});
