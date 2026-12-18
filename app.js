const pad=n=>String(n).padStart(2,'0'), key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),now=()=>new Date(Date.now()+28800000).toISOString().slice(0,10),dt=s=>new Date(s+'T12:00'),add=(s,n)=>{let d=dt(s);d.setDate(d.getDate()+n);return key(d)},week='日一二三四五六'
function parse(s,base){
let weekly=/每(個)?(週|周|星期|禮拜)/.test(s);s=s.replace(/每個?/,"");let date='',time=''
s=s.normalize('NFKC').replace(/明晚/g,'明天晚上').replace(/明早/g,'明天早上').replace(/今晚/g,'今天晚上').replace(/下個星期|下個禮拜/g,'下週').replace(/[ ，。！？,]/g,'').replace(/禮拜|星期|週/g,'周').replace(/周([日天一二三四五六])/g,(_,w)=>'周'+(w=='天'?0:week.indexOf(w))).replace(/[零〇一二兩三四五六七八九十]+(?=月|日|號|點|時|分)/g,v=>{
let num=c=>'零一二三四五六七八九'.indexOf(c),[a,b]=v.replace(/兩/g,'二').replace(/〇/g,'零').split('十');return b===undefined?[...a].map(num).join(''):(a?num(a):1)*10+(b?num(b):0)})
s=s.replace(/(?:(\d{4})年)?(\d{1,2})[月/](\d{1,2})[日號]?|今天|明天|後天|大後天|(下下|下|這|本)?周([0-6])/,(v,y,m,d,f,w)=>{
if(m){date=(y||base.slice(0,4))+'-'+pad(m)+'-'+pad(d);if(!y&&date<base)date=(+base.slice(0,4)+1)+date.slice(4);if(!isFinite(dt(date))||key(dt(date))!=date)date=''}
else if(w!=null){let n=(+w+6)%7-(dt(base).getDay()+6)%7;date=add(base,n+(f?f.startsWith('下')?7*f.length:0:n<0?7:0))}
else date=add(base,['今天','明天','後天','大後天'].indexOf(v));return ''})
s=s.replace(/(凌晨|早上|上午|中午|下午|晚上|晚間|傍晚)?(\d{1,2})(?:點鐘?|時|:)(半|一刻|三刻|\d{1,2}分?)?/,(v,p='',h,m='0')=>{
h=+h;if(/下午|晚上|晚間|傍晚/.test(p)&&h<12||p=='中午'&&h<6)h+=12;if(/凌晨|上午/.test(p)&&h==12)h=0
m=({半:30,一刻:15,三刻:45})[m]??parseInt(m);if(h<24&&m<60)time=pad(h)+':'+pad(m);return ''})
if(weekly&&date&&time&&date+time<base+new Date(Date.now()+28800000).toISOString().slice(11,16))date=add(date,7);return {weekly,date,time,title:s.replace(/^(請)?(幫我記一下|幫我記下|幫我新增|提醒我|我要|要)/,'')}
}
const alarm=x=>Date.parse(add(x.date,-1)+'T20:00:00+08:00'), stamp=t=>new Date(t).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
let data=initial.data,sel=now(),current
const homeUI=id=>document.getElementById(id)
const readKey='alina-read-v27'
let seen=new Map(),expanded=false,showAll=false,lastDate=now(),lastWindow='',cacheWrite=Promise.resolve()
try{seen=new Map(JSON.parse(localStorage.getItem(readKey)||'[]'))}catch{}
function entryKey(x,date){
 return JSON.stringify([date,x.id||x.lesson?.id||'',x.time,x.title,x.cat])
}
function mark(entries){
 for(const {x,date} of entries)seen.set(entryKey(x,date),date)
 for(const [k,date] of seen)if(date<now())seen.delete(k)
 try{localStorage.setItem(readKey,JSON.stringify([...seen]))}catch{}
}
function windowDays(){
 const t=now()
 return new Date(Date.now()+28800000).getUTCHours()>=20?[t,add(t,1)]:[t]
}
function rowOrder(a,b){return a.date.localeCompare(b.date)||(a.x.time||'99').localeCompare(b.x.time||'99')}
function calendarRows(rows,date){
 return rows.filter(x=>occurs(x,date)).map(x=>({x,date})).sort(rowOrder)
}
function nextDate(x,today){
 let d=x.date
 if(!x.weekly)return d>=today&&occurs(x,d)?d:null
 if(d<today)d=add(d,7*Math.ceil((Date.parse(today)-Date.parse(d))/604800000))
 for(let tries=0;tries<=missed.length;tries++,d=add(d,7)){
  if(x.until&&d>x.until)return null
  if(occurs(x,d))return d
 }
 return null
}
function visit(row){
 mark([row]);draw(showAll)
 const {x,date}=row
 if(x.lesson)lessonForm(x.lesson)
 else openEdit(x,date)
}
function unread(row){return !seen.has(entryKey(row.x,row.date))}
function agendaButton(row,showDate=false){
 const {x,date}=row,b=document.createElement('button')
 b.className='agendaEntry'
 const clock=document.createElement('span'),name=document.createElement('span')
 clock.textContent=x.time||"—"
 name.textContent=(showDate?date.slice(5).replace('-','/')+'　':'')+x.title
 b.append(clock,name)
 if(unread(row)){
  const dot=document.createElement('i');dot.setAttribute('aria-label','未讀');b.append(dot)
 }
 b.onclick=()=>visit(row)
 return b
}
function updateBadge(n,rows,today){
 try{
  const op=n?navigator.setAppBadge?.(n):navigator.clearAppBadge?.()
  op?.catch(()=>{})
 }catch{}
 if(!window.caches)return
 // Store only daily totals in the service worker's cache. No names or read IDs.
 const totals={},end=add(today,366)
 for(const x of rows){
  let d=nextDate(x,today)
  if(!d)continue
  for(;d<=end&&(!x.weekly||!x.until||d<=x.until);d=add(d,7)){
   if(occurs(x,d)&&unread({x,date:d}))totals[d]=(totals[d]||0)+1
   if(!x.weekly)break
  }
 }
 const body=JSON.stringify({today,end,totals})
 cacheWrite=cacheWrite.then(async()=>{
  const c=await caches.open('alina-badge-v1')
  await c.put(new URL('./__alina_badge',location.href),new Response(body))
 }).catch(()=>{})
}
function showHome(rows){
 const days=windowDays(),today=days[0],list=calendarRows(rows,today)
 const scope=days.length===1?list:list.concat(calendarRows(rows,days[1]))
 const pending=scope.filter(unread),badge=homeUI('agendaBadge'),more=homeUI('moreToday')
 lastWindow=days.join()
 homeUI('agendaDate').textContent=Number(today.slice(5,7))+' 月 '+Number(today.slice(-2))+' 日（'+week[dt(today).getDay()]+'）'
 homeUI('todayCount').textContent=list.length+' 筆'
 badge.hidden=!pending.length;badge.textContent=pending.length
 homeUI('unreadOpen').setAttribute('aria-label','查看未讀行程，'+pending.length+' 筆')
 const box=homeUI('agendaToday')
 box.replaceChildren(...list.slice(0,expanded?undefined:2).map(r=>agendaButton(r)))
 if(!list.length)box.textContent='今天沒有行程，留點時間給自己 ♡'
 more.hidden=list.length<=2
 more.textContent=expanded?'收合　⌃':'還有 '+(list.length-2)+' 筆　⌄'
 more.setAttribute('aria-expanded',String(expanded))
 more.onclick=()=>{expanded=!expanded;showHome(rows)}
 const inbox=homeUI('unreadDialog')
 homeUI('unreadOpen').onclick=()=>{inbox.showModal();inbox.scrollTop=0}
 homeUI('unreadScope').textContent=days.length===1?'今天的未讀行程，晚上 8 點後也會列出明天。':'今天和明天的未讀行程'
 const unreadBox=homeUI('unreadList')
 unreadBox.replaceChildren(...pending.map(r=>{
  const b=agendaButton(r,true);b.onclick=()=>{inbox.close();visit(r)};return b
 }))
 if(!pending.length)unreadBox.textContent='都讀完了！'
 homeUI('markAll').disabled=!pending.length
 homeUI('markAll').onclick=()=>{mark(pending);inbox.close();draw(showAll)}
 updateBadge(pending.length,rows,today)
}
function updateDay(){
 if(now()!==lastDate){
  lastDate=now();expanded=false;pick(lastDate)
 }else if(lastWindow!==windowDays().join())draw(showAll)
}
setInterval(updateDay,30000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateDay()})
window.addEventListener('pageshow',updateDay)
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden){
  expanded=false
  draw(showAll)
 }
})

