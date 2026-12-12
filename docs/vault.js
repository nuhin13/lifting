"use strict";
// All password handling is local. Credentials are never stored.
const Vault = (() => {
  const utf = new TextEncoder(), decoder = new TextDecoder('utf-8',{fatal:true});
  function encode(bytes){
    let s='';
    for(let n=0;n<bytes.length;n+=16384) s+=String.fromCharCode(...bytes.subarray(n,n+16384));
    return btoa(s);
  }
  function decode(s){return Uint8Array.from(atob(s), c=>c.charCodeAt(0))}
  const fresh=n=>crypto.getRandomValues(new Uint8Array(n));
  async function derive(name,password,salt){
    const material=await crypto.subtle.importKey('raw',utf.encode(password),'PBKDF2',false,['deriveKey']);
    const context='EU-journey-v1/'+salt+'/'+name.trim().normalize('NFC').toLowerCase();
    return crypto.subtle.deriveKey({name:'PBKDF2',salt:utf.encode(context),iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  async function seal(key,value,tag){
    const iv=fresh(12);
    const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf.encode(tag)},key,value);
    return {iv:encode(iv),body:encode(new Uint8Array(data))};
  }
  async function open(key,box,tag){
    return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(box.iv),additionalData:utf.encode(tag)},key,decode(box.body)));
  }
  const pack=(key,state)=>seal(key,utf.encode(JSON.stringify(state)),'tracker-v1');
  const unpack=async(key,box)=>JSON.parse(decoder.decode(await open(key,box,'tracker-v1')));
  return {salt:()=>encode(fresh(24)),derive,pack,unpack,seal,open};
})();
if(typeof module!=='undefined')module.exports=Vault;
