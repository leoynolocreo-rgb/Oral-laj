const CACHE='oral-laj-v102';
const appRoot=new URL('./',self.registration.scope);
const shell=new URL('index.html',appRoot);
const output=new URL(shell);output.searchParams.set('release','2.86');
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 const entry=await fetch(output.href,{cache:'no-store',credentials:'same-origin'});
 if(!entry.ok)throw Error('Missing app entry');
 await cache.put(shell.href,entry);
 await Promise.all(['manifest.json','icon.png','vendor/pdf.min.mjs','vendor/pdf.worker.min.mjs','vendor/fflate.min.js','tribunal-oral-v1.webp','tribunal-loop.webp','seguir.html'].map(async name=>{
  const url=new URL(name,appRoot).href,r=await fetch(url,{cache:'reload',credentials:'same-origin'});
  if(r.ok)await cache.put(url,r);
 }).map(p=>p.catch(()=>{})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith('oral-laj-v')&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
async function appPage(request){
 const actual=new URL(request.url);
 // Skip the browser's HTTP cache without touching any personal app storage.
 const url=new URL(output);
 if(actual.searchParams.has('actualizar'))url.searchParams.set('actualizar',actual.searchParams.get('actualizar'));
 try{
  const fresh=await fetch(url.href,{cache:'no-store',credentials:'same-origin'});
  if(!fresh.ok)throw Error('Missing app entry');
  try{const cache=await caches.open(CACHE);await cache.put(shell.href,fresh.clone());}catch{}
  return fresh;
 }catch{return (await caches.match(shell.href))||Response.error()}
}
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=='GET'||u.origin!==appRoot.origin||!u.pathname.startsWith(appRoot.pathname))return;
 if(req.mode==='navigate'&&(u.pathname===appRoot.pathname||u.pathname===shell.pathname)){
  event.respondWith(appPage(req));return;
 }
 event.respondWith(fetch(req).catch(async()=>await caches.match(req)||Response.error()));
});


/* The server cannot supply arbitrary text, destinations, icons or data. */
self.addEventListener('push',event=>{
 let valid=false;try{valid=event.data?.json()?.kind==='pace-v1'}catch{}
 if(!valid)return;
 event.waitUntil(self.registration.showNotification('Oral LAJ',{
  body:'Se acerca el final de tu bloque de estudio.',icon:new URL('icon.png',appRoot).href,
  tag:'oral-laj-ritmo',silent:true,data:{kind:'pace-v1'}
 }));
});
self.addEventListener('notificationclick',event=>{
 if(event.notification.data?.kind!=='pace-v1')return;
 event.notification.close();
 event.waitUntil((async()=>{
  const existing=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).find(c=>{
   try{const u=new URL(c.url);return u.origin===appRoot.origin&&u.pathname.startsWith(appRoot.pathname)}catch{return false}
  });
  if(existing){await existing.focus();return;}
  await self.clients.openWindow(appRoot.href);
 })());
});
