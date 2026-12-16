let missed=initial.missed,editing,sourceId,pending
function limit(s){
let d=dt(s),last=new Date(d.getFullYear(),d.getMonth()+4,0)
last.setDate(Math.min(last.getDate(),d.getDate()));return key(last)}
const left=r=>Math.round((dt(r.due)-dt(now()))/86400000),statusOf=r=>r.actual?'已補完':left(r)<0?'已逾期':r.plan?'已排定':'待安排',nameOf=r=>[r.kid,r.course].filter(Boolean).join(' '),sorted=()=>[...missed].sort((a,b)=>Number(!!a.actual)-Number(!!b.actual)||a.due.localeCompare(b.due))
function countdown(r){let n=left(r);return r.actual?'已補完':n<0?'逾期 '+(-n)+' 天':!n?'今天截止':'剩 '+n+' 天'}
function summaryLessons(){
let todo=sorted().filter(r=>!r.actual),soon=todo.filter(r=>left(r)>=0&&left(r)<=7),late=todo.filter(r=>left(r)<0),past=todo.filter(r=>r.plan&&r.plan<now()&&left(r)>=0)
overview.textContent='待安排 '+todo.filter(r=>!r.plan&&left(r)>=0).length+' · 已排定 '+todo.filter(r=>r.plan&&left(r)>=0).length
let lines=[soon.length?nameOf(soon[0])+' '+countdown(soon[0])+'（7 天內到期 '+soon.length+' 堂）':'',late.length?'已逾期 '+late.length+' 堂':'',past.length?'待確認補完 '+past.length+' 堂':''].filter(Boolean)
urgent.hidden=!lines.length;urgent.textContent='🔔 '+lines.join(' · ')}
function lessonEvents(){
return missed.flatMap(r=>{
let ev=(date,title,time='')=>({date,title:title+' · '+nameOf(r),lesson:r,cat:'🏊 補課管理',time})
return [ev(r.date,'請假'),...(r.actual?[ev(r.actual,'已補完')]:[ev(r.due,'補課截止'),...(r.plan?[ev(r.plan,'預約補課',r.time)]:[])])]})}
function manage(request){
pending=request;filterBy.selectedIndex=0;listLessons();if(!ledger.open)ledger.showModal()}
filterBy.onchange=listLessons
function listLessons(){
let list=sorted(),num=s=>list.filter(r=>statusOf(r)==s).length
counts.textContent=pending?'請點選這次要補的原請假記錄，再確認日期。':'共 '+list.length+' 堂 · '+['待安排','已排定','已補完','已逾期'].map(s=>s+' '+num(s)).join(' · ')
lessons.replaceChildren()
for(let r of list){
if(pending&&r.actual||filterBy.selectedIndex&&statusOf(r)!=filterBy.value)continue
let b=document.createElement('button'),h=document.createElement('b'),info=document.createElement('small')
h.textContent=nameOf(r)+'　'+statusOf(r);info.textContent='缺課 '+r.date+'　截止 '+r.due+'\n'+(r.plan?'預約 '+r.plan+' '+r.time+'\n':'')+(r.actual?'補完 '+r.actual+(r.actual>r.due?'（超過期限）':''):countdown(r)+(r.plan&&r.plan<now()?' · 請確認是否補完':''))
if(!r.actual&&left(r)<=7)b.className='warn'
b.append(h,info);b.onclick=()=>lessonForm(r,pending||{});lessons.append(b)}
if(!lessons.children.length)lessons.textContent='目前沒有符合的記錄。'}
function changeStage(){
let n=stage.selectedIndex;document.getElementById('lessonHourBox').hidden=n!==1;planWrap.hidden=clockWrap.hidden=n!=1;actualWrap.hidden=n!=2;actual.required=n==2;planDate.required=n==1;planDate.disabled=n!=1;actual.disabled=n!=2;actual.max=now();planDate.min=actual.min=miss.value;planDate.max=due.value;due.min=miss.value
if(n==2&&!actual.value)actual.value=now()}
stage.onchange=due.onchange=changeStage
miss.onchange=()=>{if(miss.value)due.value=limit(miss.value);changeStage()}
function lessonForm(r,p={}){
document.getElementById('lessonHour').checked=r?.hourBefore!==false;editing=r;sourceId=r?.source||p.source;lessonHeading.textContent=r?'管理補課':'登記請假'
kid.value=r?.kid||p.kid||'';subject.value=r?.course||p.course||'';miss.value=r?.date||p.date||now();due.value=r?.due||limit(miss.value)
stage.selectedIndex=p.mode||(r?.actual?2:r?.plan?1:0)
planDate.value=p.mode==1?p.target||'':r?.plan||'';planTime.value=p.mode==1?p.time||'':r?.time||'';actual.value=p.mode==2?p.target||'':r?.actual||''
changeStage();if(p.mode==2&&!p.target)actual.value=''
kids.replaceChildren(...[...new Set(missed.map(y=>y.kid).filter(Boolean))].map(k=>new Option(k,k)))
lessonError.textContent=p.mode?'請確認原缺課日及補課日期。':''
removeLesson.hidden=!r;
if(!lessonBox.open)lessonBox.showModal();lessonBox.scrollTop=0}
function writeLessons(next){
missed=next;persist();lessonBox.close();ledger.close();phrase.value='';phrase.oninput();draw();return true}
removeLesson.onclick=()=>{if(confirm('刪除這筆請假及補課記錄？'))writeLessons(missed.filter(r=>r!==editing))}
makeupForm.onsubmit=e=>{
e.preventDefault()
let n=stage.selectedIndex,r={id:editing?.id||uid(),source:sourceId,hourBefore:document.getElementById('lessonHour').checked,kid:kid.value.trim(),course:subject.value.trim(),date:miss.value,due:due.value,plan:n==1?planDate.value:n==2?editing?.plan||'':'',time:n==1?planTime.value:n==2?editing?.time||'':'',actual:n==2?actual.value:''}
if(n==1&&r.plan<now()){lessonError.textContent='預約日期已過，請改選已補完或未來日期。';return}
if(!r.course){lessonError.textContent='請填課程名稱';return}
let list=missed.filter(x=>x!==editing)
if(list.some(x=>x.date==r.date&&x.kid==r.kid&&x.course==r.course)){lessonError.textContent='已有同日同名課程，請編輯原記錄，或在名稱加上時段。';return}
if(!writeLessons([...list,r]))return
receiptText.textContent=nameOf(r)+(r.actual?' 已補完，已更新記錄。':' · 截止 '+r.due+'，'+countdown(r)+(r.plan?' · 預約 '+r.plan+' '+r.time:'')+'。啟用推播後，到期前 7 天及 1 天提醒。')
receipt.showModal()}
function lessonSpeech(text){
let s=text.replace(/前天/g,add(now(),-2).replace(/-/g,'/')+'日').replace(/昨天/g,add(now(),-1).replace(/-/g,'/')+'日').replace(/(\d{4})\//g,'$1年')
let p=parse(s,now()),child=s.match(/哥哥|妹妹|姊姊|姐姐|弟弟|女兒|兒子/)?.[0]||'',course=s.match(/游泳|體操|鋼琴|英文|舞蹈|籃球/)?.[0]
if(/請假|缺課/.test(s)&&!/補完|補課/.test(s)){
let d=p.date;if(d>now()&&!/下|明天|後天|\d{4}年/.test(s)&&d.slice(0,4)>now().slice(0,4))d=now().slice(0,4)+d.slice(4)
return lessonForm(null,{kid:child,course:course?course+'課':p.title.replace(child,'').replace(/請假|缺課/g,''),date:d||now()})}
let args={mode:/補完|補好了|已經補|已於|補課完成|補了/.test(s)?2:1,target:p.date,time:p.time}
if(args.mode==2&&args.target>now()&&!/下|明天|後天|\d{4}年/.test(s)&&args.target.slice(0,4)>now().slice(0,4))args.target=now().slice(0,4)+args.target.slice(4)
let matches=missed.filter(r=>!r.actual&&(!child||r.kid==child)&&(!course||r.course.includes(course)))
if(matches.length==1)lessonForm(matches[0],args);else manage(args)}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw()})
let running=0
function clearImage(){running++;if(schoolPic.src)URL.revokeObjectURL(schoolPic.src);schoolPic.removeAttribute('src');raw.value='';progressText.textContent='';choices.replaceChildren()}
scanBox.onclose=()=>{clearImage();photo.value=''}
photo.onchange=async()=>{
let f=photo.files[0];if(!f)return;clearImage();let ticket=running
try{
progressText.textContent='正在讀取…'
schoolPic.src=URL.createObjectURL(f);await schoolPic.decode();if(ticket!=running)return
progressText.textContent="請對照照片輸入或貼上文字，再擷取日期。"
}catch{progressText.textContent='讀取失敗，可貼上文字。'}}
function findSchool(input){
let s=input.normalize('NFKC').replace(/[ \t　]/g,'').replace(/民國/g,'').replace(/[○〇]/g,'0')
let title=s.match(/(?:活動名稱|活動主題|主題|活動內容)[:：]?([^\n]+)/)?.[1]||s.split('\n').find(v=>/運動會|校外教學|親子|成果展|園遊會|畢業|參觀|說明會|比賽/.test(v))||s.split('\n')[0]
let matches=[...s.matchAll(/(?:(\d{3,4})[年./-])?(\d{1,2})[月./-](\d{1,2})[日號]?/g)],results=[],year
for(let [i,m] of matches.entries()){
let [,y,mo,d]=m;if(y)year=+y<1000?+y+1911:+y
let date=(year||now().slice(0,4))+'-'+pad(mo)+'-'+pad(d)
if(!isFinite(dt(date))||key(dt(date))!==date)continue
let line=s.slice(s.lastIndexOf('\n',m.index)+1,m.index)+s.slice(m.index,matches[i+1]?.index).split('\n')[0]
let part=s.slice(m.index+m[0].length,matches[i+1]?.index).split('\n').slice(0,2).join('').replace(/[(（][^)]{1,4}[)）]/,'')
let time=parse(part,now()).time
let label=title.replace(m[0],'').replace(/通知單|通知書/g,'').slice(0,90)
results.push({date,time,label,line})}
return results}
raw.oninput=()=>choices.replaceChildren()
extract.onclick=()=>{
choices.replaceChildren();let found=findSchool(raw.value)
progressText.textContent=found.length?'請核對原文，選擇日期。沒有年份時先用今年。':'找不到日期，請修正文字或手動填寫。'
for(let x of [...found,{label:raw.value.split('\n')[0]||'',line:'手動填寫'}]){
let b=document.createElement('button');b.textContent=x.date?x.date+' '+x.time+'\n'+x.line:x.line
b.onclick=()=>{phrase.value='';phrase.oninput();openEdit();titleIn.value=x.label;dateIn.value=x.date||'';timeIn.value=x.time||'';cat.selectedIndex=1;dateIn.oninput()}
choices.append(b)}}
