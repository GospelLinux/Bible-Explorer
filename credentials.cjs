'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');

// Electron supplies OS-backed encryption; the browser server uses memory only.
function createVault({file,encrypt,decrypt}={}){
 const persistent=Boolean(file&&encrypt&&decrypt);let data={},unlocked=true;
 if(persistent&&fs.existsSync(file)){try{const decoded=decrypt(fs.readFileSync(file));data=JSON.parse(decoded);if(!data||typeof data!=='object'||Array.isArray(data))throw Error('invalid')}catch{unlocked=false;data={}}}
 function commit(next){
  if(!unlocked)throw Error('Saved settings could not be unlocked.');
  if(persistent){const encrypted=encrypt(JSON.stringify(next));fs.mkdirSync(path.dirname(file),{recursive:true});const temp=`${file}.${crypto.randomBytes(8).toString('hex')}.tmp`;try{fs.writeFileSync(temp,encrypted,{mode:0o600,flag:'wx'});fs.renameSync(temp,file)}catch(e){try{fs.unlinkSync(temp)}catch{}throw e}}
  data=next;
 }
 return {persistent,unlocked,get:name=>data[name],set(name,value){if(!['maps','mapsSigningSecret','openai','esv','youversion','chatgpt','hostId'].includes(name))throw Error('Invalid setting');commit({...data,[name]:value})},remove(name){if(!['maps','mapsSigningSecret','openai','esv','youversion','chatgpt'].includes(name))throw Error('Invalid setting');const next={...data};delete next[name];commit(next)}};
}

function saveKey(vault,name,value){
 if(!['maps','mapsSigningSecret','openai','esv','youversion'].includes(name)||typeof value!=='string'||!value.trim()||value.length>512||!(name==='mapsSigningSecret'?/^[A-Za-z0-9_+\/=.-]+$/:/^[A-Za-z0-9_.-]+$/).test(value.trim()))return {ok:false,error:'invalid'};
 try{vault.set(name,value.trim());return {ok:true,persistent:vault.persistent}}catch{return {ok:false,error:'storage'}}
}
module.exports={createVault,saveKey};
