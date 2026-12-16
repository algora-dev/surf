// Network-only for the private app. No cached calendar, enquiries, credentials or API responses.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));

self.addEventListener('push',event=>{
 let d={};
 try{d=event.data?event.data.json():{}}catch{}
 const title=(d&&typeof d.title==='string'&&d.title)?d.title:'Península';
 const body=(d&&typeof d.body==='string'&&d.body)?d.body:'Nueva consulta de surf';
 const tag=(d&&typeof d.tag==='string'&&d.tag)?d.tag:'enquiry';
 const url=(d&&typeof d.url==='string'&&d.url.startsWith('/admin'))?d.url:'/admin';
 event.waitUntil(self.registration.showNotification(title,{
  body,
  tag,
  renotify:true,
  icon:'/pwa/admin-192.png',
  badge:'/brand/logos/icon-slate.png',
  data:{url},
  lang:'es'
 }));
});

self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const url=(event.notification.data&&typeof event.notification.data.url==='string'&&event.notification.data.url.startsWith('/admin'))?event.notification.data.url:'/admin';
 event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async list=>{
  for(const c of list){
   try{
    if(new URL(c.url).pathname==='/admin'){
     c.postMessage({type:'PENINSULA_NAVIGATE',url});
     if('navigate' in c&&new URL(c.url).search!==new URL(url,self.location.origin).search){
      await c.navigate(url).catch(()=>{});
     }
     return c.focus();
    }
   }catch{}
  }
  return self.clients.openWindow(url);
 }));
});

self.addEventListener('fetch',event=>{
 const u=new URL(event.request.url);
 if(event.request.mode!=='navigate'||u.origin!==self.location.origin||u.pathname!=='/admin')return;
 event.respondWith(fetch(event.request,{cache:'no-store'}).catch(()=>new Response(`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Península · Offline</title><body style="font:18px system-ui;background:#F4F0E9;color:#4d5b64;padding:30px"><h1>Península</h1><p>Sin conexión / You are offline.</p><p>Conéctate a internet para abrir tu agenda. Connect to the internet to open your schedule.</p><a href="/admin">Reintentar / Try again</a></body></html>`,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});
