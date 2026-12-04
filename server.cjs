'use strict';
// Optional browser server: static assets plus a same-origin, loopback-only AI bridge.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {createStudyService}=require('./ai.cjs');
const {createMapService}=require('./map-service.cjs');
const {createVault,saveKey}=require('./credentials.cjs');
const {createChatGptSignIn}=require('./chatgpt-signin.cjs');
const {createEsvService}=require('./esv-service.cjs');
const {createLicensedService}=require('./licensed-service.cjs');
// Browser-server credentials are session-only; no secret is written to disk.
const vault=createVault(),study=createStudyService({apiKey:()=>vault.get('openai')||process.env.OPENAI_API_KEY}),maps=createMapService({apiKey:()=>vault.get('maps')||process.env.GOOGLE_MAPS_STATIC_API_KEY,signingSecret:()=>vault.get('mapsSigningSecret')||process.env.GOOGLE_MAPS_URL_SIGNING_SECRET}),chatgpt=createChatGptSignIn({vault});
const esv=createEsvService({apiKey:()=>vault.get('esv')});
const licensed=createLicensedService({apiKey:()=>vault.get('youversion')});
const port=Number(process.env.BIBLE_EXPLORER_PORT||8000);if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid BIBLE_EXPLORER_PORT');
const host=`127.0.0.1:${port}`,origin=`http://${host}`;
const assets=new Map([['/','index.html'],['/index.html','index.html'],['/app.js','app.js'],['/shared-service-config.js','shared-service-config.js'],['/search.mjs','search.mjs'],['/editions.mjs','editions.mjs'],['/gematria.mjs','gematria.mjs'],['/original.mjs','original.mjs'],['/original-language.json','original-language.json'],['/hebrew-spanish.json','hebrew-spanish.json'],['/geography.mjs','geography.mjs'],['/geography.json','geography.json'],['/assets/theme/bible-connections-hero.png','assets/theme/bible-connections-hero.png'],['/assets/theme/app-icon.svg','assets/theme/app-icon.svg'],['/style.css','style.css'],['/verses.json','verses.json'],['/cross-references.json','cross-references.json']]);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8'};
function json(res,status,obj){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(obj))}
const server=http.createServer((req,res)=>{
 if(req.headers.host!==host){json(res,403,{ok:false,error:'Forbidden'});return}
 const url=new URL(req.url,origin);
 if(req.method==='GET'&&url.pathname==='/api/ai/status'){json(res,200,{configured:study.configured,saved:Boolean(vault.get('openai')),persistent:false});return}
 if(req.method==='GET'&&url.pathname==='/api/esv/status'){json(res,200,{configured:esv.configured,saved:Boolean(vault.get('esv')),persistent:false});return}
 if(req.method==='GET'&&url.pathname==='/api/licensed/status'){json(res,200,{configured:licensed.configured,saved:Boolean(vault.get('youversion')),persistent:false});return}
 if(req.method==='GET'&&url.pathname==='/api/maps/status'){json(res,200,{configured:maps.configured,saved:Boolean(vault.get('maps')),signingSaved:Boolean(vault.get('mapsSigningSecret')),signingConfigured:Boolean(vault.get('mapsSigningSecret')||process.env.GOOGLE_MAPS_URL_SIGNING_SECRET),persistent:false});return}
 if(req.method==='GET'&&url.pathname==='/api/chatgpt/status'){json(res,200,chatgpt.status());return}
 if(req.method==='POST'&&['/api/ai/ask','/api/ai/find','/api/ai/key','/api/esv/key','/api/esv/passage','/api/licensed/key','/api/licensed/search','/api/licensed/batch','/api/maps/render','/api/maps/key','/api/chatgpt/start','/api/chatgpt/models','/api/chatgpt/ask','/api/chatgpt/cancel','/api/chatgpt/disconnect'].includes(url.pathname)){
  if(req.headers.origin!==origin||!String(req.headers['content-type']||'').toLowerCase().startsWith('application/json')){json(res,403,{ok:false,error:'Forbidden'});return}
  let raw='',tooLarge=false;req.setEncoding('utf8');req.on('data',chunk=>{if(!tooLarge){raw+=chunk;if(raw.length>32000){tooLarge=true;raw=''}}});req.on('end',async()=>{if(tooLarge){json(res,413,{ok:false,error:'Request too large'});return}try{
   const payload=JSON.parse(raw),route=url.pathname;let result;
   if(route==='/api/maps/render')result=await maps.getMap(payload);
   else if(route==='/api/esv/passage')result=await esv.passage(payload);
   else if(route==='/api/licensed/search')result=await licensed.search(payload);
   else if(route==='/api/licensed/batch')result=await licensed.batch(payload);
   else if(route==='/api/licensed/key'){if(payload?.action==='save')result=saveKey(vault,'youversion',payload.key);else if(payload?.action==='remove'){vault.remove('youversion');result={ok:true,persistent:false}}else result={ok:false,error:'invalid'};if(result.ok)licensed.reset()}
   else if(route==='/api/esv/key'){if(payload?.action==='save')result=saveKey(vault,'esv',payload.key);else if(payload?.action==='remove'){vault.remove('esv');result={ok:true,persistent:false}}else result={ok:false,error:'invalid'}}
   else if(route==='/api/ai/ask')result=await study.ask(payload);
   else if(route==='/api/ai/find')result=await study.findReferences(payload);
   else if(route==='/api/maps/key'||route==='/api/ai/key'){const name=route==='/api/maps/key'?(payload?.kind==='signing'?'mapsSigningSecret':'maps'):'openai';if(payload?.action==='save')result=saveKey(vault,name,payload.key);else if(payload?.action==='remove'){vault.remove(name);result={ok:true,persistent:false}}else result={ok:false,error:'invalid'}}
   else if(route==='/api/chatgpt/start')result=await chatgpt.start(payload?.hostId);
   else if(route==='/api/chatgpt/models')result=await chatgpt.listModels();
   else if(route==='/api/chatgpt/ask')result=await chatgpt.ask(payload);
   else if(route==='/api/chatgpt/cancel')result=chatgpt.cancel();
   else result=await chatgpt.disconnect();
   json(res,200,result);
  }catch{json(res,400,{ok:false,error:'Invalid request'})}});return;
 }
 if((req.method==='GET'||req.method==='HEAD')&&assets.has(url.pathname)){const file=path.join(__dirname,assets.get(url.pathname));fs.stat(file,(error,stats)=>{if(error||!stats.isFile()){res.writeHead(404);res.end();return}res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Content-Length':stats.size,'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; connect-src 'self' https:; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'"});if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res)});return}
 res.writeHead(404);res.end();
});
server.listen(port,'127.0.0.1',()=>console.log(`Bible Explorer: ${origin}/`));
