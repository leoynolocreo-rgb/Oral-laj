const CACHE='oral-laj-v56';
const appRoot=new URL('./',self.registration.scope);
const shell=new URL('index.html',appRoot);
const output=new URL(shell);output.searchParams.set('release','2.40.1');
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 const entry=await fetch(output.href,{cache:'no-store',credentials:'same-origin'});
 if(!entry.ok)throw Error('Missing app entry');
 await cache.put(shell.href,entry);
 await Promise.all(['manifest.json','icon.png','vendor/pdf.min.mjs','vendor/pdf.worker.min.mjs','vendor/fflate.min.js'].map(async name=>{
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

