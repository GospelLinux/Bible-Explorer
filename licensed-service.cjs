'use strict';

// Bible IDs are fixed, not supplied as URLs, so keys can only reach YouVersion.
const versions=Object.freeze({LSB:3345,NIV:111,ESV:59,DHH94I:52,RVA2015:1782,NVI:128});
const books='GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV'.split(' ');
const validRef=ref=>Array.isArray(ref)&&ref.length===3&&ref.every(Number.isInteger)&&ref[0]>=1&&ref[0]<=66&&ref[1]>=1&&ref[1]<=150&&ref[2]>=1&&ref[2]<=176;
const toUsfm=ref=>`${books[ref[0]-1]}.${ref[1]}.${ref[2]}`;
function parseUsfm(value){
 if(typeof value!=='string')return null;
 const m=/^([1-3]?[A-Z]{2,3})\.(\d{1,3})\.(\d{1,3})(?:-(\d{1,3}))?$/.exec(value);
 if(!m)return null;const book=books.indexOf(m[1])+1,chapter=Number(m[2]),start=Number(m[3]),end=Number(m[4]||m[3]);
 if(!validRef([book,chapter,start])||!validRef([book,chapter,end])||end<start||end-start>19)return null;
 return Array.from({length:end-start+1},(_,i)=>[book,chapter,start+i]);
}
function exactMatcher(query){
 const escaped=query.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),word=/[\p{L}\p{N}\p{M}_]/u,chars=Array.from(query);
 return new RegExp(`${word.test(chars[0])?'(?<![\\p{L}\\p{N}\\p{M}_])':''}${escaped}${word.test(chars.at(-1))?'(?![\\p{L}\\p{N}\\p{M}_])':''}`,'iu');
}
async function mapLimit(items,limit,fn){const out=new Array(items.length);let next=0;await Promise.all(Array.from({length:Math.min(limit,items.length)},async()=>{while(next<items.length){const index=next++;out[index]=await fn(items[index])}}));return out}

function createLicensedService({apiKey,fetchImpl=globalThis.fetch}={}){
 const metadata=new Map();
 const configured=()=>Boolean(typeof apiKey==='function'&&apiKey());
 function reset(){metadata.clear()}
 async function request(path,params={}){
  const secret=typeof apiKey==='function'?apiKey():'';if(!secret)return {ok:false,error:'missing'};
  const url=new URL(path,'https://api.youversion.com');for(const [k,v] of Object.entries(params))if(v!==undefined&&v!==null)url.searchParams.set(k,String(v));
  try{
   const response=await fetchImpl(url,{headers:{'X-YVP-App-Key':secret,Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(15000)});
   if(!response.ok)return {ok:false,error:response.status===401?'authorization':response.status===403?'license':response.status===404?'notFound':response.status===429?'limit':'unavailable'};
   if(response.status===204)return {ok:true,data:null};
   return {ok:true,data:await response.json()};
  }catch{return {ok:false,error:'unavailable'}}
 }
 async function getMetadata(edition){
  if(!Object.hasOwn(versions,edition))return {ok:false,error:'invalid'};
  if(metadata.has(edition))return metadata.get(edition);
  const result=await request(`/v1/bibles/${versions[edition]}`);if(!result.ok)return result.error==='notFound'?{ok:false,error:'license'}:result;
  const data=result.data,notice=typeof data?.copyright==='string'&&data.copyright.trim()?data.copyright:typeof data?.promotional_content==='string'?data.promotional_content:'';
  if(data?.id!==versions[edition]||!notice.trim()||notice.length>12000)return {ok:false,error:'attribution'};
  let publisher='';try{const url=new URL(data.publisher_url);if(url.protocol==='https:')publisher=url.href}catch{}
  const safe={ok:true,attribution:{text:notice,publisher}};metadata.set(edition,safe);return safe;
 }
 async function batch(payload){
  const edition=payload?.edition,refs=payload?.refs;
  if(!Object.hasOwn(versions,edition)||!Array.isArray(refs)||refs.length<1||refs.length>24||!refs.every(validRef))return {ok:false,error:'invalid'};
  const meta=await getMetadata(edition);if(!meta.ok)return meta;
  const unique=[...new Map(refs.map(ref=>[toUsfm(ref),ref])).values()];
  const verses=await mapLimit(unique,4,async ref=>{
   const usfm=toUsfm(ref),result=await request(`/v1/bibles/${versions[edition]}/passages/${usfm}`,{format:'text'});
   if(!result.ok)return {ref,error:result.error};
   const data=result.data;if(data?.id!==usfm||typeof data.content!=='string'||!data.content.trim()||data.content.length>12000)return {ref,error:'notFound'};
   return {ref,text:data.content};
  });
  return {ok:true,verses,attribution:meta.attribution};
 }
 async function search(payload){
  const edition=payload?.edition,query=typeof payload?.query==='string'?payload.query.trim():'',token=payload?.pageToken;
  if(!Object.hasOwn(versions,edition)||!query||query.length>100||(token!=null&&(typeof token!=='string'||!/^[A-Za-z0-9_+=\/-]{1,2000}$/.test(token))))return {ok:false,error:'invalid'};
  const meta=await getMetadata(edition);if(!meta.ok)return meta;
  const found=await request('/v1/search-verses',{query,bible_id:versions[edition],user_intent:'text',page_size:12,page_token:token});if(!found.ok)return found.error==='notFound'?{ok:false,error:'license'}:found;
  if(!Array.isArray(found.data?.verses))return {ok:false,error:'unavailable'};
  const refs=[],seen=new Set();let partial=false;
  for(const candidate of found.data.verses){const parsed=parseUsfm(candidate?.reference);if(!parsed){partial=true;continue}for(const ref of parsed){const id=toUsfm(ref);if(seen.has(id))continue;if(refs.length>=24){partial=true;break}seen.add(id);refs.push(ref)}}
  const fetched=refs.length?await batch({edition,refs}):{ok:true,verses:[],attribution:meta.attribution};if(!fetched.ok)return fetched;
  if(fetched.verses.length&&fetched.verses.every(item=>item.error&&item.error!=='notFound'))return {ok:false,error:fetched.verses[0].error};
  const failed=fetched.verses.some(item=>item.error);
  const pattern=exactMatcher(query),verses=fetched.verses.filter(item=>typeof item.text==='string'&&pattern.test(item.text));
  const next=typeof found.data.next_page_token==='string'&&/^[A-Za-z0-9_+=\/-]{1,2000}$/.test(found.data.next_page_token)?found.data.next_page_token:null;
  return {ok:true,verses,attribution:meta.attribution,nextPageToken:next,partial:partial||failed,corrected:Boolean(found.data.search_instead_for)};
 }
 return {get configured(){return configured()},reset,batch,search};
}
module.exports={createLicensedService,parseUsfm,validRef,exactMatcher};
