function key(a){return a.legs.map(l=>l.r).join('-')}
function plot(fit){paths.clearLayers();let a=results[active];if(!a)return
let bounds=L.latLngBounds(points)
for(let l of a.legs){let color=colorFor(l.r);bounds.extend(L.latLngBounds(l.path));L.polyline(l.path,{weight:9,color:'white'}).addTo(paths);L.polyline(l.path,{weight:5,color}).addTo(paths)
l.stops.forEach((s,i)=>L.circleMarker(S[s].p,{radius:i===0||i===l.stops.length-1?6:3,weight:2,fillColor:'#fff',fillOpacity:1,color}).bindTooltip(name(S[s].n)).addTo(paths))}
if(fit){sheet(false);fitJourney(bounds)}drawWalks(a,bounds,fit);fleet()}
function display(){
let box=$('results'),opened=[...box.querySelectorAll('details')].map(d=>d.open);box.innerHTML=''
if(!results.length){generation++;paths.clearLayers();fleet();$('hint').textContent='Няма намерена връзка за днес. Опитай по-близки спирки или виж промените в движението.';return}
active=Math.max(0,results.findIndex(a=>key(a)===chosen));let current=results[active]
$('hint').textContent='Тръгване сега · '+results.length+(results.length===1?' вариант':' варианта')+' · ориентировъчни цени'
results.forEach((a,i)=>{
let card=document.createElement('div');card.className='card '+(active===i?'active':'');card.tabIndex=0;card.setAttribute('role','button')
let trouble=alerts.filter(b=>a.legs.some(l=>b.routes.includes(l.r)||l.stops.some(s=>b.stops.includes(s)))),lateLeg=a.legs.some(l=>l.delay>=60)
card.innerHTML='<div class=row><strong>'+a.minutes+' мин</strong><span class=tag>'+(i?'Алтернатива '+i:'Най-бърз')+'</span><b>'+(a.legs.some(l=>/^[NН]/.test(R[l.r].n))?'Нощна тарифа':a.cost.toFixed(2).replace('.',',')+' €')+'</b></div><div class=strip>'+a.legs.map(l=>pill(l.r)+(l.delay>=60?' <b class=warn>'+late(l.delay)+'</b>':'')).join(' → ')+' <b>до '+hh(a.eta)+'</b></div><small>'+km(a.dist)+' · '+(a.legs.length===1?'Без прекачване':a.legs.length-1+(a.legs.length===2?' прекачване':' прекачвания'))+' · <span class=walkTotal>пеша ~'+km(1.22*(a.last+a.legs.reduce((s,l)=>s+l.walk,0)))+'</span></small>'
if(trouble.length||lateLeg)card.innerHTML+='<p class=warn>'+(trouble.length?'Промяна по линията. ':'')+(results.length>1?'Има друг маршрут.':'Не е намерена алтернатива.')+'</p>'
if(active===i){
for(let l of a.legs){card.innerHTML+='<p class=walking></p>'+'<div class=step style="border-color:'+colorFor(l.r)+'"><b>'+hh(l.dep)+' · '+(l===a.legs[0]?'Качи се':'Прехвърли се')+'</b><p>'+name(S[l.a].n)+' № '+esc(S[l.a].code)+'</p>'+pill(l.r)+' → '+name(l.to)+'<p class="'+(l.delay>=60?'warn':'muted')+'">'+(l.delay==null?'По разписание':late(l.delay)+' · ЦГМ')+'</p><details><summary>Спирки до слизане · '+(l.stops.length-1)+'</summary>'+l.stops.slice(1).map(s=>name(S[s].n)).join('<br>')+'</details><b>'+hh(l.arr)+' · Слез на</b><p>'+name(S[l.b].n)+' № '+esc(S[l.b].code)+'</p></div>'}
card.innerHTML+='<p class=walking></p>'
for(let t of trouble)card.innerHTML+='<details><summary class=warn>Съобщение от ЦГМ</summary>'+esc(t.text)+'</details>'}
card.onclick=e=>{if(e.target.closest('details'))return;chosen=key(a);lastFit='';display()};card.onkeydown=e=>{if(e.key==='Enter'&&e.target===card)card.click()};box.append(card)})
if(lastFit===key(current))box.querySelectorAll('details').forEach((d,i)=>d.open=!!opened[i])
if(page===0)plot(lastFit!==key(current));lastFit=key(current)}
worker.onmessage=({data:{type,payload:p}})=>{
if(type==='rail'){rail=p;showRail()}
if(type==='stops'){S=p.S;R=p.R;loaded=true;$('sync').textContent='Подготвям маршрутите…';if(['a','b'].includes(document.activeElement.id))document.activeElement.oninput()}
if(type==='live'){let changed=liveInfo.upTime!==p.upTime,alertsChanged=liveInfo.alertTime!==p.alertTime;liveInfo=p;V=p.vehicles;alerts=p.alerts;let ok=Date.now()/1000-p.posTime<240;$('status').textContent=ok?'● На живо · '+stamp(p.posTime):'Няма актуални позиции';$('sync').textContent=Object.keys(S).length+' спирки · '+(Date.now()/1000-p.upTime<240?'Прогнози '+stamp(p.upTime):'Без актуални прогнози');filters();fleet();if(alertsChanged)news();if(page===1&&changed)lines()}
if(type==='routes'&&planning&&p.token===token){results=p.data;display()}
if(type==='reload')location.reload()
if(type==='error')fail()}
function fail(){$('sync').innerHTML='Данните са недостъпни. <button onclick="location.reload()">Нов опит</button>';$('status').textContent='Грешка при зареждане';$('legend').textContent='Провери връзката с ЦГМ';$('hint').textContent='Неуспешно зареждане на разписанията.'}
worker.onerror=fail;filters()



map.on('resize',()=>{if(page===0&&results[active])plot(true)})
