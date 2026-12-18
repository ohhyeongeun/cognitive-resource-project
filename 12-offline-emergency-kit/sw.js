'use strict';
const version='2026-12-17-v1';
const scope=new URL(self.registration.scope);
const prefix='emergency-kit:'+scope.href+':';
const name=prefix+version;
const url=file=>new URL(file,scope).href;
const shell=url('index.html');
const assets=['index.html','manifest.webmanifest','icon-192.png','icon-512.png'].map(url);
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
   const cache=await caches.open(name);
   // Cache.addAll writes the successful batch atomically; reject the install on any miss.
   await cache.addAll(assets.map(asset=>new Request(asset,{cache:'reload'})));
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
   const cache=await caches.open(name);
   const checked=await Promise.all(assets.map(asset=>cache.match(asset)));
   if(checked.some(response=>!response)) throw new Error('Incomplete offline shell');
   const keys=await caches.keys();
   await Promise.all(keys.filter(key=>key.startsWith(prefix)&&key!==name).map(key=>caches.delete(key)));
   await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const href=new URL(request.url);
 if(href.origin!==scope.origin)return;
 const target=request.mode==='navigate' && (href.href===scope.href||href.href===shell)?shell:href.href;
 if(!assets.includes(target))return;
 event.respondWith((async()=>{
   const cache=await caches.open(name);
   return await cache.match(target)||fetch(request);
 })());
});
