const fs = require('node:fs');
const en = require('./kjv-source.json'), es = require('./spanish-source.json');
const out = [];
for (const [lang, bible, translation] of [['en', en, 'KJV'], ['es', es, 'RV1909']]) {
  if (bible.books.length !== 66) throw Error(`${translation} must have 66 books`);
  for (const [i, book] of bible.books.entries()) for (const ch of book.chapters) for (const v of ch.verses)
    out.push({book:i+1,chapter:ch.chapter,verse:v.number ?? v.verse,text:v.text,lang,translation});
}
const codes='GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SOL ISA JER LAM EZE DAN HOS JOE AMO OBA JON MIC NAH HAB ZEP HAG ZEC MAL MAT MAR LUK JOH ACT ROM 1CO 2CO GAL EPH PHI COL 1TH 2TH 1TI 2TI TIT PHM HEB JAM 1PE 2PE 1JO 2JO 3JO JUD REV'.split(' ');
// The classic American edition includes additional books. This explorer currently
// indexes the 66-book canon, so skip only the known extra book codes.
const extraClassicBooks=new Set('TOB JDT ESG WIS SIR BAR 1MA 2MA 1ES PRM PSX 3MA 4ES 4MA DNG'.split(' '));
for (const [translation,path] of [['WEB','translation-source/web/engwebp_vpl.txt'],['WEBUS','translation-source/webus/eng-web_vpl.txt'],['ASV','translation-source/asv/eng-asv_vpl.txt']]) {
  const seen = new Set();
  for (const line of fs.readFileSync(path,'utf8').split(/\r?\n/)) {
    if (!line) continue;
    const m=/^([1-4]?[A-Z]{2,4}) (\d+):(\d+) (.*)$/.exec(line);
    if (m && translation==='WEBUS' && extraClassicBooks.has(m[1])) continue;
    const book=m?codes.indexOf(m[1])+1:0;
    if (!m || !book) throw Error(`Unrecognized ${translation} verse: ${line.slice(0,80)}`);
    const chapter=Number(m[2]), verse=Number(m[3]), id=`${book}.${chapter}.${verse}`;
    if (seen.has(id)) throw Error(`Duplicate ${translation} ${id}`);
    seen.add(id);out.push({book,chapter,verse,text:m[4],lang:'en',translation});
  }
  if (seen.size < 31000) throw Error(`Incomplete ${translation}: ${seen.size}`);
}
fs.writeFileSync('verses.json',JSON.stringify(out));
for (const translation of ['KJV','RV1909','WEB','WEBUS','ASV']) console.log(translation,out.filter(v=>v.translation===translation).length);
