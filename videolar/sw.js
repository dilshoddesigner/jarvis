const C='vid-app-2',T='vid-thumbs';
const A=['./','index.html','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','onest-400.woff2','onest-700.woff2'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(A)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('vid-app-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=='GET')return;
  if(u.hostname==='i.ytimg.com'){e.respondWith(caches.open(T).then(async c=>{const h=await c.match(r.url);if(h)return h;const n=await fetch(r);if(n.ok||n.type==='opaque')c.put(r.url,n.clone());return n}));return}
  if(u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;
  // network first so updates arrive; cached copy when offline
  e.respondWith(fetch(r).then(n=>{if(n.ok&&!u.search){const k=n.clone();caches.open(C).then(c=>c.put(r,k))}return n}).catch(async()=>(await caches.match(r,{ignoreSearch:true}))||(r.mode==='navigate'?caches.match('index.html'):Response.error())));
});
