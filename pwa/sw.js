const cacheName='gharos-shell-__VERSION__'
const assets=['/','/manifest.webmanifest','/icon-192.png','/icon-512.png','/maskable.png','/icon-180.png'/*LOCAL*/]
const pages=['/','/index.html','/inventory','/expenses','/plan','/rescue','/family','/shopping']
self.addEventListener('install',event=>event.waitUntil(
 caches.open(cacheName).then(cache=>cache.addAll(assets.map(path=>new Request(path,{credentials:'omit',cache:'reload'}))))
))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys()){
  if(key.startsWith('gharos-shell-')&&key!==cacheName)await caches.delete(key)
 }
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url)
 if(req.method!=='GET'||url.origin!==location.origin)return
 const page=req.mode==='navigate'&&pages.includes(url.pathname)
 if(!page&&!assets.includes(url.pathname))return
 event.respondWith(fetch(req).catch(async()=>{
  const cached=await caches.open(cacheName)
  return await cached.match(page?'/':url.pathname)||Response.error()
 }))
})