function pick(d){sel=d;draw(false)}
function move(n){let d=dt(sel);d.setMonth(d.getMonth()+n,1);pick(key(d))}
function draw(all=showAll){
showAll=all
summaryLessons();let rows=[...data,...lessonEvents()];let d=dt(sel),m=d.getMonth()+1,first=sel.slice(0,8)+'01'
month.textContent=d.getFullYear()+' 年 '+m+' 月'
grid.innerHTML=[...week].map(w=>'<small>'+w+'</small>').join('')+'<span></span>'.repeat(dt(first).getDay())
for(let i=1;i<=new Date(d.getFullYear(),m,0).getDate();i++){
let k=first.slice(0,8)+pad(i),b=document.createElement('button');b.textContent=i;b.className=(k==sel?'active ':k==now()?'today ':'')+(rows.some(x=>occurs(x,k))?'busy':'')+(cycles.some(c=>k>=c.start&&k<=(c.end||now()))?' period':'');b.onclick=()=>pick(k);grid.append(b)}
day.textContent=all?'全部行程':m+'月'+d.getDate()+'日（'+week[d.getDay()]+'）'
if(homeUI("topAgenda"))showHome(rows)
items.replaceChildren()
const visible=all?rows.map(x=>({x,date:nextDate(x,now())})).filter(r=>r.date).sort(rowOrder):calendarRows(rows,sel)
for(const row of visible){
 const {x,date}=row,b=document.createElement('button')
 b.textContent=(all?date+' ':'')+(x.time||'')+'　'+x.title
 b.append(document.createElement('br'))
 const sm=document.createElement('small')
 sm.textContent=(unread(row)&&windowDays().includes(date)?'🔴 未讀 · ':'')+(x.hourBefore===false?'僅前晚摘要 · ':'')+x.cat.replace('🍑','🐾')+(x.weekly?' · 每週'+week[dt(date).getDay()]+(x.until?' 至 '+x.until:''):'')
 b.append(sm);b.onclick=()=>visit(row);items.append(b)
}
if(homeUI("allInfo"))homeUI("allInfo").hidden=!all
if(!items.children.length)items.innerHTML='<p>還沒有行程，留點時間給自己 ♡</p>'
let b=document.createElement('button');b.textContent='＋ 新增行程';b.onclick=()=>openEdit();items.append(b)}
function msg(x){return (x.weekly?'這項設定套用到每週的這堂課。':'')+'前晚 8 點摘要會保留。'+(x.hourBefore===false?'已關閉提前 1 小時提醒。':'另於開始前 1 小時提醒。')+'請確認推播已啟用並完成同步。'}
function openEdit(x,occ){
if(!x&&/請假|缺課|補課|補完/.test(phrase.value)){lessonSpeech(phrase.value);return}
leaveBtn.hidden=!x;leaveBtn.onclick=()=>{edit.close();lessonForm(null,{course:x.title,date:occ||x.date,source:x.id})}

if(!x&&/生理期|月經|大姨媽/.test(phrase.value)){periodForm(null,/結束|走了|停了|完了/.test(phrase.value)?'end':'start');return}
if(!x&&phrase.value.trim()&&previewMany())return
document.getElementById('eventHour').checked=x?.hourBefore!==false;current=x;let p=x||parse(phrase.value,now());repeatIn.value=p.weekly?'yes':'no';untilIn.value=p.until||'';titleIn.value=p.title;dateIn.value=p.date||(phrase.value?'':sel);timeIn.value=p.time;cat.selectedIndex=/小孩|小朋友|哥哥|妹妹|弟弟|姊姊|姐姐|兒子|女兒|學校/.test(p.title)?1:0;if(x)cat.value=x.cat.replace("🍑","🐾");actions.hidden=!x;dateIn.oninput();edit.showModal()}
document.getElementById('eventHour').onchange=repeatIn.onchange=untilIn.oninput=dateIn.oninput=()=>{weeklyBox.hidden=repeatIn.value!='yes';untilIn.disabled=weeklyBox.hidden;untilIn.min=dateIn.value;document.getElementById('when').textContent=dateIn.value?msg({hourBefore:document.getElementById("eventHour").checked,date:dateIn.value,weekly:!weeklyBox.hidden,until:untilIn.value}):'請確認活動日期和時間。'}
function save(list){const old=data;try{data=list;persist();return true}catch{data=old;alert('無法儲存，請確認手機儲存空間。')}}
entry.onsubmit=e=>{e.preventDefault();if(!titleIn.value.trim())return alert('請填活動名稱');let x={id:current?.id||uid(),hourBefore:document.getElementById('eventHour').checked,title:titleIn.value.trim(),date:dateIn.value,time:timeIn.value,weekly:repeatIn.value=="yes",until:untilIn.value,cat:cat.value};if(!save([...data.filter(y=>y.id!=x.id),x]))return;current=x;edit.close();if(scanBox.open)scanBox.close();pick(x.date);phrase.value='';phrase.oninput();notice.textContent=msg(x);done.showModal()}
function removeIt(){if(confirm('確定刪除這筆行程（每週課程將整組刪除）？')&&save(data.filter(x=>x.id!=current.id))){edit.close();draw()}}
let mic=voice.innerHTML
phrase.oninput=()=>{voice.innerHTML=phrase.value.trim()?'確認行程':mic;hint.textContent=''}
voice.onclick=()=>{if(listening){send('stop');return}if(phrase.value.trim())return openEdit();send('voice')}
function occurs(x,k){return !missed.some(r=>r.source===x.id&&r.date===k)&&(k==x.date||!!(x.weekly&&k>x.date&&(!x.until||k<=x.until)&&dt(k).getDay()==dt(x.date).getDay()))}
function nextAlarm(x){
if(!x.weekly||alarm(x)>Date.now())return x
let date=add(x.date,7*(1+Math.floor((Date.now()-alarm(x))/604800000)))
return x.until&&date>x.until?x:{...x,date}}
let cycles=initial.cycles,record
function refreshLog(){
let c=cycles.find(y=>!y.end)
logBtn.textContent=c?'🌷 生理期進行中 · 記錄結束':'🌷 生理期記錄'
legend.textContent=cycles.length?'粉色底線為生理期，橘點為活動':''
}
function periodForm(c,mode){
let active=cycles.find(y=>!y.end)
record=c||(mode=='new'?null:active)
fromIn.max=toIn.max=now()
fromIn.value=record?.start||now()
toIn.value=record?.end||(mode=='end'&&active?now():'')
finish.hidden=!record||!!record.end;erase.hidden=!record
logSave.textContent=record?'儲存記錄':'儲存開始日期'
err.textContent=mode=='end'&&!active?'還沒有進行中的記錄，請補填開始及結束日期。':mode=='start'&&active?'已有進行中的記錄，請確認開始日期。':''
if(mode=='end'&&!active){fromIn.value='';toIn.value=now()}
records.replaceChildren()
for(let y of cycles){let b=document.createElement('button');b.textContent=y.start+' ～ '+(y.end||'進行中');b.onclick=()=>periodForm(y);records.append(b)}
if(!cycles.length)records.textContent='還沒有記錄'
if(!periodDlg.open)periodDlg.showModal()
}
function storeCycles(list){

cycles=list;persist();periodDlg.close();phrase.value='';phrase.oninput();refreshLog();draw()}
periodEntry.onsubmit=e=>{
e.preventDefault()
let start=fromIn.value,end=toIn.value,list=cycles.filter(y=>y!==record)
if(end&&end<start){err.textContent='結束日期不能早於開始日期。';return}
if(list.some(y=>start<=(y.end||now())&&y.start<=(end||now()))){err.textContent='與其他記錄重疊，請確認日期。';return}
storeCycles([...list,{start,end}].sort((a,b)=>b.start.localeCompare(a.start)))}
finish.onclick=()=>{toIn.value=now();periodEntry.requestSubmit()}
erase.onclick=()=>{if(confirm('確定刪除這筆生理期記錄？'))storeCycles(cycles.filter(y=>y!==record))}
refreshLog();draw()

