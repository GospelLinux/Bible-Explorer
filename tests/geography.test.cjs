'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createMapService}=require('../map-service.cjs');
test('passage maps preserve documented journey order and do not invent routes',async()=>{
 const {buildMapContext,journeys}=await import('../geography.mjs'),data=require('../geography.json');
 for(const j of journeys)for(const id of j.stops)assert.ok(data.places[id],`${j.id} missing ${id}`);
 const route=buildMapContext(data,[42,2,4],'KJV');assert.equal(route.journey.id,'nativity');assert.equal(route.points[route.path[0]].name,'Nazareth');assert.equal(route.points[route.path[1]].name,'Bethlehem 1');
 const unrelated=buildMapContext(data,[43,3,16],'KJV');assert.equal(unrelated.journey,null);assert.deepEqual(unrelated.path,[]);
 const move=buildMapContext(data,[44,16,11],'KJV');assert.equal(move.path.length,4);assert.equal(move.points[move.path[0]].name,'Troas');assert.equal(move.points[move.path[3]].name,'Philippi');
});
test('Google static map uses selected markers and only the specified schematic path',async()=>{
 let requested;const svc=createMapService({apiKey:'fake-map-key',fetchImpl:async url=>{requested=new URL(url);return {ok:true,status:200,headers:new Headers({'content-type':'image/png'}),arrayBuffer:async()=>new Uint8Array([137,80,78,71]).buffer}}});
 const result=await svc.getMap({language:'en',points:[{lat:32.70214,lon:35.29769},{lat:31.704306,lon:35.207639}],path:[0,1]});assert.equal(result.ok,true);assert.match(result.image,/^data:image\/png;base64,/);assert.equal(requested.hostname,'maps.googleapis.com');assert.equal(requested.searchParams.getAll('markers').length,2);assert.match(requested.searchParams.get('path'),/32\.702140,35\.297690.*31\.704306,35\.207639/);assert.ok(!JSON.stringify(result).includes('fake-map-key'));
});
test('missing key and invalid coordinates cannot trigger a map request',async()=>{
 let calls=0;const fetchImpl=async()=>{calls++;throw Error('not expected')};const blank=createMapService({apiKey:'',fetchImpl});assert.equal((await blank.getMap({})).ok,false);const svc=createMapService({apiKey:'fake',fetchImpl});assert.equal((await svc.getMap({language:'es',points:[{lat:999,lon:5}],path:[]})).ok,false);assert.equal(calls,0);
});
test('Google maps signing secret can change without restarting the service',async()=>{
 const crypto=require('node:crypto');let url,secret='';const svc=createMapService({apiKey:'fake-key',signingSecret:()=>secret,fetchImpl:async value=>{url=new URL(value);return {ok:true,status:200,headers:new Headers({'content-type':'image/png'}),arrayBuffer:async()=>new Uint8Array([137,80,78,71]).buffer}}});const payload={language:'en',points:[{lat:1,lon:2}],path:[]};await svc.getMap(payload);assert.equal(url.searchParams.has('signature'),false);secret=Buffer.from('sample-test-secret').toString('base64url');await svc.getMap(payload);const signature=url.searchParams.get('signature');url.searchParams.delete('signature');const expected=crypto.createHmac('sha1',Buffer.from(secret,'base64url')).update(url.pathname+url.search).digest('base64').replace(/\+/g,'-').replace(/\//g,'_');assert.equal(signature,expected);
});
test('nearby place labels are separated without moving their route coordinates',async()=>{
 const {labelPositions}=await import('../geography.mjs');const input=[{letter:'A',x:200,y:180},{letter:'B',x:201,y:180},{letter:'C',x:200,y:180}];const result=labelPositions(input);
 assert.deepEqual(result.map(p=>[p.x,p.y]),input.map(p=>[p.x,p.y]));for(let i=0;i<result.length;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(result[i].labelX-result[j].labelX,result[i].labelY-result[j].labelY)>=42);
});
