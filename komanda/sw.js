self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{}
 e.waitUntil(self.registration.showNotification(d.title||'Командаң хабарлады',{body:d.body||'Жұмыс дайын, қарап жіберіңіз.',icon:'icon-192.png',tag:d.tag||undefined,silent:false,data:{url:d.url||''}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=e.notification.data?.url||'';e.waitUntil(clients.openWindow(u.startsWith('https://claude.ai/')?u:'./'))});
