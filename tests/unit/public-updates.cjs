const {test}=require('node:test');
const assert=require('node:assert/strict');
const {harness}=require('../helpers/route-harness.cjs');

test('public updates require an explicit public audience and omit internal metadata, drafts and future entries',async()=>{
 const records={
  legacy:{published:true,title:'Admin maintenance',summary:'Internal operations',releaseDate:1,createdBy:'private-admin'},
  internal:{audience:'internal',published:true,title:'Private note',summary:'Hidden',releaseDate:2},
  draft:{audience:'public',published:false,title:'Draft',summary:'Hidden',releaseDate:3},
  future:{audience:'public',published:true,title:'Future',summary:'Hidden',releaseDate:Date.now()+86400000},
  public:{audience:'public',published:true,title:'Better chat',summary:'A clearer workspace.',releaseDate:4,features:['Model selection',null,{secret:'not text'}],fixes:[],improvements:[],createdBy:'private-admin',internalNotes:'Do not expose',version:'1.2'},
  malformed:null,
 };
 const h=harness({siteChangelog:records}),notes=h.load('lib/public-updates.ts');
 const result=notes.publicReleaseNotes(records);
 assert.equal(result.length,1);assert.equal(result[0].id,'public');assert.deepEqual(result[0].features,['Model selection']);
 assert.equal(result[0].createdBy,undefined);assert.equal(result[0].internalNotes,undefined);
 const response=await h.load('app/api/public/changelog/route.ts').GET();const data=await response.json();
 assert.ok(data.some(r=>r.id==='public'));assert.ok(!data.some(r=>['legacy','internal','draft','future'].includes(r.id)));
 assert.doesNotMatch(JSON.stringify(data),/private-admin|Internal operations|Do not expose/);
});

test('public release notes keep a useful customer-facing fallback when stored notes are absent',()=>{
 const notes=harness().load('lib/public-updates.ts');
 for(const value of [null,[],false,'bad'])assert.deepEqual(notes.publicReleaseNotes(value),[]);
 const releases=notes.mergePublicReleases(null);assert.ok(releases.length);assert.match(releases[0].features.join(' '),/AIO/);
 assert.doesNotMatch(JSON.stringify(releases),/SMTP|Firebase|administrators|maintenance toggles|database persistence/);
});

test('announcement links keep valid destinations and reject script or disguised external paths',()=>{
 const {announcementHref:href}=harness().load('lib/announcement.ts');
 for(const s of ['javascript:alert(1)','//evil.test','/\\evil.test','data:text/html,test','/path with spaces',null])assert.equal(href(s),'');
 assert.equal(href('/whats-new'),'/whats-new');assert.equal(href('https://auronixcommerce.com/aio'),'https://auronixcommerce.com/aio');
});
