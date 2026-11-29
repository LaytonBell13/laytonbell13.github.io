/* GhostGrid service worker: lets the app open offline and install on Android.
   Page files: served from cache, refreshed in the background.
   Reports (data/feed.json): always fetched fresh, cached copy used only when offline. */
const CACHE="gg-v3";
const SHELL=["./","index.html","assets/app.css?v=3","assets/app.js?v=3","manifest.webmanifest","icons/favicon.svg","icons/icon-192.png","icons/icon-512.png","favicon.ico","privacy.html","assets/consent.js"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.origin!==location.origin)return;
  if(u.pathname.includes("/data/")){
    e.respondWith(fetch(e.request).then(r=>{const c=r.clone();caches.open(CACHE).then(x=>x.put(u.pathname,c));return r}).catch(()=>caches.match(u.pathname)));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit=>{
    const net=fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c))}return r}).catch(()=>hit);
    return hit||net;
  }));
});
