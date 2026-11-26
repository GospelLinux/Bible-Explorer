'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const xrefs=require('../cross-references.json'),verses=require('../verses.json');
test('an incoming range covers only the verses in the original cited range',()=>{
 const expected='1.1.1.20.8.22.20.8.30.78';
 assert.ok(xrefs.out['1.1.1'].some(r=>r.join('.')==='20.8.22.20.8.30.78'));
 for(const v of [22,26,30])assert.ok(xrefs.incoming[`20.8.${v}`].some(r=>r.join('.')===expected),`missing Proverbs 8:${v}`);
 for(const v of [21,31])assert.ok(!(xrefs.incoming[`20.8.${v}`]||[]).some(r=>r.join('.')===expected),`unexpected Proverbs 8:${v}`);
});
test('incoming records map to their original source and range endpoints',()=>{
 const canonical=verses.filter(v=>v.translation==='KJV').sort((a,b)=>a.book-b.book||a.chapter-b.chapter||a.verse-b.verse),positions=new Map(canonical.map((v,i)=>[`${v.book}.${v.chapter}.${v.verse}`,i]));let checked=0;
 for(const [destination,records] of Object.entries(xrefs.incoming)){const p=positions.get(destination);assert.notEqual(p,undefined);for(const r of records){const a=positions.get(r.slice(3,6).join('.')),b=positions.get(r.slice(6,9).join('.'));assert.ok(a<=p&&p<=b,`wrong membership at ${destination}`);checked++}}
 assert.equal(checked,614179);
});
test('all translations include John 3:16',()=>{
 for(const translation of ['KJV','RV1909','WEB','WEBUS','ASV'])assert.ok(verses.find(v=>v.translation===translation&&v.book===43&&v.chapter===3&&v.verse===16)?.text,translation)
});
test('WEBUS retains the classic American wording separately from WEB Protestant',()=>{
 const psalm=translation=>verses.find(v=>v.translation===translation&&v.book===19&&v.chapter===23&&v.verse===1).text;
 assert.match(psalm('WEBUS'),/Yahweh/);
 assert.match(psalm('WEB'),/The LORD/);
});
