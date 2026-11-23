// Local approximate phrase matching. Exact search remains a separate operation.
const stop={
 en:new Set('a an and are as at be but by for from he her his i in is it its my of on or our she so that the their them they this to was we were will with you your'.split(' ')),
 es:new Set('a al como con de del el ella en es esta este la las lo los mi o para por que se su sus un una unas unos y'.split(' '))
};
export const normalizeWord=s=>s.normalize('NFD').replace(/\p{M}+/gu,'').toLocaleLowerCase();
export function words(value){return (value.match(/[\p{L}\p{N}]+/gu)||[]).map(normalizeWord)}
export function keyWords(query,language='en'){
 const all=[...new Set(words(query))],filtered=all.filter(w=>!stop[language]?.has(w));
 return (filtered.length?filtered:all).slice(0,24);
}
// Bounded Damerau-Levenshtein distance with adjacent transposition, for small word typos.
function distance(a,b,limit){if(Math.abs(a.length-b.length)>limit)return limit+1;const rows=Array.from({length:a.length+1},()=>Array(b.length+1));for(let i=0;i<=a.length;i++)rows[i][0]=i;for(let j=0;j<=b.length;j++)rows[0][j]=j;for(let i=1;i<=a.length;i++){let low=Infinity;for(let j=1;j<=b.length;j++){let d=Math.min(rows[i-1][j]+1,rows[i][j-1]+1,rows[i-1][j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d=Math.min(d,rows[i-2][j-2]+1);rows[i][j]=d;low=Math.min(low,d)}if(low>limit)return limit+1}return rows[a.length][b.length]}
export function createCloseIndex(verses){
 const postings=new Map(), tokens=[];
 verses.forEach((verse,index)=>{const ts=words(verse.text);tokens.push(ts);for(const w of new Set(ts)){if(!postings.has(w))postings.set(w,[]);postings.get(w).push(index)}});
 const byLength=new Map();for(const word of postings.keys()){const n=word.length;if(!byLength.has(n))byLength.set(n,[]);byLength.get(n).push(word)}
 return {verses,postings,tokens,byLength};
}
export function findClose(index,query,language='en',options={}){
 const queryWords=keyWords(query,language),n=queryWords.length,excluded=options.exclude||new Set();if(!n)return[];
 const candidates=new Map(),alternatives=[],maxResults=options.limit||20,total=index.verses.length;
 queryWords.forEach((term,qi)=>{
   const variants=[];if(index.postings.has(term))variants.push([term,1]);
   const allowed=term.length>=5?(term.length>=10?2:1):0;
   if(allowed){for(let size=Math.max(1,term.length-allowed);size<=term.length+allowed;size++)for(const candidate of index.byLength.get(size)||[]){if(candidate===term)continue;const d=distance(term,candidate,allowed);if(d<=allowed)variants.push([candidate,d===1?.72:.52])}}
   alternatives.push(new Set(variants.map(v=>v[0])));
   // A token contributes at most once per query word, even if multiple spellings occur.
   for(const [word,quality] of variants){const ids=index.postings.get(word),rarity=1+Math.log((total+1)/(ids.length+1));for(const id of ids){let parts=candidates.get(id);if(!parts){parts=new Array(n).fill(0);candidates.set(id,parts)}parts[qi]=Math.max(parts[qi],quality*rarity)}}
 });
 const required=n<=2?n:Math.max(2,Math.ceil(n*.65)),ranked=[];
 for(const [id,parts] of candidates){const matched=parts.filter(x=>x>0).length;if(matched<required)continue;const verse=index.verses[id];if(excluded.has(`${verse.book}.${verse.chapter}.${verse.verse}`))continue;
  const sequence=index.tokens[id];let proximity=0;for(let i=1;i<n;i++){let best=0,previous=-1;for(let j=0;j<sequence.length;j++){if(previous>=0&&alternatives[i].has(sequence[j]))best=Math.max(best,6/(j-previous));if(alternatives[i-1].has(sequence[j]))previous=j}proximity+=best}
  const score=parts.reduce((a,b)=>a+b,0)+proximity;ranked.push({verse,score,matched,total:n});
 }
 return ranked.sort((a,b)=>b.matched-a.matched||b.score-a.score||a.verse.book-b.verse.book||a.verse.chapter-b.verse.chapter||a.verse.verse-b.verse.verse).slice(0,maxResults);
}
