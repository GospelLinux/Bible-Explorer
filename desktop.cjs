'use strict';
const { app, BrowserWindow, net, protocol, shell, ipcMain, safeStorage, clipboard } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const {createStudyService}=require('./ai.cjs');
const {createMapService}=require('./map-service.cjs');
const {createVault,saveKey}=require('./credentials.cjs');
const {createChatGptSignIn}=require('./chatgpt-signin.cjs');
// Allows isolated development/test profiles without touching the normal Windows settings.
if(process.env.BIBLE_EXPLORER_DATA_DIR&&path.isAbsolute(process.env.BIBLE_EXPLORER_DATA_DIR))app.setPath('userData',path.resolve(process.env.BIBLE_EXPLORER_DATA_DIR));
protocol.registerSchemesAsPrivileged([{scheme:'bible',privileges:{standard:true,secure:true,supportFetchAPI:true}}]);
const assets=new Set(['/index.html','/style.css','/app.js','/search.mjs','/gematria.mjs','/original.mjs','/original-language.json','/hebrew-spanish.json','/geography.mjs','/geography.json','/assets/theme/bible-connections-hero.png','/assets/theme/app-icon.svg','/verses.json','/cross-references.json']);
function trusted(event){try{const u=new URL(event.senderFrame.url);return event.senderFrame===event.sender.mainFrame&&u.protocol==='bible:'&&u.hostname==='app'&&u.pathname==='/index.html'}catch{return false}}
app.whenReady().then(()=>{
 const encryption=safeStorage.isEncryptionAvailable()?{file:path.join(app.getPath('userData'),'protected-settings.bin'),encrypt:value=>safeStorage.encryptString(value),decrypt:value=>safeStorage.decryptString(value)}:{};
 const vault=createVault(encryption),study=createStudyService({apiKey:()=>vault.get('openai')||process.env.OPENAI_API_KEY}),maps=createMapService({apiKey:()=>vault.get('maps')||process.env.GOOGLE_MAPS_STATIC_API_KEY,signingSecret:()=>vault.get('mapsSigningSecret')||process.env.GOOGLE_MAPS_URL_SIGNING_SECRET}),chatgpt=createChatGptSignIn({vault});
 const keyAction=(name,payload)=>{if(payload?.action==='save')return saveKey(vault,name,payload.key);if(payload?.action==='remove'){try{vault.remove(name);return {ok:true,persistent:vault.persistent}}catch{return {ok:false,error:'storage'}}}return {ok:false,error:'invalid'}};
 protocol.handle('bible',request=>{const url=new URL(request.url);if(url.hostname!=='app'||!assets.has(url.pathname))return new Response('Not found',{status:404});return net.fetch(pathToFileURL(path.join(__dirname,url.pathname.slice(1))).toString())});
 ipcMain.handle('study:status',event=>({configured:trusted(event)&&study.configured,saved:trusted(event)&&Boolean(vault.get('openai')),persistent:vault.persistent}));
 ipcMain.handle('study:ask',(event,payload)=>trusted(event)?study.ask(payload):{ok:false,error:'Unavailable'});
 ipcMain.handle('study:find',(event,payload)=>trusted(event)?study.findReferences(payload):{ok:false,error:'Unavailable'});
 ipcMain.handle('study:key',(event,payload)=>trusted(event)?keyAction('openai',payload):{ok:false,error:'unavailable'});
 ipcMain.handle('map:status',event=>({configured:trusted(event)&&maps.configured,saved:trusted(event)&&Boolean(vault.get('maps')),signingSaved:trusted(event)&&Boolean(vault.get('mapsSigningSecret')),signingConfigured:trusted(event)&&Boolean(vault.get('mapsSigningSecret')||process.env.GOOGLE_MAPS_URL_SIGNING_SECRET),persistent:vault.persistent}));
 ipcMain.handle('map:render',(event,payload)=>trusted(event)?maps.getMap(payload):{ok:false,error:'Unavailable'});
 ipcMain.handle('map:key',(event,payload)=>trusted(event)?keyAction(payload?.kind==='signing'?'mapsSigningSecret':'maps',payload):{ok:false,error:'unavailable'});
 ipcMain.handle('chatgpt:status',event=>trusted(event)?chatgpt.status():{connected:false});
 ipcMain.handle('chatgpt:start',async(event,payload)=>{if(!trusted(event))return {ok:false,error:'unavailable'};const result=await chatgpt.start(payload?.hostId);if(!result.ok)return result;try{await shell.openExternal(result.url);return {ok:true}}catch{chatgpt.cancel();return {ok:false,error:'browser'}}});
 ipcMain.handle('chatgpt:models',event=>trusted(event)?chatgpt.listModels():{ok:false,error:'unavailable'});
 ipcMain.handle('chatgpt:ask',(event,payload)=>trusted(event)?chatgpt.ask(payload):{ok:false,error:'unavailable'});
 ipcMain.handle('chatgpt:cancel',event=>trusted(event)?chatgpt.cancel():{ok:false,error:'unavailable'});
 ipcMain.handle('chatgpt:disconnect',event=>trusted(event)?chatgpt.disconnect():{ok:false,error:'unavailable'});
 ipcMain.handle('clipboard:copy',(event,value)=>{if(!trusted(event)||typeof value!=='string'||value.length>30000)return {ok:false};clipboard.writeText(value);return {ok:true}});
 const window=new BrowserWindow({width:1320,height:900,minWidth:360,minHeight:500,title:'Bible Explorer',backgroundColor:'#f4f4ef',webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,contextIsolation:true,sandbox:true}});
 window.removeMenu();window.webContents.setWindowOpenHandler(({url})=>{if(url.startsWith('https://'))void shell.openExternal(url);return {action:'deny'}});window.webContents.on('will-navigate',(event,url)=>{if(!url.startsWith('bible://app/'))event.preventDefault()});void window.loadURL('bible://app/index.html');
});
app.on('window-all-closed',()=>app.quit());
