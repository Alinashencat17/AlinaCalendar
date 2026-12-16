function counts(today){
 const days={}
 for(let i=0;i<366;i++){
 const d=add(today,i),tom=add(d,1),weekEnd=add(d,7)
 let n=data.filter(x=>occurs(x,tom)).length,w=0,t=0
 for(const r of missed)if(!r.actual){if(r.plan===tom)n++;if(r.due===weekEnd)w++;if(r.due===tom)t++}
 if(n+w+t)days[d]=[n,w,t]
 }
 return days
}
// Keyed by the local reminder date and minute. Never send titles or identities.
function hourSlots(today){
 const slots={}
 function insert(day,time){
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))return
  const [h,m]=time.split(':').map(Number)
  const date=h===0?add(day,-1):day
  if(date<today||date>last)return
  const key=date+'T'+pad((h+23)%24)+':'+pad(m)
  slots[key]=(slots[key]||0)+1
 }
 const last=add(today,365)
 for(let i=0;i<=366;i++){
  const day=add(today,i)
  for(const x of data)if(x.hourBefore!==false&&occurs(x,day))insert(day,x.time)
 }
 for(const r of missed)if(r.hourBefore!==false&&!r.actual&&r.plan)insert(r.plan,r.time)
 return slots
}
;(()=>{
const panel=document.getElementById('pushPanel')
panel.innerHTML=`<h3>前晚 8 點＋開始前 1 小時</h3><p>可逐筆關閉提前提醒，每週課程整組套用。只有開啟且有時間的活動才會提前提醒。同時開始的活動合併通知，已過的時段不補發。請確認雲端排程已改成每分鐘檢查。</p><p>台灣時間，每晚彙整明天的行程及預約補課。補課另於到期前 7 天、1 天提醒。沒有項目就不通知。</p>
<p>限一支 iPhone。只把推播訂閱、提醒日期、時間和數量傳到你的 Cloudflare。連線密碼保存在此裝置，請勿共用。每次同步更新未來 366 天。</p>
<div class=stack><label>你的 Worker 網址<input id=purl type=url placeholder="https://alina.你的帳號.workers.dev"></label>
<label>推播專用密碼<input id=psecret type=password autocomplete=off placeholder="至少 24 字元"></label>
<button id=plink>1　連線檢查</button><button class=primary id=pon disabled>2　允許通知並同步</button>
<button id=ptest>立即測試通知</button><button id=psync>重新同步</button><button id=poff>停用並刪除雲端排程</button></div><p role=status id=presult></p>`
const el=id=>panel.querySelector('#'+id),say=s=>el('presult').textContent=s
const saved=()=>JSON.parse(localStorage.alinaPush||'null')
let draft,busy=false,pending=false,timer
function state(s){localStorage.alinaState=s;refreshNative()}
function display(){
 const on=!!saved()
 for(let id of ['purl','psecret','plink','pon'])el(id).closest('label,button').hidden=on
 for(let id of ['ptest','psync','poff'])el(id).hidden=!on
}
async function api(path,payload={},cfg=saved()){
 const body=JSON.stringify(payload)
 const res=await fetch(cfg.url+'/'+path,{method:'POST',redirect:'error',keepalive:body.length<58000,headers:{Authorization:'Bearer '+cfg.secret,'Content-Type':'application/json'},body,signal:AbortSignal.timeout(15000)})
 if(!res.ok)throw Error(({401:'推播密碼不符',503:'請檢查 STORE 和 PUSH_SECRET 設定',422:'請確認 iPhone 訂閱、金鑰與 Worker 設定'})[res.status]||'連線錯誤 '+res.status)
 return res.json()
}
async function registration(){return Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('請連網，關閉日曆再打開')),12000))])}
async function sync(){
 const sub=await (await registration()).pushManager.getSubscription()
 if(!sub||Notification.permission!=='granted')throw Error('請檢查通知權限，停用後重新連線')
 const today=now(),days=counts(today),slots=hourSlots(today)
 const result=await api('sync',{sub,days,slots})
 if(!result.hourly)throw Error('請先更新 Cloudflare Worker 至 2.5，再重新同步。')
 state('已同步 '+new Date().toLocaleString('zh-TW',{timeZone:'Asia/Taipei',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}))
 say('已同步 '+Object.keys(days).length+' 個晚間提醒日、'+Object.keys(slots).length+' 個提前提醒時段（含今天已過時段）。')
}
async function act(id){
 if(busy){if(id==='psync')pending=true;return}
 busy=true;say('處理中…')
 try{
 if(id==='plink'){
 if(!navigator.standalone&&!matchMedia('(display-mode: standalone)').matches)throw Error('請從 iPhone 主畫面開啟日曆。')
 if(!('Notification' in window)||!('PushManager' in window))throw Error('此裝置不支援推播')
 const url=el('purl').value.trim().replace(/\/$/,'')
 const secret=el('psecret').value.trim()
 if(!/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(url)||secret.length<24)throw Error('請檢查 Worker 網址及專用密碼')
 draft={url,secret};draft.key=(await api('key',{},draft)).key
 el('pon').disabled=false;say('連線成功，請按第 2 步並允許通知。')
 }else if(id==='pon'){
 if(await Notification.requestPermission()!=='granted')throw Error('請在 iPhone 設定中允許 Alina 通知')
 const pm=(await registration()).pushManager
 const key=Uint8Array.from(atob(draft.key.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 const old=await pm.getSubscription()
 if(old&&String(new Uint8Array(old.options.applicationServerKey))!==String(key))await old.unsubscribe()
 await pm.subscribe({userVisibleOnly:true,applicationServerKey:key})
 localStorage.alinaPush=JSON.stringify(draft);el('psecret').value='';display();await sync()
 }else if(id==='ptest'){
 const sub=await (await registration()).pushManager.getSubscription()
 const {status}=await api('test',{sub})
 say(status>=200&&status<300?'Apple 已受理，請查看通知中心。':'Apple 回覆 '+status+'，請檢查訂閱。')
 }else if(id==='poff'){
 await api('stop')
 const sub=await (await registration()).pushManager.getSubscription()
 if(sub)await sub.unsubscribe()
 delete localStorage.alinaPush;delete localStorage.alinaState;refreshNative();el('pon').disabled=true;display();say('已停用並清除排程。')
 }else if(saved())await sync()
 }catch(e){if(saved()&&id!=='ptest')state('未同步，請重試');say(e instanceof TypeError?'連線失敗，請確認網址與網路。':e.message)}
 finally{busy=false;if(pending){pending=false;window.queuePush()}}
}
for(const btn of panel.querySelectorAll('button'))btn.onclick=()=>act(btn.id)
el('purl').oninput=el('psecret').oninput=()=>el('pon').disabled=true
window.queuePush=()=>{if(!saved())return;state('等待同步');clearTimeout(timer);timer=setTimeout(()=>act('psync'),1700)}
display()
addEventListener('online',window.queuePush)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&saved()&&localStorage.alinaState==='等待同步'){clearTimeout(timer);act('psync')}})
if(saved())window.queuePush()
})()
