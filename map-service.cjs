'use strict';
const crypto=require('node:crypto');
// Google receives only selected coordinates when the user explicitly requests a map.
function createMapService({apiKey=process.env.GOOGLE_MAPS_STATIC_API_KEY,signingSecret=process.env.GOOGLE_MAPS_URL_SIGNING_SECRET,fetchImpl=globalThis.fetch}={}){
 const getKey=()=>typeof apiKey==='function'?apiKey():apiKey;
 const isConfigured=()=>Boolean(typeof getKey()==='string'&&getKey().trim());
 async function getMap(payload){
  const currentKey=getKey();if(!isConfigured())return {ok:false,error:'A Google Maps Static API key is not configured. See the README.'};
  if(!payload||!Array.isArray(payload.points)||payload.points.length<1||payload.points.length>12||!Array.isArray(payload.path)||payload.path.length>12||payload.path.length===1||!['en','es'].includes(payload.language))return {ok:false,error:'Invalid map request.'};
  for(const p of payload.points)if(!p||!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||Math.abs(p.lat)>90||Math.abs(p.lon)>180)return {ok:false,error:'Invalid map coordinates.'};
  if(payload.path.some(i=>!Number.isInteger(i)||i<0||i>=payload.points.length))return {ok:false,error:'Invalid route.'};
  const url=new URL('https://maps.googleapis.com/maps/api/staticmap');url.searchParams.set('size','640x400');url.searchParams.set('scale','2');url.searchParams.set('maptype','terrain');url.searchParams.set('language',payload.language);
  const coord=p=>`${p.lat.toFixed(6)},${p.lon.toFixed(6)}`;
  if(payload.path.length>=2)url.searchParams.append('path',`color:0xd67031dd|weight:5|${payload.path.map(i=>coord(payload.points[i])).join('|')}`);
  payload.points.forEach((p,i)=>url.searchParams.append('markers',`color:0xb75032|label:${String.fromCharCode(65+i)}|${coord(p)}`));url.searchParams.set('key',currentKey.trim());
  const currentSecret=typeof signingSecret==='function'?signingSecret():signingSecret;if(currentSecret){try{const key=Buffer.from(currentSecret.replace(/-/g,'+').replace(/_/g,'/'),'base64');if(!key.length)return {ok:false,error:'Invalid Google Maps signing secret.'};const sig=crypto.createHmac('sha1',key).update(url.pathname+url.search).digest('base64').replace(/\+/g,'-').replace(/\//g,'_');url.searchParams.set('signature',sig)}catch{return {ok:false,error:'Invalid Google Maps signing secret.'}}}
  try{const response=await fetchImpl(url.href,{signal:AbortSignal.timeout(30000),headers:{Accept:'image/png'}});const type=(response.headers.get('content-type')||'').toLowerCase();if(!response.ok||!type.startsWith('image/png'))return {ok:false,error:`Google Maps could not load the map (HTTP ${response.status}). Check the API key, billing, and API restrictions.`};const bytes=Buffer.from(await response.arrayBuffer());if(!bytes.length||bytes.length>5_000_000)return {ok:false,error:'Google Maps returned an invalid map image.'};return {ok:true,image:`data:image/png;base64,${bytes.toString('base64')}`,warning:response.headers.get('x-staticmap-api-warning')?'Google Maps reported a map warning.':''}}
  catch{return {ok:false,error:'Could not reach Google Maps. Check the connection and try again.'}}
 }
 return {get configured(){return isConfigured()},getMap};
}
module.exports={createMapService};
