const $=i=>document.getElementById(i),q=s=>document.querySelector(s),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),name=s=>esc(s).toLowerCase().replace(/(^|[ .-])([а-яa-z])/g,(_,p,c)=>p+c.toUpperCase()),norm=s=>s.toUpperCase().replace(/МЕТРОСТАНЦИЯ|МЕТРОСТАНЦИЯТА|МЕТРО|[^А-ЯA-Z0-9]/g,'').replaceAll('М','M'),svg=d=>'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
const pin=svg('M12 22S4 14 4 9a8 8 0 1 1 16 0q0 5-8 13M12 6a3 3 0 1 0 .1 0'),icons={1:svg('M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M7 16V8l5 6 5-6v8'),3:svg('M5 19V5Q5 3 8 3h8q3 0 3 2v14zM5 12h14M8 16h1M15 16h1M7 19v2M17 19v2'),0:svg('M6 17V7h12v10zM6 13h12M9 7l4-5M8 2h9M9 17l-4 5M15 17l4 5M8 20h8')},colors={1:'#1958d8',0:'#9d45ba',3:'#00836e'},modes={1:'Метро',0:'Трамвай',3:'Автобус'},pad=n=>String(n).padStart(2,'0'),hh=t=>pad(Math.floor(t/3600)%24)+':'+pad(Math.floor(t/60)%60),stamp=t=>new Date(t*1000).toLocaleTimeString('bg-BG',{timeZone:'Europe/Sofia'}),km=d=>d<1000?Math.round(d)+' м':(d/1000).toFixed(1)+' км',late=d=>d==null?'Без прогноза':d>=60?'+'+Math.round(d/60)+' мин':d<=-60?Math.round(d/60)+' мин':'По разписание'
let map=L.map('map',{zoomControl:false,preferCanvas:true}).setView([42.696,23.324],15),tiles,vehicles=L.layerGroup().addTo(map),paths=L.layerGroup().addTo(map),pins=L.layerGroup().addTo(map),worker=new Worker('engine.js')
let token=0,S={},R={},V=[],alerts=[],mode=-1,filter='',page=0,points=[null,null],target=0,planning=false,results=[],active=0,chosen='',lastFit='',loaded=false,liveInfo={},selectedVehicle=''
const metro={M1:'#EB2227',M2:'#1C75BC',M3:'#39B54A',M4:'#FFDE17'},color=id=>metro[id]||colors[R[id].k],ink=id=>id==='M4'||id==='M3'?'#10251d':'white'
let pill=id=>R[id]?'<span class=pill style="background:'+color(id)+';color:'+ink(id)+'">'+icons[R[id].k]+esc(R[id].n)+'</span>':''
function theme(dark){document.body.classList.toggle('dark',dark);$('theme').innerHTML=svg(dark?'M12 7a5 5 0 1 0 .1 0M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2':'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z');if(tiles)tiles.remove();tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);try{localStorage.theme=dark?'dark':'light'}catch{}}
theme(localStorage.theme==='dark');$('theme').onclick=()=>theme(!document.body.classList.contains('dark'))
$('gps').innerHTML=svg('M12 4a8 8 0 1 0 .1 0M12 1v6M12 17v6M1 12h6M17 12h6');$('pa').innerHTML=$('pb').innerHTML=pin
$('plus').onclick=()=>map.zoomIn();$('minus').onclick=()=>map.zoomOut();$('home').onclick=()=>map.setView([42.696,23.324],13)
function tab(i){generation++;page=i;['planner','fleet','news'].forEach((id,j)=>{$(id).hidden=i!==j;q('.tabs').children[j].classList.toggle('on',i===j)});q('aside').scrollTop=0;map.closePopup();if(i===1)lines();if(i!==0){paths.clearLayers();pins.clearLayers()}else{filter='';$('line').value='';markers();if(results[active])plot(true)}fleet()}
Array.from(q('.tabs').children).forEach((b,i)=>b.onclick=()=>tab(i))
function markers(){pins.clearLayers();points.forEach((p,i)=>{if(p)L.marker(p,{zIndexOffset:3000,icon:L.divIcon({className:'pin '+(i?'end':''),html:i?'B':'A',iconSize:[29,29]})}).addTo(pins)})}
function reset(){generation++;planning=false;results=[];chosen=lastFit='';active=0;worker.postMessage(null);paths.clearLayers();$('results').innerHTML='';$('quick').hidden=false;fleet()}
function choose(i,p,label,pan=true){reset();points[i]=p;$(i?'b':'a').value=label;target=1-i;markers();if(pan)map.panTo(p);$('hint').textContent=points.every(Boolean)?'Избери „Намери маршрут“ за тръгване сега.':'Избери '+(target?'крайна':'начална')+' точка.'}
map.on('click',e=>{if(page!==0)return;if(document.body.classList.contains('expanded')&&phone.matches){sheet(false);e.closed=true;return}let p=[e.latlng.lat,e.latlng.lng];choose(target,p,p.map(x=>x.toFixed(5)).join(', '),false)})

