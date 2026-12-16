const storageKey='alina-v1'
const initial=JSON.parse(localStorage.getItem(storageKey)||'null')||{version:1,data:[],missed:[],cycles:[]}
let listening=false
function uid(){return [...crypto.getRandomValues(new Uint8Array(16))].map(n=>n.toString(16).padStart(2,'0')).join('')}

function snapshot(){return {version:1,data,missed,cycles}}
function statusText(t){document.querySelectorAll('.status').forEach(e=>e.textContent=t)}
function persist(){
 try{localStorage.setItem(storageKey,JSON.stringify(snapshot()));refreshNative();window.queuePush?.()}
 catch(e){alert('儲存失敗，請先匯出備份。');throw e}
}
function refreshNative(){statusText(localStorage.alinaPush?'前晚摘要與個別提醒 · '+(localStorage.alinaState||'等待同步'):'背景提醒未啟用 · 點此設定')}
function send(kind,value){
 if(kind==='voice'){phrase.focus();hint.textContent='請點鍵盤上的麥克風，說完後按「確認行程」。'}
 if(kind==='backup'){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(value)],{type:'application/json'}));a.download='Alina-'+now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }
 if(kind==='import'){
 const f=document.createElement('input');f.type='file';f.accept='.json,application/json';f.onchange=async()=>{try{receive('import',JSON.parse(await f.files[0].text()))}catch{alert('請選擇 Alina JSON 備份。')}};f.click()
 }
}
function receive(kind,v){
 if(kind==='import'){
  try{
   const validDate=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&key(dt(d))===d
   const text=t=>typeof t==='string'&&t.length<=500
   if(v.version!==1||![v.data,v.missed,v.cycles].every(a=>Array.isArray(a)&&a.length<=10000)||
    !v.data.every(x=>(x.hourBefore===undefined||typeof x.hourBefore==="boolean")&&text(x.id)&&text(x.title)&&text(x.cat)&&validDate(x.date)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time)&&(!x.until||validDate(x.until)))||
    !v.missed.every(x=>(x.hourBefore===undefined||typeof x.hourBefore==="boolean")&&text(x.course)&&text(x.kid)&&validDate(x.date)&&validDate(x.due)&&(!x.actual||validDate(x.actual))&&(!x.plan||validDate(x.plan)))||
    !v.cycles.every(x=>validDate(x.start)&&(!x.end||validDate(x.end))))throw Error()
   if(confirm('以備份取代本機資料？共有 '+v.data.length+' 筆行程、'+v.missed.length+' 筆補課、'+v.cycles.length+' 筆生理期。')){
    data=v.data;missed=v.missed;cycles=v.cycles;persist();refreshLog();pick(now());help.close()
   }
  }catch{alert('無法讀取此備份，請使用 Alina 的 JSON 檔。')}
 }
}
