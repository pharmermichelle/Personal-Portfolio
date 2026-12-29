// Only the canonical public shell is eligible. No queries, downloads or backups.
const cacheName='daycurrent-shell-v1';
const paths=['/daycurrent.html','/daycurrent.webmanifest','/daycurrent-192.png','/daycurrent-512.png'];
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(paths)));
});
self.addEventListener('activate',event=>{
 event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('daycurrent-shell-')&&k!==cacheName).map(k=>caches.delete(k)))));
});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||!paths.some(path=>request.url===self.location.origin+path))return;
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName);
  let response;
  try{response=await fetch(request)}catch(error){return await cache.match(request)||Promise.reject(error)}
  if(response.ok&&!response.redirected&&response.status===200){
   try{await cache.put(request,response.clone())}catch{ /* Keep the online response. */ }
  }
  return response;
 })());
});
