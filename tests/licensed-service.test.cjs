'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createLicensedService,parseUsfm}=require('../licensed-service.cjs');
const ok=data=>({ok:true,status:200,json:async()=>data});
test('licensed search verifies the original exact phrase and preserves publisher attribution',async()=>{
 const requests=[];
 const service=createLicensedService({apiKey:()=> 'fake-private-key',fetchImpl:async(url,options)=>{
  requests.push({url,options});assert.equal(url.origin,'https://api.youversion.com');assert.equal(options.headers['X-YVP-App-Key'],'fake-private-key');assert.equal(options.redirect,'error');
  if(url.pathname==='/v1/bibles/111')return ok({id:111,copyright:'Publisher attribution',publisher_url:'https://publisher.example/'});
  if(url.pathname==='/v1/search-verses')return ok({verses:[{reference:'JHN.3.16'},{reference:'JHN.3.17'},{reference:'JHN.3.18-19'}],search_instead_for:'lov',next_page_token:'cGFnZTI='});
  const id=decodeURIComponent(url.pathname.split('/').at(-1));
  return ok({id,content:({'JHN.3.16':'True love remains.','JHN.3.17':'A lovely day.','JHN.3.18':'Love endures.','JHN.3.19':'Unrelated text.'})[id]});
 }});
 const result=await service.search({edition:'NIV',query:'love'});
 assert.equal(result.ok,true);assert.deepEqual(result.verses.map(v=>v.ref),[[43,3,16],[43,3,18]]);assert.equal(result.attribution.text,'Publisher attribution');assert.equal(result.corrected,true);assert.equal(result.nextPageToken,'cGFnZTI=');assert.ok(!JSON.stringify(result).includes('fake-private-key'));
 const search=requests.find(r=>r.url.pathname==='/v1/search-verses');assert.equal(search.url.searchParams.get('user_intent'),'text');assert.equal(search.url.searchParams.get('bible_id'),'111');
});
test('licensed passages reject unapproved editions and never substitute a different reference',async()=>{
 let calls=0;const service=createLicensedService({apiKey:()=> 'fake-private-key',fetchImpl:async(url)=>{calls++;if(url.pathname==='/v1/bibles/52')return ok({id:52,copyright:'DHH attribution'});return ok({id:'JHN.3.17',content:'A different verse.'})}});
 const result=await service.batch({edition:'DHH94I',refs:[[43,3,16]]});assert.deepEqual(result.verses,[{ref:[43,3,16],error:'notFound'}]);
 const before=calls;assert.equal((await service.batch({edition:'https://example.com',refs:[[43,3,16]]})).error,'invalid');assert.equal((await service.batch({edition:'NVI',refs:[[67,1,1]]})).error,'invalid');assert.equal(calls,before);
 assert.deepEqual(parseUsfm('1JN.4.9-10'),[[62,4,9],[62,4,10]]);assert.equal(parseUsfm('JHN.3'),null);
});
test('license and attribution failures stop requests before displaying text',async()=>{
 let calls=0;const denied=createLicensedService({apiKey:()=> 'fake-private-key',fetchImpl:async()=>{calls++;return {ok:false,status:403}}});assert.deepEqual(await denied.batch({edition:'LSB',refs:[[43,3,16]]}),{ok:false,error:'license'});assert.equal(calls,1);
 const noAttribution=createLicensedService({apiKey:()=> 'fake-private-key',fetchImpl:async()=>ok({id:3345})});assert.deepEqual(await noAttribution.batch({edition:'LSB',refs:[[43,3,16]]}),{ok:false,error:'attribution'});
});
