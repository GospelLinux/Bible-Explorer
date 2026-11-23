const fs = require('node:fs');
const books = require('./kjv-source.json').books;
const osis = Object.fromEntries(books.map((b,i)=>[b.book,i+1]));
const ordered = require('./verses.json').filter(v=>v.translation==='KJV').sort((a,b)=>a.book-b.book||a.chapter-b.chapter||a.verse-b.verse).map(v=>`${v.book}.${v.chapter}.${v.verse}`);
const positions = new Map(ordered.map((key,i)=>[key,i]));
const parse = ref=>{const m=/^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)$/.exec(ref);return m&&osis[m[1]]?[osis[m[1]],Number(m[2]),Number(m[3])]:null};
const out={}, incoming={}; let records=0, unmappable=0, reversed=0, memberships=0;
for (const line of fs.readFileSync('cross-reference-source/cross_references.txt','utf8').split(/\r?\n/).slice(1)) {
  if (!line) continue;
  const [from,to,votes]=line.split('\t'),[start,end]=to.split('-'),f=parse(from),t=parse(start),e=end?parse(end):t;
  const fPos=f&&positions.get(f.join('.')),tPos=t&&positions.get(t.join('.')),ePos=e&&positions.get(e.join('.'));
  if (fPos===undefined||fPos===null||tPos===undefined||tPos===null||ePos===undefined||ePos===null||!Number.isFinite(Number(votes))) {unmappable++;continue}
  if (tPos>ePos) {reversed++;continue}
  (out[f.join('.')]??=[]).push([...t,...e,Number(votes)]);
  for(let i=tPos;i<=ePos;i++){(incoming[ordered[i]]??=[]).push([...f,...t,...e,Number(votes)]);memberships++}
  records++;
}
fs.writeFileSync('cross-references.json',JSON.stringify({out,incoming}));
console.log(`Imported ${records} records; ${memberships} incoming verse memberships; skipped ${unmappable} unmappable and ${reversed} reversed records.`);
