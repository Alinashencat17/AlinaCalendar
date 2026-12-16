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
function pick(d){sel=d;draw()}
function move(n){let d=dt(sel);d.setMonth(d.getMonth()+n,1);pick(key(d))}
function draw(all=false){
summaryLessons();let rows=[...data,...lessonEvents()];let d=dt(sel),m=d.getMonth()+1,first=sel.slice(0,8)+'01'
month.textContent=d.getFullYear()+' 年 '+m+' 月'
grid.innerHTML=[...week].map(w=>'<small>'+w+'</small>').join('')+'<span></span>'.repeat(dt(first).getDay())
for(let i=1;i<=new Date(d.getFullYear(),m,0).getDate();i++){
let k=first.slice(0,8)+pad(i),b=document.createElement('button');b.textContent=i;b.className=(k==sel?'active ':k==now()?'today ':'')+(rows.some(x=>occurs(x,k))?'busy':'')+(cycles.some(c=>k>=c.start&&k<=(c.end||now()))?' period':'');b.onclick=()=>pick(k);grid.append(b)}
day.textContent=all?'全部行程':m+'月'+d.getDate()+'日（'+week[d.getDay()]+'）'
items.replaceChildren()
for(let x of rows.filter(x=>all||occurs(x,sel)).sort((a,b)=>((all?a.date:'')+a.time).localeCompare((all?b.date:'')+b.time))){
let b=document.createElement('button');b.textContent=(all?x.date+' ':'')+x.time+'　'+x.title;b.append(document.createElement('br'));let sm=document.createElement('small');sm.textContent=x.cat.replace('🍑','🐾')+(x.weekly?' · 每週'+week[dt(x.date).getDay()]+(x.until?' 至 '+x.until:''):'');b.append(sm);b.onclick=()=>x.lesson?lessonForm(x.lesson):openEdit(x,all?x.date:sel);items.append(b)}
if(!items.children.length)items.innerHTML='<p>還沒有行程，留點時間給自己 ♡</p>'
let b=document.createElement('button');b.textContent='＋ 新增行程';b.onclick=()=>openEdit();items.append(b)}
function msg(x){return '前一天晚上 8 點彙整，過時不補發。請確認首頁同步狀態。'}
function openEdit(x,occ){
if(!x&&/請假|缺課|補課|補完/.test(phrase.value)){lessonSpeech(phrase.value);return}
leaveBtn.hidden=!x;leaveBtn.onclick=()=>{edit.close();lessonForm(null,{course:x.title,date:occ||x.date,source:x.id})}

if(!x&&/生理期|月經|大姨媽/.test(phrase.value)){periodForm(null,/結束|走了|停了|完了/.test(phrase.value)?'end':'start');return}
current=x;let p=x||parse(phrase.value,now());repeatIn.value=p.weekly?'yes':'no';untilIn.value=p.until||'';titleIn.value=p.title;dateIn.value=p.date||(phrase.value?'':sel);timeIn.value=p.time;cat.selectedIndex=/小孩|小朋友|哥哥|妹妹|弟弟|姊姊|姐姐|兒子|女兒|學校/.test(p.title)?1:0;if(x)cat.value=x.cat.replace("🍑","🐾");actions.hidden=!x;dateIn.oninput();edit.showModal()}
repeatIn.onchange=untilIn.oninput=dateIn.oninput=()=>{weeklyBox.hidden=repeatIn.value!='yes';untilIn.disabled=weeklyBox.hidden;untilIn.min=dateIn.value;document.getElementById('when').textContent=dateIn.value?msg({date:dateIn.value,weekly:!weeklyBox.hidden,until:untilIn.value}):'請確認活動日期和時間。'}
function save(list){try{data=list;persist();return true}catch{alert('無法儲存，請確認手機儲存空間。')}}
entry.onsubmit=e=>{e.preventDefault();if(!titleIn.value.trim())return alert('請填活動名稱');let x={id:current?.id||uid(),title:titleIn.value.trim(),date:dateIn.value,time:timeIn.value,weekly:repeatIn.value=="yes",until:untilIn.value,cat:cat.value};if(!save([...data.filter(y=>y.id!=x.id),x]))return;current=x;edit.close();if(scanBox.open)scanBox.close();pick(x.date);phrase.value='';phrase.oninput();notice.textContent=msg(x);done.showModal()}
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
