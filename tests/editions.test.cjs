'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createEsvService}=require('../esv-service.cjs');
test('requested online editions link to the selected passage and reject invalid input',async()=>{
 const {onlineEditions,editionLink}=await import('../editions.mjs');
 assert.deepEqual(onlineEditions.map(v=>v.id),['LSB','NIV','ESV','DHH94I','RVA2015','NVI']);
 assert.equal(editionLink('LSB',[43,3,16]),'https://www.bible.com/bible/3345/JHN.3.16');
 assert.equal(editionLink('RVA2015',[22,1,1]),'https://www.bible.com/bible/1782/SNG.1.1');
 assert.equal(editionLink('NVI',[66,22,21]),'https://www.bible.com/bible/128/REV.22.21');
 assert.equal(editionLink('NVI',[67,1,1]),null);
 assert.equal(editionLink('unknown',[1,1,1]),null);
});
test('ESV requests exactly one selected verse, keeps the copyright notice and does not expose credentials',async()=>{
 let called=false;
 const service=createEsvService({apiKey:()=> 'test-private-key',fetchImpl:async(url,options)=>{
  called=true;assert.equal(url.origin,'https://api.esv.org');assert.equal(url.searchParams.get('q'),'43003016');assert.equal(url.searchParams.get('include-copyright'),'true');assert.equal(options.headers.Authorization,'Token test-private-key');
  return {ok:true,json:async()=>({passages:['exact text and ESV notice']})};
 }});
 const result=await service.passage({book:43,chapter:3,verse:16});
 assert.deepEqual(result,{ok:true,text:'exact text and ESV notice'});assert.ok(called);assert.ok(!JSON.stringify(result).includes('test-private-key'));
});
test('ESV rejects invalid references and handles provider authorization errors safely',async()=>{
 let called=false;const service=createEsvService({apiKey:()=> 'secret',fetchImpl:async()=>{called=true;return {ok:false,status:401}}});
 assert.equal((await service.passage({book:0,chapter:3,verse:16})).error,'invalid');assert.equal(called,false);
 assert.deepEqual(await service.passage({book:43,chapter:3,verse:16}),{ok:false,error:'authorization'});
 assert.deepEqual(await createEsvService({apiKey:()=>''}).passage({book:43,chapter:3,verse:16}),{ok:false,error:'missing'});
});
