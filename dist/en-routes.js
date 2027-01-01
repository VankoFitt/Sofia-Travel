function key(a){return a.legs.map(l=>l.r).join('-')}
function plot(fit){paths.clearLayers();let a=results[active];if(!a)return
let bounds=L.latLngBounds(points)
for(let l of a.legs){let color=colorFor(l.r);bounds.extend(L.latLngBounds(l.path));L.polyline(l.path,{weight:9,color:'white'}).addTo(paths);L.polyline(l.path,{weight:5,color}).addTo(paths)
l.stops.forEach((s,i)=>L.circleMarker(S[s].p,{radius:i===0||i===l.stops.length-1?6:3,weight:2,fillColor:'#fff',fillOpacity:1,color}).bindTooltip(name(S[s].n)).addTo(paths))}
if(fit){sheet(false);fitJourney(bounds)}drawWalks(a,bounds,fit);fleet()}
function display(){
let box=$('results'),opened=[...box.querySelectorAll('details')].map(d=>d.open);box.innerHTML=''
if(!results.length){generation++;paths.clearLayers();fleet();$('hint').textContent='No connection found today. Try nearby stops or check service alerts.';return}
active=Math.max(0,results.findIndex(a=>key(a)===chosen));let current=results[active]
$('hint').textContent='Leaving now · '+results.length+(results.length===1?' option':' options')+' · estimated fares'
results.forEach((a,i)=>{
let card=document.createElement('div');card.className='card '+(active===i?'active':'');card.tabIndex=0;card.setAttribute('role','button')
let trouble=alerts.filter(b=>a.legs.some(l=>b.routes.includes(l.r)||l.stops.some(s=>b.stops.includes(s)))),lateLeg=a.legs.some(l=>l.delay>=60)
card.innerHTML='<div class=row><strong>'+a.minutes+' min</strong><span class=tag>'+(i?'Option '+i:'Fastest')+'</span><b>'+(a.legs.some(l=>/^[NН]/.test(R[l.r].n))?'Night fare':a.cost.toFixed(2).replace('.',',')+' €')+'</b></div><div class=strip>'+a.legs.map(l=>pill(l.r)+(l.delay>=60?' <b class=warn>'+late(l.delay)+'</b>':'')).join(' → ')+' <b>by '+hh(a.eta)+'</b></div><small>'+km(a.dist)+' · '+(a.legs.length===1?'Direct':a.legs.length-1+(a.legs.length===2?' transfer':' transfers'))+' · <span class=walkTotal>walk ~'+km(1.22*(a.last+a.legs.reduce((s,l)=>s+l.walk,0)))+'</span></small>'
if(trouble.length||lateLeg)card.innerHTML+='<p class=warn>'+(trouble.length?'Service change. ':'')+(results.length>1?'Another route is available.':'No alternative found.')+'</p>'
if(active===i){
for(let l of a.legs){card.innerHTML+='<p class=walking></p>'+'<div class=step style="border-color:'+colorFor(l.r)+'"><b>'+hh(l.dep)+' · '+(l===a.legs[0]?'Board':'Transfer')+'</b><p>'+name(S[l.a].n)+' № '+esc(S[l.a].code)+'</p>'+pill(l.r)+' → '+name(l.to)+'<p class="'+(l.delay>=60?'warn':'muted')+'">'+(l.delay==null?'Scheduled':late(l.delay)+' · Sofia Traffic')+'</p><details><summary>Stops until exit · '+(l.stops.length-1)+'</summary>'+l.stops.slice(1).map(s=>name(S[s].n)).join('<br>')+'</details><b>'+hh(l.arr)+' · Get off at</b><p>'+name(S[l.b].n)+' № '+esc(S[l.b].code)+'</p></div>'}
card.innerHTML+='<p class=walking></p>'
for(let t of trouble)card.innerHTML+='<details><summary class=warn>Sofia Traffic alert</summary>'+esc(t.text)+'</details>'}
card.onclick=e=>{if(e.target.closest('details'))return;chosen=key(a);lastFit='';display()};card.onkeydown=e=>{if(e.key==='Enter'&&e.target===card)card.click()};box.append(card)})
if(lastFit===key(current))box.querySelectorAll('details').forEach((d,i)=>d.open=!!opened[i])
if(page===0)plot(lastFit!==key(current));lastFit=key(current)}
worker.onmessage=({data:{type,payload:p}})=>{
if(type==='rail'){rail=p;showRail()}
if(type==='stops'){S=p.S;R=p.R;loaded=true;$('sync').textContent='Preparing routes…';if(['a','b'].includes(document.activeElement.id))document.activeElement.oninput()}
if(type==='live'){let changed=liveInfo.upTime!==p.upTime,alertsChanged=liveInfo.alertTime!==p.alertTime;liveInfo=p;V=p.vehicles;alerts=p.alerts;let ok=Date.now()/1000-p.posTime<240;$('status').textContent=ok?'● Live · '+stamp(p.posTime):'No current positions';$('sync').textContent=Object.keys(S).length+' stops · '+(Date.now()/1000-p.upTime<240?'Estimates '+stamp(p.upTime):'No current estimates');filters();fleet();if(alertsChanged)news();if(page===1&&changed)lines()}
if(type==='routes'&&planning&&p.token===token){results=p.data;display()}
if(type==='reload')location.reload()
if(type==='error')fail()}
function fail(){$('sync').innerHTML='Data unavailable. <button onclick="location.reload()">Retry</button>';$('status').textContent='Loading failed';$('legend').textContent='Check your connection to Sofia Traffic';$('hint').textContent='Could not load timetables.'}
worker.onerror=fail;filters()



map.on('resize',()=>{if(page===0&&results[active])plot(true)})
