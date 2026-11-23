'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
test('standard Hebrew gematria handles vowels, cantillation, and final forms',async()=>{
 const {calculateGematria}=await import('../gematria.mjs');
 assert.equal(calculateGematria('יְהוָה','he').total,26);
 assert.equal(calculateGematria('בְּרֵאשִׁ֖ית','he').total,913);
 assert.equal(calculateGematria('ךםןףץ','he').total,280);
 assert.equal(calculateGematria('123!?','he').letters.length,0);
});
test('Greek isopsephy handles accents, final sigma, and archaic numerals',async()=>{
 const {calculateGematria}=await import('../gematria.mjs');
 assert.equal(calculateGematria('Ἰησοῦς','el').total,888);
 assert.equal(calculateGematria('λόγος','el').total,373);
 assert.equal(calculateGematria('ϛϟϡ','el').total,996);
 assert.throws(()=>calculateGematria('x','en'));
});
test('STEP word data contains aligned Genesis and John glosses with textual edition flags',()=>{
 const data=require('../original-language.json'),gen=data.he['1.1.1'],john=data.greek['43.3.16'];
 assert.equal(gen[0][0].replace(/\p{M}/gu,''),'בראשית');
 assert.match(gen[0][2],/beginning/i);
 assert.ok(john.some(x=>x[0].includes('θε')&&x[2]==='God'&&(x[5]&3)===3));
 assert.ok(john.some(x=>x[2]==='of him'&&(x[5]&2)&&!(x[5]&1)));
});
test('Greek textual variants and KJV verse overrides remain separate',async()=>{
 const {buildOriginalIndex,sourceMap}=await import('../original.mjs');
 const common=['λογος','logos','word','palabra','G1',3,''];const modern=['νεος','neos','new','','G2',1,''];const traditional=['παλαιος','palaios','old','','G3',2,'40.1.2'];
 const index=buildOriginalIndex({he:{'1.1.1':[['בראשית','b','beginning','H1','L']]},greek:{'40.1.1':[common,modern,traditional]}});
 assert.deepEqual(sourceMap(index,'el','modern','KJV').get('40.1.1'),[common,modern]);
 assert.deepEqual(sourceMap(index,'el','traditional','WEB').get('40.1.1'),[common,traditional]);
 assert.deepEqual(sourceMap(index,'el','traditional','KJV').get('40.1.2'),[traditional]);
 assert.deepEqual(sourceMap(index,'el','traditional','KJV').get('40.1.1'),[common]);
});
