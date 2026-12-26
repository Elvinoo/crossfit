"use strict";

importScripts("offline-list.js");

const root = new URL("./",self.location.href);
const cachePrefix = "mesq-defteri-" + root.pathname + "-";
const cacheName = cachePrefix + OFFLINE_VERSION;
const assetPaths = new Set(OFFLINE_FILES.map(item=>new URL(item,root).pathname));
const home = new URL("index.html",root).href;

self.addEventListener("install",event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    const requests=OFFLINE_FILES.map(item=>new Request(new URL(item,root),{cache:"reload"}));
    await cache.addAll(requests);
    await self.skipWaiting();
  })());
});
self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    await Promise.all((await caches.keys()).filter(key=>key.startsWith(cachePrefix)&&key!==cacheName).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch",event=>{
  const request=event.request;
  const url=new URL(request.url);
  if (request.method!=="GET"||url.origin!==root.origin||!url.pathname.startsWith(root.pathname)) return;
  if (request.mode==="navigate") {
    const navigation=url.pathname===root.pathname||url.pathname===new URL("index.html",root).pathname;
    if (!navigation) return;
    event.respondWith((async()=>{
      try {
        const response=await fetch(request);
        if (response.ok&&!response.redirected) return response;
        if (response.redirected) return response;
      } catch {}
      return (await caches.open(cacheName)).match(home);
    })());
  } else if (assetPaths.has(url.pathname)) {
    event.respondWith((async()=> {
      const response=await (await caches.open(cacheName)).match(url.href,{ignoreSearch:true});
      return response??fetch(request);
    })());
  }
});
self.addEventListener("message",event=>{
  if (event.data?.type!=="CACHE_STATUS"||!event.ports[0]) return;
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    const keys=await cache.keys();
    const found=new Set(keys.map(key=>new URL(key.url).pathname));
    event.ports[0].postMessage({ready:[...assetPaths].every(asset=>found.has(asset))});
  })());
});
