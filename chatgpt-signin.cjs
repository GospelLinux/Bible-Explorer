'use strict';
// Local personal-app OAuth integration based on OpenAI's documented public-client flow.
// Passwords are entered only in the system browser. Tokens stay in the local process.
const crypto=require('node:crypto'),http=require('node:http');
const {prepareStudy}=require('./ai.cjs');
const ISSUER='https://auth.openai.com',RESOURCE='https://api.openai.com/v1';
const AUTH=`${ISSUER}/api/accounts/authorize`,TOKEN=`${ISSUER}/api/accounts/oauth/token`,REVOKE=`${ISSUER}/api/accounts/oauth/revoke`,JWKS=`${ISSUER}/.well-known/jwks.json`;
const validClient=id=>typeof id==='string'&&/^oaiapp_[A-Za-z0-9_-]{4,180}$/.test(id);
const validHost=id=>typeof id==='string'&&/^urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
const random=()=>crypto.randomBytes(32).toString('base64url');

async function verifyIdentity(token,clientId,nonce,fetchImpl=globalThis.fetch){
 if(typeof token!=='string'||token.length>24000||!validClient(clientId))throw Error('identity');
 const parts=token.split('.');if(parts.length!==3||parts.some(x=>!/^[A-Za-z0-9_-]+$/.test(x)))throw Error('identity');
 let header,claims;try{header=JSON.parse(Buffer.from(parts[0],'base64url'));claims=JSON.parse(Buffer.from(parts[1],'base64url'))}catch{throw Error('identity')}
 if(header.alg!=='RS256'||typeof header.kid!=='string'||header.kid.length>200||!claims||typeof claims!=='object')throw Error('identity');
 const response=await fetchImpl(JWKS,{signal:AbortSignal.timeout(15000),redirect:'error'});if(!response.ok)throw Error('identity');const keys=await response.json();
 const jwk=Array.isArray(keys.keys)?keys.keys.find(k=>k.kid===header.kid&&k.kty==='RSA'&&(!k.alg||k.alg==='RS256')&&(!k.use||k.use==='sig')):null;if(!jwk)throw Error('identity');
 let valid=false;try{valid=crypto.verify('RSA-SHA256',Buffer.from(`${parts[0]}.${parts[1]}`),crypto.createPublicKey({key:jwk,format:'jwk'}),Buffer.from(parts[2],'base64url'))}catch{}
 const now=Math.floor(Date.now()/1000),aud=Array.isArray(claims.aud)?claims.aud:[claims.aud];
 if(!valid||claims.iss!==ISSUER||!aud.includes(clientId)||!Number.isFinite(claims.exp)||claims.exp<=now||claims.nonce!==nonce||typeof claims.sub!=='string'||!claims.sub||claims.sub.length>256||(Number.isFinite(claims.nbf)&&claims.nbf>now+60)||(aud.length>1&&claims.azp!==clientId))throw Error('identity');
 return {subject:claims.sub,email:typeof claims.email==='string'?claims.email.slice(0,254):'',name:typeof claims.name==='string'?claims.name.slice(0,120):''};
}
async function readEvents(body){
 if(!body)throw Error('incomplete');let buffer='',text='',completed=false;const decoder=new TextDecoder();
 function event(block){const lines=block.split(/\r?\n/),data=lines.filter(x=>x.startsWith('data:')).map(x=>x.slice(5).trimStart()).join('\n');if(!data||data==='[DONE]')return;let item;try{item=JSON.parse(data)}catch{throw Error('incomplete')}
  if(item.type==='response.output_text.delta'&&typeof item.delta==='string'){text+=item.delta;if(text.length>100000)throw Error('incomplete')}
  if(item.type==='response.completed')completed=true;if(['response.failed','response.incomplete','error'].includes(item.type))throw Error(item.response?.error?.code?.includes('usage')?'limit':'incomplete');
 }
 for await(const chunk of body){buffer+=typeof chunk==='string'?chunk:decoder.decode(chunk,{stream:true});if(buffer.length>1000000)throw Error('incomplete');let match;while((match=/\r?\n\r?\n/.exec(buffer))){const block=buffer.slice(0,match.index);buffer=buffer.slice(match.index+match[0].length);event(block)}}
 buffer+=decoder.decode();if(buffer.trim())event(buffer);if(!completed||!text.trim())throw Error('incomplete');return text.trim();
}
function createChatGptSignIn({vault,fetchImpl=globalThis.fetch}={}){
 if(!vault)throw Error('A credential vault is required');let pending=null,starting=false,lastError='',models=[],refreshing=null,attempt=0;
 function record(){return vault.get('chatgpt')||{}}
 function status(){const r=record();return {connected:Boolean(r.accessToken&&r.sharing),signedIn:Boolean(r.subject&&r.accessToken),pending:Boolean(pending)||starting,account:r.name||r.email||'',models,error:lastError,persistent:vault.persistent}}
 function clearListener(){if(pending){clearTimeout(pending.timeout);pending.server.close();pending=null}}
 async function tokenRequest(values){const response=await fetchImpl(TOKEN,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(values),signal:AbortSignal.timeout(30000),redirect:'error'});if(!response.ok)throw Error('exchange');return response.json()}
 async function finish(query,transaction){
  try{
   if(query.get('error'))throw Error('declined');const code=query.get('code'),clientId=query.get('client_id')||transaction.clientId;
   if(!code||code.length>4000||!validClient(clientId)||(transaction.clientId&&transaction.clientId!==clientId))throw Error('exchange');
   const prior=record();vault.set('chatgpt',{...prior,clientId});
   const received=await tokenRequest({grant_type:'authorization_code',client_id:clientId,code,code_verifier:transaction.verifier,redirect_uri:transaction.redirectUri,resource:RESOURCE});
   const identity=await verifyIdentity(received.id_token,clientId,transaction.nonce,fetchImpl);
   if(prior.subject&&identity.subject!==prior.subject)throw Error('account');
   const scope=typeof received.scope==='string'?received.scope.split(/\s+/):[];
   if(typeof received.access_token!=='string'||!received.access_token||typeof received.expires_in!=='number'||received.expires_in<=0)throw Error('exchange');
   if(transaction.number!==attempt)return;
   vault.set('chatgpt',{clientId,...identity,idToken:received.id_token,accessToken:received.access_token,refreshToken:typeof received.refresh_token==='string'?received.refresh_token:'',expiresAt:Date.now()+Math.min(received.expires_in,86400)*1000,sharing:scope.includes('chatgpt.tokens.use.direct'),scope:scope.join(' ')});
   lastError=scope.includes('chatgpt.tokens.use.direct')?'':'permission';models=[];
  }catch(e){if(transaction.number===attempt)lastError=['declined','account'].includes(e.message)?e.message:'signin'}
  finally{if(pending===transaction)clearListener()}
 }
 async function start(hostId){
  if(pending||starting)return {ok:false,error:'pending'};if(!vault.unlocked)return {ok:false,error:'storage'};
  let host=vault.get('hostId');if(!validHost(host)){host=validHost(hostId)?hostId:`urn:uuid:${crypto.randomUUID()}`;try{vault.set('hostId',host)}catch{return {ok:false,error:'storage'}}}
  const r=record(),clientId=validClient(r.clientId)?r.clientId:'',state=random(),nonce=random(),verifier=random(),number=++attempt;lastError='';
  const transaction={state,nonce,verifier,number,clientId,server:null,timeout:null,redirectUri:''};
  const server=http.createServer((req,res)=>{
   const u=new URL(req.url,'http://127.0.0.1');const match=!transaction.used&&u.pathname==='/auth/callback'&&req.method==='GET'&&u.searchParams.get('state')===transaction.state;if(match)transaction.used=true;
   res.writeHead(match?200:400,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'",'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
   res.end(match?'Sign-in is being completed. You may return to Bible Explorer.':'This sign-in link is invalid. Return to Bible Explorer and try again.');
   if(match&&pending===transaction){server.close();clearTimeout(transaction.timeout);void finish(u.searchParams,transaction)}
  });transaction.server=server;
  starting=true;try{await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});}catch{starting=false;return {ok:false,error:'listener'}}starting=false;if(number!==attempt){server.close();return {ok:false,error:'cancelled'}}
  transaction.redirectUri=`http://127.0.0.1:${server.address().port}/auth/callback`;pending=transaction;transaction.timeout=setTimeout(()=>{if(pending===transaction){lastError='timeout';clearListener()}},180000);transaction.timeout.unref();
  const url=new URL(AUTH),params={client_id:clientId||'dynamic_agent_client',response_type:'code',redirect_uri:transaction.redirectUri,scope:'openid profile email offline_access resource.invoke chatgpt.tokens.use.direct',resource:RESOURCE,state,nonce,code_challenge_method:'S256',code_challenge:crypto.createHash('sha256').update(verifier).digest('base64url'),ext_agent_host_id:host};
  if(!clientId)params.agent_name_hint='Bible Explorer';else if(r.subject&&r.accessToken&&!r.sharing)params.prompt='consent';for(const [k,v] of Object.entries(params))url.searchParams.set(k,v);return {ok:true,url:url.href};
 }
 async function getAccess(){
  const r=record();if(!r.sharing||!r.accessToken)throw Error('signin');if(r.expiresAt>Date.now()+60000)return r.accessToken;
  if(!r.refreshToken||!validClient(r.clientId))throw Error('signin');if(refreshing)return refreshing;
  refreshing=(async()=>{const next=await tokenRequest({grant_type:'refresh_token',client_id:r.clientId,refresh_token:r.refreshToken,resource:RESOURCE});if(typeof next.access_token!=='string'||typeof next.expires_in!=='number'||next.expires_in<=0)throw Error('signin');const latest=record();if(latest.refreshToken!==r.refreshToken)throw Error('signin');const scopes=typeof next.scope==='string'?next.scope:r.scope;if(!scopes.split(/\s+/).includes('chatgpt.tokens.use.direct'))throw Error('permission');vault.set('chatgpt',{...latest,accessToken:next.access_token,refreshToken:typeof next.refresh_token==='string'?next.refresh_token:r.refreshToken,expiresAt:Date.now()+Math.min(next.expires_in,86400)*1000,scope:scopes});return next.access_token})().finally(()=>{refreshing=null});return refreshing;
 }
 async function listModels(){try{const access=await getAccess(),response=await fetchImpl(`${RESOURCE}/models`,{headers:{Authorization:`Bearer ${access}`},signal:AbortSignal.timeout(30000),redirect:'error'});if(!response.ok)throw Error('models');const result=await response.json();models=(Array.isArray(result.models)?result.models:[]).filter(m=>m.visibility==='list'&&typeof m.slug==='string'&&/^[\w.:-]{1,100}$/.test(m.slug)&&typeof m.display_name==='string').slice(0,50).map(m=>({slug:m.slug,name:m.display_name.slice(0,120)}));if(!models.length)throw Error('models');lastError='';return {ok:true,models}}catch{models=[];lastError='models';return {ok:false,error:'models'}}}
 async function ask(payload){const prepared=prepareStudy(payload);if(!prepared||!models.some(m=>m.slug===payload.model))return {ok:false,error:'invalid'};
  try{const access=await getAccess(),response=await fetchImpl(`${RESOURCE}/responses`,{method:'POST',headers:{Authorization:`Bearer ${access}`,'Content-Type':'application/json',Accept:'text/event-stream'},body:JSON.stringify({model:payload.model,instructions:prepared.instructions,input:[{role:'user',content:prepared.input}],store:false,stream:true}),signal:AbortSignal.timeout(90000),redirect:'error'});if(response.status===429)return {ok:false,error:'limit'};if(!response.ok)return {ok:false,error:response.status===401?'signin':'request'};return {ok:true,text:await readEvents(response.body)}}catch(e){return {ok:false,error:e.message==='limit'?'limit':'request'}}
 }
 async function disconnect(){attempt++;clearListener();models=[];const r=record();let revoked=true;if(r.refreshToken&&validClient(r.clientId)){try{const response=await fetchImpl(REVOKE,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({token:r.refreshToken,token_type_hint:'refresh_token',client_id:r.clientId}),signal:AbortSignal.timeout(15000),redirect:'error'});revoked=response.ok}catch{revoked=false}}
  try{vault.set('chatgpt',{clientId:r.clientId||'',subject:r.subject||''});lastError='';return {ok:true,revoked}}catch{return {ok:false,error:'storage',revoked}}
 }
 function cancel(){attempt++;clearListener();lastError='';return {ok:true}}
 return {status,start,listModels,ask,disconnect,cancel};
}
module.exports={createChatGptSignIn,verifyIdentity,readEvents};
