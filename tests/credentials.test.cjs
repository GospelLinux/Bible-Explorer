'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {createVault,saveKey}=require('../credentials.cjs');
test('desktop vault persists protected settings without returning or writing plaintext keys',()=>{
 const directory=path.join(__dirname,`vault-check-${process.pid}`),file=path.join(directory,'settings.bin'),key=crypto.randomBytes(32);
 const encrypt=value=>{const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key,iv),bytes=Buffer.concat([cipher.update(value,'utf8'),cipher.final()]);return Buffer.concat([iv,cipher.getAuthTag(),bytes])};
 const decrypt=buffer=>{const decipher=crypto.createDecipheriv('aes-256-gcm',key,buffer.subarray(0,12));decipher.setAuthTag(buffer.subarray(12,28));return Buffer.concat([decipher.update(buffer.subarray(28)),decipher.final()]).toString()};
 try{let vault=createVault({file,encrypt,decrypt});assert.equal(vault.persistent,true);assert.equal(saveKey(vault,'maps','fake-private-map-key').ok,true);assert.ok(!fs.readFileSync(file).includes(Buffer.from('fake-private-map-key')));vault=createVault({file,encrypt,decrypt});assert.equal(vault.get('maps'),'fake-private-map-key');assert.equal(saveKey(vault,'maps','bad key').ok,false);vault.remove('maps');assert.equal(vault.get('maps'),undefined);assert.equal(createVault({file,encrypt,decrypt:()=>{throw Error()}}).unlocked,false)}finally{if(fs.existsSync(file))fs.unlinkSync(file);if(fs.existsSync(directory))fs.rmdirSync(directory)}
});
test('browser key storage is memory-only',()=>{const first=createVault();assert.equal(first.persistent,false);assert.equal(saveKey(first,'maps','a-valid-test-key').ok,true);assert.equal(saveKey(first,'youversion','test-only-licensed-key').ok,true);const second=createVault();assert.equal(second.get('maps'),undefined);assert.equal(second.get('youversion'),undefined)});
