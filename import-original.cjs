'use strict';
// STEP Bible TAHOT/TAGNT, CC BY 4.0. See README.md for source and modifications.
const fs=require('node:fs');
const codes='Gen Exo Lev Num Deu Jos Jdg Rut 1Sa 2Sa 1Ki 2Ki 1Ch 2Ch Ezr Neh Est Job Psa Pro Ecc Sng Isa Jer Lam Ezk Dan Hos Jol Amo Oba Jon Mic Nam Hab Zep Hag Zec Mal Mat Mrk Luk Jhn Act Rom 1Co 2Co Gal Eph Php Col 1Th 2Th 1Ti 2Ti Tit Phm Heb Jas 1Pe 2Pe 1Jn 2Jn 3Jn Jud Rev'.split(' ');
const bookNumbers=new Map(codes.map((code,i)=>[code,i+1]));
const pattern=/^([1-3]?[A-Za-z]{2,3})\.(\d+)\.(\d+)(.*?)#(\d+)=([^\t]+)/;
const out={he:{},greek:{}};let hebrew=0,greek=0,excludedHebrew=0,unknown=0;
for(const file of fs.readdirSync('original-source').filter(f=>/^tahot-.*\.txt$/.test(f))){
 for(const line of fs.readFileSync(`original-source/${file}`,'utf8').split(/\r?\n/)){
  const m=pattern.exec(line);if(!m)continue;const book=bookNumbers.get(m[1]),chapter=+m[2],verse=+m[3],kind=m[6].split('(')[0];
  if(!book||book>39||verse===0){unknown++;continue}
  // Base Leningrad/Qere or explicitly restored words; omit reconstructed LXX and alternate-only readings.
  if(!/^[LQR]/i.test(kind)){excludedHebrew++;continue}
  const cols=line.split('\t'),surface=(cols[1]||'').replace(/\\[פס](?=\s|$)/gu,'').replace(/[\\/]/g,'').trim();
  if(!/[\p{Script=Hebrew}]/u.test(surface)){unknown++;continue}
  const key=`${book}.${chapter}.${verse}`;(out.he[key]??=[]).push([surface,(cols[2]||'').trim(),(cols[3]||'').trim(),(cols[4]||'').trim(),kind]);hebrew++;
 }
}
for(const file of fs.readdirSync('original-source').filter(f=>/^tagnt-.*\.txt$/.test(f))){
 for(const line of fs.readFileSync(`original-source/${file}`,'utf8').split(/\r?\n/)){
  const m=pattern.exec(line);if(!m)continue;const book=bookNumbers.get(m[1]),chapter=+m[2],verse=+m[3],primary=m[6].split('(')[0];
  const na=/n/i.test(primary),tr=/k/i.test(primary);if(!book||book<40||!verse){unknown++;continue}if(!na&&!tr)continue;
  const cols=line.split('\t'),word=/^(.*?)\s+\(([^()]*)\)\s*$/.exec(cols[1]||'');if(!word){unknown++;continue}
  const alt=/\[(\d+)\.(\d+)\]/.exec(m[4]),key=`${book}.${chapter}.${verse}`,alternate=alt?`${book}.${+alt[1]}.${+alt[2]}`:'';
  // surface, transliteration, English gloss, Spanish gloss, Strong/morph, editions (1=NA, 2=TR), KJV versification override
  (out.greek[key]??=[]).push([word[1].trim(),word[2].trim(),(cols[2]||'').trim(),(cols[8]||'').trim(),(cols[3]||'').trim(),(na?1:0)|(tr?2:0),alternate]);greek++;
 }
}
fs.writeFileSync('original-language.json',JSON.stringify(out));
console.log(`Hebrew/Aramaic: ${hebrew} words in ${Object.keys(out.he).length} reference keys; Greek: ${greek} words in ${Object.keys(out.greek).length} reference keys; excluded ${excludedHebrew} alternate or reconstructed Hebrew words; skipped ${unknown} headings or unrecognized rows.`);
