const { test } = require("node:test");
const assert = require("node:assert/strict");
const React = require("react");
const {renderToStaticMarkup} = require("react-dom/server");
const ts = require("typescript");
const fs = require("node:fs");
const path = require("node:path");

const code = fs.readFileSync(path.resolve(__dirname, "../../components/site/ai-search-activity.tsx"), "utf8");
const mod = {};
const js = ts.transpileModule(code, {compilerOptions:{
  target:ts.ScriptTarget.ES2020, module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX
}}).outputText;
new Function("exports", "require", js)(mod, name => {
  if(name === "next/image") return {default:({src,alt})=>React.createElement("img",{src,alt})};
  if(name.startsWith("@/")) return {};
  return require(name);
});
const web = {id:"web:1",url:"https://example.com/",title:"Example"};
function render(pending,sources=[],phase="searching"){
  const event={type:"web_search",phase,query:"example",sources:[]};
  return renderToStaticMarkup(React.createElement(mod.AIOWebSearchActivity,{event,pending,sources}));
}
test("only an active Scout search can animate",()=>{
  assert.match(render(true),/snz-track/);
  assert.doesNotMatch(render(false),/snz-track|Searching with Scout/);
  assert.match(render(undefined),/Search interrupted/);
});
test("a restored search with web evidence retains links without a spinner",()=>{
  const result=render(false,[web]);
  assert.match(result,/View sources/);
  assert.doesNotMatch(result,/snz-track|Search interrupted/);
  assert.match(render(false,[{...web,id:"local:1"}]),/Search interrupted/);
});
test("terminal search events always stop animating",()=>{
  assert.match(render(true,[],"failed"),/Scout unavailable/);
  assert.match(render(true,[],"complete"),/No web results/);
  assert.doesNotMatch(render(true,[web],"complete"),/snz-track/);
});
