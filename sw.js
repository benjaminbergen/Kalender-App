// Einfacher Service Worker: App-Dateien offline verfügbar machen.
const CACHE='kalender-v52';
const FILES=['./','index.html','manifest.webmanifest','notes.js','trading.js','weather.js','noten.js','tasks.js','search.js','spotify.js','votd.js','news.js','bibel.js','voice.js','layout.js','bg.js','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
// Netzwerk zuerst (damit Updates ankommen), sonst Cache.
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  if(new URL(e.request.url).origin!==self.location.origin)return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const cp=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));return r;}).catch(()=>caches.match(e.request).then(m=>m||caches.match('index.html'))));
});

self.addEventListener('push',e=>{
  let d={};
  try{d=e.data.json();}catch(x){d={title:'Termin',body:e.data?e.data.text():''};}
  e.waitUntil(self.registration.showNotification(d.title||'Termin',{body:d.body||'',tag:d.tag,icon:'icons/icon-192.png',badge:'icons/icon-192.png'}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{
    for(const c of l){if('focus' in c)return c.focus();}
    return self.clients.openWindow('./');
  }));
});
