'use strict';

// Public, key-hiding gateway for the six publisher-licensed YouVersion editions.
// Deploy behind a host that provides HTTPS and store YVP_APP_KEY in its secret
// settings. This process deliberately does not write request bodies or keys to logs.
const http=require('node:http');
const {createLicensedService,validRef}=require('./licensed-service.cjs');

const port=Number(process.env.PORT||8787);
if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT');
const appKey=()=>typeof process.env.YVP_APP_KEY==='string'?process.env.YVP_APP_KEY:'';
const licensed=createLicensedService({apiKey:appKey});
const allowedEditions=new Set(['LSB','NIV','ESV','DHH94I','RVA2015','NVI']);
const maxBody=12000,windowMs=60000,maxEntries=10000;
const perClient=new Map();
let globalWindowStart=Date.now(),globalWeight=0,active=0;
const globalLimit=numberSetting('PUBLIC_SERVICE_GLOBAL_WEIGHT_PER_MINUTE',300,60,10000);
const clientLimit=numberSetting('PUBLIC_SERVICE_CLIENT_WEIGHT_PER_MINUTE',72,12,1000);
const concurrencyLimit=numberSetting('PUBLIC_SERVICE_MAX_ACTIVE_REQUESTS',20,1,200);

function numberSetting(name,fallback,min,max){const value=Number(process.env[name]);return Number.isInteger(value)&&value>=min&&value<=max?value:fallback}
function responseHeaders(){return {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, max-age=0','Pragma':'no-cache','X-Content-Type-Options':'nosniff','Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'600'}}
function send(res,status,value,extra={}){res.writeHead(status,{...responseHeaders(),...extra});res.end(JSON.stringify(value))}
function trustedClientAddress(req){
 const header=String(process.env.PUBLIC_SERVICE_TRUSTED_IP_HEADER||'').toLowerCase();
 if(header==='x-real-ip'||header==='cf-connecting-ip'){
  const value=req.headers[header];
  if(typeof value==='string'&&value.length>0&&value.length<=64&&!/[\s,]/.test(value))return value;
 }
 return null;
}
function allowRate(client,cost,now=Date.now()){
 if(now-globalWindowStart>=windowMs){globalWindowStart=now;globalWeight=0}
 for(const [key,bucket] of perClient){if(now-bucket.start>=windowMs)perClient.delete(key)}
 let bucket=client?perClient.get(client):null;if(client&&!bucket)bucket={start:now,weight:0};
 if(globalWeight+cost>globalLimit||client&&bucket.weight+cost>clientLimit)return false;
 globalWeight+=cost;if(client){bucket.weight+=cost;perClient.delete(client);perClient.set(client,bucket)}
 while(perClient.size>maxEntries)perClient.delete(perClient.keys().next().value);
 return true;
}
async function readJson(req){
 const length=Number(req.headers['content-length']);if(Number.isFinite(length)&&length>maxBody){req.resume();return {error:'tooLarge'}}
 const chunks=[];let size=0,tooLarge=false;
 for await(const chunk of req){size+=chunk.length;if(size>maxBody){tooLarge=true;chunks.length=0}else if(!tooLarge)chunks.push(chunk)}
 if(tooLarge)return {error:'tooLarge'};
 try{return {value:JSON.parse(Buffer.concat(chunks).toString('utf8'))}}catch{return {error:'invalid'}}
}
function cleanPayload(pathname,input){
 if(!input||typeof input!=='object'||Array.isArray(input)||!allowedEditions.has(input.edition))return null;
 if(pathname.endsWith('/search')){
  if(typeof input.query!=='string'||!input.query.trim()||input.query.trim().length>100)return null;
  if(input.pageToken!=null&&(typeof input.pageToken!=='string'||!/^[A-Za-z0-9_+=\/-]{1,2000}$/.test(input.pageToken)))return null;
  return {edition:input.edition,query:input.query,pageToken:input.pageToken};
 }
 if(!Array.isArray(input.refs)||input.refs.length<1||input.refs.length>24||!input.refs.every(validRef))return null;
 return {edition:input.edition,refs:input.refs};
}
function errorStatus(error){return error==='invalid'?400:error==='missing'?503:error==='authorization'?502:error==='license'?403:error==='limit'?429:error==='notFound'?404:error==='attribution'?502:502}

const server=http.createServer(async(req,res)=>{
 const pathname=new URL(req.url||'/','http://localhost').pathname;
 if(req.method==='OPTIONS'&&['/api/licensed/status','/api/licensed/search','/api/licensed/batch'].includes(pathname)){res.writeHead(204,responseHeaders());res.end();return}
 if(req.method==='GET'&&pathname==='/health'){send(res,200,{ok:true});return}
 if(req.method==='GET'&&pathname==='/api/licensed/status'){send(res,200,{configured:Boolean(appKey()),shared:true});return}
 if(req.method!=='POST'||!['/api/licensed/search','/api/licensed/batch'].includes(pathname)){send(res,404,{ok:false,error:'notFound'});return}
 if(!String(req.headers['content-type']||'').toLowerCase().startsWith('application/json')){send(res,415,{ok:false,error:'invalid'});return}
 if(!appKey()){send(res,503,{ok:false,error:'missing'});return}
 if(active>=concurrencyLimit){send(res,429,{ok:false,error:'limit'},{'Retry-After':'10'});return}
 let parsed;try{parsed=await readJson(req)}catch{send(res,400,{ok:false,error:'invalid'});return}if(parsed.error){send(res,parsed.error==='tooLarge'?413:400,{ok:false,error:'invalid'});return}
 const payload=cleanPayload(pathname,parsed.value);if(!payload){send(res,400,{ok:false,error:'invalid'});return}
 const cost=pathname.endsWith('/search')?27:payload.refs.length+1,client=trustedClientAddress(req);
 if(!allowRate(client,cost)){send(res,429,{ok:false,error:'limit'},{'Retry-After':'60'});return}
 active++;
 try{
  const result=pathname.endsWith('/search')?await licensed.search(payload):await licensed.batch(payload);
  send(res,result.ok?200:errorStatus(result.error),result);
 }catch{send(res,502,{ok:false,error:'unavailable'})}
 finally{active--}
});
server.requestTimeout=20000;
server.headersTimeout=10000;
server.keepAliveTimeout=5000;
server.listen(port,'0.0.0.0');
