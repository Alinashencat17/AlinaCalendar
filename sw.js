const cacheName='alina-pages-v1'
const files=['./','index.html','app.js','school.js','native.js','cat.svg','icon.png','manifest.webmanifest']
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(c=>c.addAll(files))))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url)
 if(event.request.method!=='GET'||!url.href.startsWith(self.registration.scope))return
 event.respondWith(fetch(event.request).then(async response=>{
 if(response.ok&&files.some(f=>new URL(f,self.registration.scope).href===url.href)){
 const copy=response.clone()
 try{await (await caches.open(cacheName)).put(event.request,copy)}catch{}
 }
 return response
 }).catch(async()=> (await (await caches.open(cacheName)).match(event.request,{ignoreSearch:true}))||Response.error()))
})
