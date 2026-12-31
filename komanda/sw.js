self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
const tell=async()=>{for(const c of await clients.matchAll({type:'window',includeUncontrolled:true}))c.postMessage('zvon')};
// Агент звондаса: сақтап қояды, бет ашық болса терезе бірден шығады; қабылданған соң қалған шырылдауы дыбыссыз
async function zvon(d){const s=await caches.open('zvon'),r=await s.match('q'),o=r&&await r.json(),same=o?.id===d.call.id,done=same&&o.done;
 if(!done)await s.put('q',new Response(JSON.stringify({...d.call,at:Date.now()})));
 await self.registration.showNotification(d.title,{body:d.body,icon:'logo-192.png',silent:!!done,requireInteraction:!done,tag:done?'zvon-bitti':undefined,data:{call:1}});
 if(done)for(const n of await self.registration.getNotifications({tag:'zvon-bitti'}))n.close();else await tell()}
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{}
 e.waitUntil(d.call?zvon(d):self.registration.showNotification(d.title||'Командаң хабарлады',{body:d.body||'Жұмыс дайын, қарап жіберіңіз.',icon:'logo-192.png',tag:d.tag||undefined,silent:false,data:{url:d.url||''}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const x=e.notification.data||{},u=x.url||'';
 e.waitUntil((async()=>{if(x.call){const c=(await clients.matchAll({type:'window',includeUncontrolled:true}))[0];if(c&&!c.url.includes('?v=')){await c.focus().catch(()=>{});await c.navigate('./?v=7').catch(()=>c.postMessage('zvon'));return}
  if(c){await c.focus().catch(()=>{});c.postMessage('zvon');return}}
  return clients.openWindow(!x.call&&u.startsWith('https://claude.ai/')?u:'./')})())});
