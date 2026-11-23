const test=require('node:test'),assert=require('node:assert/strict');
const verses=require('../verses.json');
test('close matching handles typos, accents, missing words, ranking, and exclusions',async()=>{
 const {createCloseIndex,findClose}=await import('../search.mjs');
 const en=createCloseIndex(verses.filter(v=>v.translation==='KJV'));
 const typo=findClose(en,'the lord is my sheperd','en',{limit:10});assert.ok(typo.length);assert.deepEqual([typo[0].verse.book,typo[0].verse.chapter,typo[0].verse.verse],[19,23,1]);
 const partial=findClose(en,'God loved the whole world','en',{limit:10});assert.ok(partial.some(r=>r.verse.book===43&&r.verse.chapter===3&&r.verse.verse===16));
 assert.ok(!findClose(en,'quantum dragons airplanes','en').length);
 assert.ok(!findClose(en,'the lord is my sheperd','en',{exclude:new Set(['19.23.1'])}).some(r=>r.verse.book===19&&r.verse.chapter===23&&r.verse.verse===1));
 const es=createCloseIndex(verses.filter(v=>v.translation==='RV1909'));
 const spanish=findClose(es,'amo dios el mundo','es',{limit:10});assert.ok(spanish.some(r=>r.verse.book===43&&r.verse.chapter===3&&r.verse.verse===16));
});
