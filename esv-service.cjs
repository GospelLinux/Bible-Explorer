'use strict';

// Retrieve only the verse the reader explicitly requests. Do not persist ESV text.
function createEsvService({apiKey,fetchImpl=globalThis.fetch}={}){
 const configured=()=>Boolean(typeof apiKey==='function'&&apiKey());
 async function passage(ref){
  const secret=typeof apiKey==='function'?apiKey():'';
  if(!secret)return {ok:false,error:'missing'};
  if(!ref||![ref.book,ref.chapter,ref.verse].every(Number.isInteger)||ref.book<1||ref.book>66||ref.chapter<1||ref.chapter>150||ref.verse<1||ref.verse>176)return {ok:false,error:'invalid'};
  const numeric=String(ref.book).padStart(2,'0')+String(ref.chapter).padStart(3,'0')+String(ref.verse).padStart(3,'0');
  const url=new URL('https://api.esv.org/v3/passage/text/');
  for(const [key,value] of Object.entries({q:numeric,'include-passage-references':'false','include-verse-numbers':'false','include-first-verse-numbers':'false','include-footnotes':'false','include-headings':'false','include-short-copyright':'false','include-copyright':'true'}))url.searchParams.set(key,value);
  try{
   const response=await fetchImpl(url,{headers:{Authorization:`Token ${secret}`,Accept:'application/json'},signal:AbortSignal.timeout(15000)});
   if(!response.ok)return {ok:false,error:response.status===401||response.status===403?'authorization':response.status===429?'limit':'unavailable'};
   const body=await response.json(),value=body?.passages?.[0];
   if(typeof value!=='string'||!value.trim()||value.length>10000)return {ok:false,error:'notFound'};
   return {ok:true,text:value};
  }catch{return {ok:false,error:'unavailable'}}
 }
 return {get configured(){return configured()},passage};
}
module.exports={createEsvService};
