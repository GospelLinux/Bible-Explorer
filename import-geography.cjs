'use strict';
// OpenBible.info Bible Geocoding Data, CC BY 4.0. See README for transformations and uncertainty.
const fs=require('node:fs');const books=require('./kjv-source.json').books;
const osis=new Map(books.map((b,i)=>[b.book,i+1]));
const out={places:{},verses:{},kjv:{}};let skipped=0;
function add(index,key,id){const list=index[key]??=[];if(!list.includes(id))list.push(id)}
function fromSort(value){if(!/^\d{8}$/.test(value||''))return null;return `${+value.slice(0,2)}.${+value.slice(2,5)}.${+value.slice(5,8)}`}
function fromOsis(value){const m=/^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)$/.exec(value||'');return m&&osis.has(m[1])?`${osis.get(m[1])}.${+m[2]}.${+m[3]}`:null}
for(const line of fs.readFileSync('geography-source/ancient.jsonl','utf8').split(/\r?\n/)){
 if(!line)continue;const place=JSON.parse(line),candidates=[];
 for(const id of place.identifications||[])for(const resolution of id.resolutions||[]){
  if(typeof resolution.lonlat!=='string')continue;const [lon,lat]=resolution.lonlat.split(',').map(Number);if(!Number.isFinite(lon)||!Number.isFinite(lat)||Math.abs(lat)>90||Math.abs(lon)>180)continue;
  const confidence=place.modern_associations?.[resolution.modern_basis_id]?.score??id.score?.time_total??0;candidates.push({lat,lon,confidence,precision:resolution.lonlat_type||'unknown'});
 }
 candidates.sort((a,b)=>b.confidence-a.confidence);if(!candidates.length){skipped++;continue}
 const winner=candidates[0];out.places[place.id]={id:place.id,name:place.friendly_id,slug:place.url_slug||'',...winner};
 for(const verse of place.verses||[]){const canonical=fromSort(verse.sort);if(!canonical)continue;add(out.verses,canonical,place.id);if((verse.translations||[]).includes('kjv'))add(out.kjv,fromOsis(verse.alternate_verses?.kjv)||canonical,place.id)}
}
fs.writeFileSync('geography.json',JSON.stringify(out));console.log(`Imported ${Object.keys(out.places).length} named places, ${Object.keys(out.verses).length} linked verses and ${Object.keys(out.kjv).length} KJV-linked verses; ${skipped} places lack usable coordinates.`);