$('swap').onclick=()=>{points.reverse();let v=$('a').value;$('a').value=$('b').value;$('b').value=v;reset();markers();if(points.every(Boolean))go()}
$('clear').onclick=()=>{points=[null,null];target=0;$('a').value=$('b').value='';reset();markers();$('hint').textContent='Избери начална и крайна точка.'}
const popular=[['Сердика',42.69774,23.32149],['Централна гара',42.71148,23.32132],['Летище София • Терминал 2',42.6861,23.4143],['НДК',42.6852,23.3189],['Софийски университет',42.6933,23.3358]]
for(let [n,...p] of popular){let b=document.createElement('button');b.innerHTML=pin+n;b.onclick=()=>choose(target,p,n);$('places').append(b)}
for(let [i,id] of ['a','b'].entries()){
let input=$(id),box=input.parentNode.lastElementChild
$('p'+id).onclick=()=>{target=i;$('hint').textContent='Натисни върху картата за '+(i?'крайна':'начална')+' точка.'}
function suggest(){box.innerHTML='';let text=norm(input.value);if(!text||points[i])return
let list=Object.values(S).filter(s=>norm(s.n).includes(text)||s.code===text).sort((a,b)=>norm(a.n).length-norm(b.n).length).slice(0,20)
for(let s of list){let b=document.createElement('button');b.innerHTML=icons[R[s.lines[0]].k]+name(s.n)+' <small>№ '+esc(s.code)+' · '+s.lines.map(r=>esc(R[r].n)).join(', ')+'</small>';b.onclick=()=>{choose(i,s.p,b.innerText.split('№')[0].trim());box.innerHTML=''};box.append(b)}
if(!list.length)box.textContent=loaded?'Няма спирка. Избери от картата.':'Зареждам спирки…'}
input.oninput=()=>{points[i]=null;reset();markers();suggest()};input.onfocus=()=>{target=i;suggest()};input.onkeydown=e=>{if(e.key==='Enter')box.firstElementChild?.click()};input.onblur=()=>setTimeout(()=>box.innerHTML='',230)}
function go(){if(!points.every(Boolean)){$('hint').textContent='Избери и двете точки от предложенията или картата.';return}mode=-1;filters();reset();planning=true;$('quick').hidden=true;$('hint').textContent='Изчислявам маршрути…';worker.postMessage({token:++token,from:points[0],to:points[1]})}
$('go').onclick=go
function matches(v){return (mode===-1||R[v.r].k===mode)&&(!filter||norm(R[v.r].n)===filter)}
function filters(){let bar=q('.filters');bar.innerHTML='';for(let k of [-1,1,3,0]){let b=document.createElement('button');b.className=k===mode?'on':'';b.innerHTML=(icons[k]||'')+(modes[k]||'Всички')+' <small>'+V.filter(v=>k===-1||R[v.r].k===k).length+'</small>';b.onclick=()=>{mode=k;filter='';$('line').value='';if(page===0&&planning)tab(1);filters();fleet();if(page===1)lines()};bar.append(b)}}
function fleet(){let arr=V.filter(matches)
if(page===0&&results[active])arr=V.filter(v=>results[active].legs.some(l=>l.r===v.r))
syncMarkers(arr);showRail()
$('legend').textContent=arr.length+' превозни средства'+(arr.some(v=>v.approx)?' · Метро с пунктир по разписание':'')+(page===0&&results.length?' · по маршрута':'')
if(selectedVehicle){let v=arr.find(v=>v.id===selectedVehicle);if(v&&map._popup)map._popup.setLatLng(positionOf(v));else selectedVehicle=''}}
function popup(v){let r=R[v.r];L.popup({autoPanPadding:[40,70]}).setLatLng(positionOf(v)).setContent(pill(v.r)+' '+modes[r.k]+' '+esc(v.code)+'<br>→ '+name(v.to)+'<br>'+(v.approx?'Изчислено по разписание':stamp(v.time)+' · '+late(v.delay))+'<br>'+alerts.filter(a=>a.routes.includes(v.r)).map(a=>esc(a.text.slice(0,130))+'…').join('<br>')+(v.next&&v.terminal&&v.next!==v.terminal?'<button id="alt">Маршрути от следващата спирка до края на линията</button>':'')).openOn(map);if($('alt'))$('alt').onclick=()=>{tab(0);choose(0,S[v.next].p,S[v.next].n,false);choose(1,S[v.terminal].p,S[v.terminal].n,false);go()}}
$('line').oninput=e=>{filter=norm(e.target.value);fleet();lines()}
function lines(){let box=$('lines');box.innerHTML='<p class=hint>Избери превозно средство, за да го видиш на картата.</p>';let arr=V.filter(matches).sort((a,b)=>R[a.r].n.localeCompare(R[b.r].n,'bg',{numeric:true}));if(!arr.length)box.innerHTML+='Няма позиции за избрания филтър.'
for(let v of arr){let b=document.createElement('button');b.style='width:100%;text-align:left;justify-content:start;border-bottom:1px solid var(--line)';b.innerHTML=pill(v.r)+'<span>'+name(v.to||v.code)+'<br><small class="'+(v.delay>=60?'warn':'')+'">'+(v.approx?'По разписание · оценка':esc(v.code)+' · '+late(v.delay))+'</small></span>';b.onclick=()=>{sheet(false);selectedVehicle=v.id;map.setView(positionOf(v),16,{animate:false});popup(v)};box.append(b)}}
function news(){q('#alertTab span').textContent=alerts.length||'';$('alerts').innerHTML=alerts.map(a=>'<details><summary>'+a.routes.map(pill).join(' ')+' '+esc(a.text.slice(0,85))+'…</summary>'+esc(a.text)+'</details>').join('')||(liveInfo.alertTime&&Date.now()/1000-liveInfo.alertTime<480?'Няма активни съобщения.':'Няма актуална връзка за съобщения.')}



function latin(s){
 const letters='a b v g d e zh z i y k l m n o p r s t u f h ts ch sh sht a i y e yu ya'.split(' ')
 return String(s??'').replace(/[а-я]/gi,c=>letters[c.toLowerCase().charCodeAt(0)-1072])
}
