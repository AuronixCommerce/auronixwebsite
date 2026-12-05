const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('../helpers/route-harness.cjs');

test('scene families cover public pages, private workspaces, guides and nested developer routes',()=>{
 const {spatialKind,spatialSeed}=harness().load('lib/spatial/policy.ts');
 for(const [path,kind] of [['/','commerce'],['/aio','intelligence'],['/aio/chat','intelligence'],['/aio/developers/console','developer'],['/supplier/track','supply'],['/amazon-store','marketplace'],['/help/catalog','knowledge'],['/admin/tickets','operations'],['/support/chat','operations']])assert.equal(spatialKind(path),kind);
 assert.equal(spatialSeed('/help/catalog'),spatialSeed('/help/catalog'));assert.notEqual(spatialSeed('/help/catalog'),spatialSeed('/help/documents'));
});
test('3D budgets bound mobile work and high-resolution framebuffer allocation',()=>{
 const {spatialBudget}=harness().load('lib/spatial/policy.ts');
 const mobile=spatialBudget(390,844,3,4),desktop=spatialBudget(1440,900,2,8),large=spatialBudget(7680,4320,3,16);
 assert.equal(mobile.compact,true);assert.ok(mobile.fps<desktop.fps);assert.ok(mobile.particles<desktop.particles);assert.ok(mobile.pixelRatio<=1.15);
 assert.ok(7680*4320*large.pixelRatio**2<=2800001);assert.ok(Number.isFinite(spatialBudget(0,0,0).pixelRatio));
});
test('scene clipping excludes offscreen windows and intersects scroll containers',()=>{
 const {intersectSpatialRect:clip}=harness().load('lib/spatial/policy.ts');
 const viewport={left:0,top:0,right:390,bottom:600};
 assert.equal(clip({left:40,top:700,right:300,bottom:900},viewport),null);
 const result=clip({left:-20,top:450,right:500,bottom:700},viewport);assert.deepEqual(result,{left:0,top:450,right:390,bottom:600});
 assert.deepEqual(clip(result,{left:20,top:0,right:370,bottom:560}),{left:20,top:450,right:370,bottom:560});
});
test('streamed content and keyboard resizing preserve follow mode, deliberate upward scrolling releases it',()=>{
 const {followChatScroll:follow}=harness().load('lib/aio/scroll.ts');
 assert.equal(follow(400,400,1100,400,true),true); // a new chunk increased the scroll height
 assert.equal(follow(400,400,900,250,true),true); // the keyboard reduced the visible pane
 assert.equal(follow(300,400,1100,400,true),false);
 assert.equal(follow(350,300,1100,400,false),false); // moving down a little must not jump to the end
 assert.equal(follow(690,350,1100,400,false),true);
 assert.equal(follow(-30,0,1100,400,true),true); // Safari rubber-band overscroll
});
test('the public developer API uses the website host and the existing authenticated route',()=>{
 const urls=harness().load('lib/developers/endpoints.ts');
 assert.equal(new URL(urls.AIO_CHAT_COMPLETIONS_URL).origin,'https://auronixcommerce.com');
 assert.equal(new URL(urls.AIO_CHAT_COMPLETIONS_URL).pathname,'/api/aio/v1/chat/completions');
 assert.equal(urls.AIO_API_BASE_URL,'https://auronixcommerce.com/api/aio/v1');
});
