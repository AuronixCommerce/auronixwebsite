const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ts=require('typescript');
const React=require('react');
const {renderToStaticMarkup}=require('react-dom/server');
const root=path.resolve(__dirname,'../..');
function load(file,cache={}){
 if(cache[file])return cache[file];
 const mod={exports:{}};
 const code=ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 const requireLocal=id=>{
  if(id.endsWith('.css'))return {__esModule:true,default:new Proxy({},{get:(_,name)=>String(name)})};
  if(id==='next/image')return {__esModule:true,default:({priority,fill,unoptimized,...props})=>React.createElement('img',props)};
  if(id==='next/link')return {__esModule:true,default:({children,...props})=>React.createElement('a',props,children)};
  if(id.startsWith('@/')||id.startsWith('.')){const base=id.startsWith('@/')?id.slice(2):path.join(path.dirname(file),id);const match=['.ts','.tsx'].map(ext=>base+ext).find(p=>fs.existsSync(path.join(root,p)));return load(match,cache);}
  return require(id);
 };
 new Function('require','module','exports',code)(requireLocal,mod,mod.exports);return cache[file]=mod.exports;
}
test('brand showcase keeps shopping external, preserves exact metadata, and publishes no stale commercial claims',()=>{
 const page=load('app/projects/kesar-lane/page.tsx'),html=renderToStaticMarkup(React.createElement(page.default));
 assert.equal(page.metadata.title.absolute,'Kesar Lane | Auronix Commerce');
 assert.equal(page.metadata.alternates.canonical,'/projects/kesar-lane');
 assert.match(page.metadata.openGraph.images[0].url,/\/projects\/kesar-lane\/opengraph-image$/);
 assert.equal((html.match(/<h1\b/g)||[]).length,1);assert.match(html,/Everyday car/);
 assert.doesNotMatch(html,/<form|<input|aggregateRating|reviewCount/i);
 assert.doesNotMatch(html.replace(/<[^>]*>/g,' '),/\bRs\.|2,499|\b725\b|10,000|40%|2 left|free shipping/i);
 for(const anchor of html.matchAll(/<a\b[^>]*href="(https:[^"]+)"[^>]*>/g)){
  const url=new URL(anchor[1]);assert.equal(url.hostname,'kesarlane.myshopify.com');assert.equal(url.protocol,'https:');assert.match(anchor[0],/rel="noopener noreferrer"/);assert.match(anchor[0],/target="_blank"/);
 }
 for(const id of ['storefront','the-toolkit','the-idea','shopping-details'])assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(html,/within 30 days of receiving your order/);assert.match(html,/policies\/refund-policy/);
 assert.doesNotMatch(html,/policies\/shipping-policy|policies\/terms-of-service/);
});
test('homepage brand feature links to the showcase and real store with accessible photography',()=>{
 const {KesarLaneFeature}=load('components/brands/kesar-lane-feature.tsx'),html=renderToStaticMarkup(React.createElement(KesarLaneFeature));
 assert.match(html,/OUR BRANDS \/ KESAR LANE/);assert.match(html,/href="\/projects\/kesar-lane"/);
 assert.match(html,/Visit Store/);assert.match(html,/Cash on Delivery available on eligible orders/);
 assert.match(html,/alt="Open red 46-Piece Repair Toolkit/);assert.match(html,/640w, [^"]+1254w/);
});
test('shared navigation discovers the brand on desktop, mobile and site search without a duplicate menu',()=>{
 const {NAV_GROUPS,PUBLIC_PAGES,pageFor}=load('lib/design/navigation.ts');
 assert.equal(NAV_GROUPS.filter(g=>g.paths.includes('/projects/kesar-lane')).length,1);
 assert.equal(NAV_GROUPS.find(g=>g.paths.includes('/projects/kesar-lane')).title,'Company');
 assert.equal(PUBLIC_PAGES.filter(p=>p.path==='/projects/kesar-lane').length,1);
 assert.equal(pageFor('/projects/kesar-lane').title,'Kesar Lane');
});