// Alina 2.4.1. Only the draft is new. Each saved event retains the v1 schema.
function manyEvents(input,base){
 const number=v=>{
  const digits=v.replace(/[零〇一二兩三四五六七八九]/g,x=>'零一二三四五六七八九'.indexOf(x==='兩'?'二':x==='〇'?'零':x))
  const [a,b]=digits.split('十')
  return b===undefined?digits:String(10*Number(a||1)+Number(b||0))
 }
 const rawText=input.normalize('NFKC').replace(/\s*\n+\s*/g,',').replace(/\s+/g,'')
  .replace(/星期|禮拜|周/g,'週').replace(/(下下|下|每|這)個週/g,'$1週')
  .replace(/明晚/g,'明天晚上').replace(/明早/g,'明天早上').replace(/今晚/g,'今天晚上')
  .replace(/^(請)?(幫我記一下|幫我記下|幫我新增|提醒我|我要|要)/,'')
 const s=rawText.replace(/[零〇一二兩三四五六七八九十]+(?=年|月|日|號|點|時|分|[、,與和跟到至])/g,(v,i,str)=>str[i-1]==='週'?v:number(v))
 const sep=/^(?:以及|還有|和|與|跟|及|加上|[、,;。&]|到|至|~|-)+/
 const clock=/(?:凌晨|早上|上午|中午|下午|晚上|晚間|傍晚)?[0-9零〇一二兩三四五六七八九十]{1,3}(?:點鐘?|時|:)(?:半|一刻|三刻|[0-9零〇一二兩三四五六七八九十]{1,3}分?)?/g
 const clean=t=>t.replace(sep,'').replace(/(?:然後|還有|以及|[、,;。與和跟及])+$/,'').replace(/^都有|^有(?=.{2})/,'')
 const dates=[],out=[]
 let prefix='',rest=s,kind=''
 const full=/(?:(?:\d{4}年)?\d{1,2}[月/]\d{1,2}[日號]?|大後天|今天|明天|後天|(?:下下|下|這|本|每)?週[日天一二三四五六0-6])/
 const first=s.search(full)
 if(first<0)return []
 prefix=s.slice(0,first);rest=s.slice(first)
 let context='',monthly='',weekly=false
 for(;;){
  const prev=dates.at(-1),link=prev?(rest.match(sep)?.[0]||''):''
  const range=/到|至|~|-/.test(link)
  let tail=rest.slice(link.length)
  let token=tail.match(new RegExp('^'+full.source))?.[0],value=token
  if(!token&&prev&&link&&kind==='date'){
   token=tail.match(/^\d{1,2}(?![\d點時:月/])[日號]?/)?.[0]
   if(token)value=monthly+token
  }
  if(!token&&prev&&link&&kind==='week'){
   token=tail.match(/^[一二三四五六日天1-6](?![點時:])/)?.[0]
   if(token)value=context+'週'+token
  }
  if(!token)break
  if(value.includes('週')){
   kind='week';context=value.split('週')[0]||context;weekly=context==='每'
   value=context+'週'+value.slice(-1)
  }else{
   weekly=false
   const md=value.match(/^(?:(\d{4})年)?(\d{1,2})[月/]/)
   kind=md?'date':'relative'
   if(md)monthly=md[0]
  }
  let date=parse(value,base).date
  if(prev&&kind==='date'&&!/^\d{4}年/.test(value)&&date){
   const year=+prev.date.slice(0,4)+(prev.date.slice(5,7)==='12'&&date.slice(5,7)==='01'?1:0)
   date=year+date.slice(4)
  }
  if(!date||key(dt(date))!==date){
   if(!prev&&!rest.slice(token.length).match(sep))return []
   throw Error('有日期不存在，請檢查「'+token+'」。')
  }
  if(range){
   if(weekly||prev.weekly||date<prev.date)throw Error('請確認起訖日期順序，跨年時請寫明年份。')

   for(let d=add(prev.date,1);d<=date;d=add(d,1)){
    if(dates.length>=62)throw Error('一次最多 62 筆，請分段輸入。')
    dates.push({date:d,weekly:false})
   }
  }else dates.push({date,weekly})
  rest=tail.slice(token.length)
  if(dates.length>62)throw Error('一次最多 62 筆，請分批輸入。')
 }
 const times=Array.from(rest.matchAll(clock))
 if(dates.length===1&&times.length>1&&/到|至|~|-/.test(rest.slice(times[0].index+times[0][0].length,times[1].index)))return []
 if(dates.length<2&&times.length<2)return []
 const before=clean(prefix+rest.slice(0,times[0]?.index))
 const parts=times.map((m,i)=>{
  const time=parse(m[0],base).time
  const title=clean(rest.slice(m.index+m[0].length,times[i+1]?.index))
  return {time,title:title||before}
 })
 if(!parts.length)parts.push({time:'',title:before})
 if(parts.length>1&&dates.length>1)throw Error('同一組日期請共用一個時間。不同日期又不同時間時，請分次輸入。')
 // One activity shared by a list of times, e.g. 下午三點和晚上七點皮拉課.
 if(parts.length>1&&parts.filter(p=>p.title).length===1){
  const shared=parts.find(p=>p.title).title
  for(const p of parts)p.title=shared
 }
 if(parts.length>1&&parts.some(p=>!p.title||full.test(p.title)))throw Error('請在每個時間後加上活動名稱。不同日期和時間請分次輸入。')
 for(const d of dates)for(const part of parts){
  let date=d.date
  if(d.weekly&&date===base&&part.time&&part.time<new Date(Date.now()+28800000).toISOString().slice(11,16))date=add(date,7)
  out.push({...part,date,weekly:d.weekly})
 }
 if(out.length>62)throw Error('一次最多 62 筆，請分批輸入。')
 return out
}

