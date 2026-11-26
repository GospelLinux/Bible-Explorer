'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{createStudyService}=require('../ai.cjs');
const input={model:'gpt-6-luna',question:'How are these connected?',language:'en',reference:'John 3:16',translation:'KJV',passage:'For God so loved the world.',connections:[{reference:'John 3:17',text:'For God sent not his Son.',direction:'out'}]};
test('licensed online translations are not sent to AI study services',()=>{
 const {prepareStudy}=require('../ai.cjs');for(const translation of ['LSB','NIV','ESV','DHH94I','RVA2015','NVI'])assert.equal(prepareStudy({...input,translation}),null);assert.ok(prepareStudy({...input,translation:'WEBUS'}));
});
test('AI request uses environment credential only at the API and reads all text outputs',async()=>{
 let sent;const svc=createStudyService({apiKey:'fake-test-key',fetchImpl:async(url,opts)=>{sent={url,opts};return {ok:true,json:async()=>({output:[{type:'reasoning'},{type:'message',content:[{type:'output_text',text:'First.'},{type:'output_text',text:'Second.'}]}]})}}});
 const result=await svc.ask(input);assert.deepEqual(result,{ok:true,text:'First.\nSecond.'});assert.equal(sent.url,'https://api.openai.com/v1/responses');assert.equal(sent.opts.headers.Authorization,'Bearer fake-test-key');const body=JSON.parse(sent.opts.body);assert.equal(body.store,false);assert.ok(body.input.includes('John 3:16'));assert.ok(body.input.includes('John 3:17'));assert.equal(JSON.stringify(result).includes('fake-test-key'),false);
});
test('AI rejects missing keys and malformed input without contacting OpenAI',async()=>{
 let calls=0;const fetchImpl=async()=>{calls++;throw Error('should not call')};assert.equal((await createStudyService({apiKey:'',fetchImpl}).ask(input)).ok,false);assert.equal((await createStudyService({apiKey:'fake',fetchImpl}).ask({...input,model:'bad model'})).ok,false);assert.equal(calls,0);
});
test('API errors do not expose response bodies or credentials',async()=>{
 const svc=createStudyService({apiKey:'fake-secret',fetchImpl:async()=>({ok:false,status:401})});const result=await svc.ask(input);assert.equal(result.ok,false);assert.equal(JSON.stringify(result).includes('fake-secret'),false);
});
test('web lookup requires citations, validates its request, and uses the web search tool',async()=>{
 const phrase='love for the world';let sent;
 const fake=createStudyService({apiKey:'private-test-key',fetchImpl:async(url,opts)=>{sent={url,body:JSON.parse(opts.body)};return {ok:true,json:async()=>({output:[{type:'web_search_call',action:{type:'search'}},{type:'message',content:[{type:'output_text',text:'John 3:16 is a possible match.',annotations:[{type:'url_citation',start_index:0,end_index:10,title:'Source',url:'https://example.com/verse'},{type:'url_citation',start_index:0,end_index:10,title:'Bad',url:'javascript:alert(1)'}]}]}]})}}});
 const result=await fake.findReferences({query:phrase,model:'gpt-6-luna',language:'en',translation:'KJV'});assert.equal(result.ok,true);assert.equal(result.parts[0].annotations.length,1);assert.equal(result.parts[0].annotations[0].url,'https://example.com/verse');assert.equal(sent.body.tools[0].type,'web_search');assert.equal(sent.body.tool_choice,'required');assert.equal(sent.body.store,false);assert.ok(!JSON.stringify(result).includes('private-test-key'));
 const invalid=await fake.findReferences({query:phrase,model:'bad model',language:'en',translation:'KJV'});assert.equal(invalid.ok,false);
 const noCitation=createStudyService({apiKey:'fake',fetchImpl:async()=>({ok:true,json:async()=>({output:[{content:[{type:'output_text',text:'John 3:16',annotations:[]}]}]})})});assert.equal((await noCitation.findReferences({query:phrase,model:'gpt-6-luna',language:'en',translation:'KJV'})).ok,false);
});
