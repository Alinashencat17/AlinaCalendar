const cacheName='alina-pages-v27'
const files=['./','index.html','app.js','push.js','school.js','native.js','cat.svg','icon.png','manifest.webmanifest']
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(c=>c.addAll(files.map(f=>new Request(f,{cache:'reload'}))).then(()=>self.skipWaiting()))))
self.addEventListener('activate',event=>event.waitUntil(Promise.all([self.clients.claim(),caches.delete('alina-pages-v2'),caches.delete('alina-pages-v241'),caches.delete('alina-pages-v25'),caches.delete('alina-pages-v26')])))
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
async function badgeOnPush(){
 try{
  const cache=await caches.open('alina-badge-v1')
  const res=await cache.match(new URL('./__alina_badge',self.registration.scope))
  if(!res)return
  const {today,end,totals}=await res.json()
  const local=Date.now()+28800000,iso=new Date(local).toISOString(),date=iso.slice(0,10)
  if(date<today||date>end)return
  const tomorrow=new Date(local+86400000).toISOString().slice(0,10)
  const count=(totals[date]||0)+(iso.slice(11,13)>='20'?(totals[tomorrow]||0):0)
  if(count)await navigator.setAppBadge?.(count)
  else await navigator.clearAppBadge?.()
 }catch{}
}
self.addEventListener('push',e=>{
 let v={}
 try{v=e.data.json()}catch{}
 e.waitUntil(Promise.all([badgeOnPush(),self.registration.showNotification('Alina 日曆',{body:v.body||'請查看日曆',tag:'alina-'+v.tag,icon:'icon.png'})]))
})
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 e.waitUntil((async()=>{
 const pages=await self.clients.matchAll({type:'window',includeUncontrolled:true})
 const page=pages.find(p=>p.url.startsWith(self.registration.scope))
 return page?page.focus():self.clients.openWindow(self.registration.scope)
 })())
})