phrase.placeholder='例如：12/22 和 12/24 晚上七點皮拉課'
const batch=document.createElement('dialog')
batch.id='multiReview'
batch.setAttribute('aria-labelledby','batchTitle')
batch.innerHTML=`<style>
#multiReview{padding:0;background:#fffaf8;max-height:90vh;max-height:90dvh;overflow:auto}
#multiReview nav,#multiReview footer{position:sticky;z-index:2;background:white;padding:12px 16px}
#multiReview nav{top:0;border-bottom:1px solid #f4deda}
#multiReview footer{bottom:0;border-top:1px solid #f4deda;padding-bottom:max(12px,env(safe-area-inset-bottom))}
#multiReview fieldset{margin:12px;padding:12px;background:white;border:1px solid #efdeda;border-radius:18px;min-width:0}
#multiReview label{margin:0;font-size:14px}
#multiReview input,#multiReview select{font-size:16px;padding:8px;display:block;min-width:0;max-width:100%}
#multiReview .two{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:8px}
#multiReview .row{color:#a13148;margin-bottom:6px}
#multiReview .row button{font-size:14px;padding:7px 11px}
#multiReview .intro{margin:12px 16px}
#multiReview .problem{color:#982e42;font-size:14px}
#multiReview .problem:empty{display:none}
#multiReview input{scroll-margin-block:90px}
</style><form><nav><h2 id=batchTitle>確認多筆行程</h2><button type=button aria-label="取消新增">✕</button></nav>
<div class=intro><p id=batchInfo></p><div class=row id=fillTime><label>統一開始時間（台灣）<input type=time></label><button class=soft type=button>套用全部</button></div></div>
<div id=batchRows></div><footer><div class=problem role=alert></div><button class=primary type=submit></button></footer></form>`
document.body.append(batch)
function previewMany(){
 let drafts
 try{drafts=manyEvents(phrase.value,now())}catch(e){hint.textContent=e.message;return true}
 if(drafts.length<2)return false
 const q=s=>batch.querySelector(s),box=q('#batchRows'),error=q('.problem'),form=q('form')
 box.replaceChildren();error.textContent=''
 const unTimed=drafts.some(x=>!x.time)
 q('#batchInfo').textContent='關閉個別提醒後仍保留前晚摘要。'+(unTimed?'沒聽到時間，請填寫開始時間，可一次套用全部。':'請核對日期和時間（台灣）。')+(drafts.some(x=>x.weekly)?'每個星期幾各自建立一組週期，可分開修改。':'每筆行程可分開修改或刪除。')
 q('#fillTime').hidden=!unTimed
 const common=q('#fillTime input');common.value=''
 q('#fillTime button').onclick=()=>{
  if(!common.value){error.textContent='請先選一個開始時間。';return}
  box.querySelectorAll('[name=clock]').forEach(el=>el.value=common.value);error.textContent=''
 }
 q('nav button').onclick=()=>batch.close()
 const refresh=()=>{
  const n=box.children.length
  if(!n){batch.close();return}
  q('button[type=submit]').textContent='全部儲存（'+n+' 筆）'
  Array.from(box.children).forEach((row,i)=>{
   const f=row.elements,d=f.day.value
   row.querySelector('strong').textContent=(i+1)+' / '+n+(d?'　'+(f.repeat.value==='yes'?'每週':'星期')+week[dt(d).getDay()]:'')
   f.end.min=d;f.end.disabled=f.repeat.value!=='yes';f.end.parentElement.hidden=f.end.disabled
  })
  error.textContent=''
 }
 for(const x of drafts){
  const row=document.createElement('fieldset')
  row.innerHTML=`<div class=row><strong></strong><button class=soft type=button>移除</button></div>
  <label>活動名稱<input name=eventName required maxlength=120></label>
  <div class=two><label>日期<input name=day type=date required></label><label>開始時間<input name=clock type=time required></label></div>
  <div class=two><label>分類<select name=category></select></label><label>重複<select name=repeat><option value=no>單次</option><option value=yes>每週</option></select></label></div>
  <label>重複至（可留空）<input type=date name=end></label><label class="hourChoice"><span>開始前 1 小時提醒</span><input type="checkbox" role="switch" name=hourBefore checked></label>`
  const f=row.elements
  f.eventName.value=x.title;f.day.value=x.date;f.clock.value=x.time
  f.category.innerHTML=cat.innerHTML
  f.category.selectedIndex=/小孩|小朋友|哥哥|妹妹|弟弟|姊姊|姐姐|兒子|女兒|學校/.test(x.title)?1:/全家/.test(x.title)?2:0
  f.repeat.value=x.weekly?'yes':'no'
  row.querySelector('button').onclick=()=>{row.remove();refresh()}
  box.append(row)
 }
 form.oninput=refresh;form.onchange=refresh
 form.onsubmit=e=>{
  e.preventDefault()
  if(!batch.open)return
  const list=[]
  for(const row of box.children){
   const f=row.elements,weekly=f.repeat.value==='yes'
   const x={id:uid(),hourBefore:f.hourBefore.checked,title:f.eventName.value.trim(),date:f.day.value,time:f.clock.value,weekly,until:weekly?f.end.value:'',cat:f.category.value}
   const issue=t=>{row.scrollIntoView({block:'center'});error.textContent='第 '+(list.length+1)+' 筆'+t}
   if(!x.title||x.title.length>120)return issue('請填 1 到 120 字的活動名稱。')
   if([...data,...list].some(y=>x.title===y.title&&x.time===y.time&&x.cat===y.cat&&occurs(y,x.date)))return issue('與已有行程重複，請修改或移除。')
   list.push(x)
  }
  if(!list.length||!save([...data,...list]))return
  batch.close();pick(list[0].date);phrase.value='';phrase.oninput()
  notice.textContent='已新增 '+list.length+' 筆行程，'+list.filter(x=>x.hourBefore).length+' 筆開啟提前 1 小時提醒。前晚摘要保留，請確認已同步。';done.showModal()
 }
 refresh();batch.showModal();batch.scrollTop=0
 return true
}
