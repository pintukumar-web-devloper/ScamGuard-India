const CACHE_NAME='scamguard-india-v1';
const APP_BASE='/ScamGuard-India/';
const CORE=[APP_BASE,APP_BASE+'index.html',APP_BASE+'scam-guides.html',APP_BASE+'latest-alerts.html',APP_BASE+'about.html',APP_BASE+'contact.html',APP_BASE+'style.css',APP_BASE+'script.js',APP_BASE+'manifest.webmanifest',APP_BASE+'favicon.svg',APP_BASE+'app-icon-192.svg',APP_BASE+'app-icon-512.svg'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
 event.respondWith(fetch(request).then(response=>{
   if(response&&response.ok){const copy=response.clone();caches.open(CACHE_NAME).then(cache=>cache.put(request,copy));}
   return response;
 }).catch(()=>caches.match(request).then(cached=>cached|| (request.mode==='navigate'?caches.match(APP_BASE+'index.html'):Response.error()))));
});