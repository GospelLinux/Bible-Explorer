// STEP's base references follow its English versification; square-bracket overrides identify KJV verse divisions.
export function buildOriginalIndex(source){
 const modern=new Map(),traditional=new Map(),traditionalKjv=new Map();
 const add=(map,id,word)=>{if(!map.has(id))map.set(id,[]);map.get(id).push(word)};
 for(const [id,words] of Object.entries(source.greek))for(const word of words){
  if(word[5]&1)add(modern,id,word);
  if(word[5]&2){add(traditional,id,word);add(traditionalKjv,word[6]||id,word)}
 }
 return {he:new Map(Object.entries(source.he)),modern,traditional,traditionalKjv};
}
export function sourceMap(index,language,edition,translation){
 if(language==='he')return index.he;
 if(language!=='el')throw new Error('Unsupported language');
 return edition==='modern'?index.modern:['KJV','RV1909'].includes(translation)?index.traditionalKjv:index.traditional;
}
