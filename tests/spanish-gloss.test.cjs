'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
test('Spanish suggestions retain the Hebrew word positions and identify their source',()=>{
 const original=require('../original-language.json').he,spanish=require('../hebrew-spanish.json');let missing=0,available=0;
 assert.deepEqual(Object.keys(spanish),Object.keys(original));
 for(const [verse,words] of Object.entries(original)){
  assert.equal(spanish[verse].length,words.length,verse);
  for(const gloss of spanish[verse]){if(gloss===null){missing++;continue}available++;assert.equal(typeof gloss[0],'string');assert.ok(gloss[0].trim());assert.ok(['manual','context','frequent'].includes(gloss[1]));}
 }
 assert.ok(available>280000);assert.ok(missing>0);
 assert.match(spanish['1.1.1'][0][0],/principio/);assert.equal(spanish['1.1.1'][1][0],'creó');assert.equal(spanish['1.1.1'][2][0],'Dios');
});
