const colorFor=color, moving=new Map(),network=L.layerGroup().addTo(map)
let rail={},railState='',visible=[],zooming=false
function showRail(){
let enabled=mode===1&&!(page===0&&results.length)
let key=enabled?filter+'|'+Object.keys(rail).length:'off'
if(railState===key)return
railState=key;network.clearLayers()
let bar=$('railkey');bar.hidden=!enabled;bar.replaceChildren()
if(!enabled)return
for(let r of Object.keys(metro)){
let b=document.createElement('button');b.innerHTML=pill(r);b.className=filter===r?'on':'';b.onclick=()=>{filter=filter===r?'':r;$('line').value=filter;fleet();if(page===1)lines()};bar.append(b)
if(!rail[r]?.length||filter&&filter!==r)continue
let coords=rail[r],weight=!filter&&r==='M1'?9:5
L.polyline(coords,{color:color(r),weight,opacity:.94,interactive:false}).addTo(network)
}}
function positionOf(v){return moving.get(v.id)?.p||v.p}
function distance(a,b){return Math.hypot((a[0]-b[0])*111200,(a[1]-b[1])*82000)}
function interpolate(item,ms){
let f=Math.min(1,Math.max(0,(ms-item.start)/item.duration)),points=item.points
if(f>=1||points.length<2)return points.at(-1)
let target=f*item.total,i=1
while(i<points.length-1&&item.steps[i]<target)i++
let a=points[i-1],b=points[i],w=(target-item.steps[i-1])/(item.steps[i]-item.steps[i-1]||1)
return [a[0]+(b[0]-a[0])*w,a[1]+(b[1]-a[1])*w]}
function syncMarkers(arr){
let ids=new Set(arr.map(v=>v.id)),ms=performance.now()
for(let [id,item] of moving)if(!ids.has(id)){vehicles.removeLayer(item.m);moving.delete(id)}
for(let v of arr){
let item=moving.get(v.id)
if(!item){
let m=L.marker(v.p,{keyboard:false,icon:L.divIcon({className:'moving',iconSize:[38,24],html:'<div class="vehicle" style="background:'+color(v.r)+';color:'+ink(v.r)+';height:24px">'+esc(R[v.r].n)+'</div>'})}).addTo(vehicles)
item={m,p:v.p,node:m.getElement().firstChild};moving.set(v.id,item)
m.on('click',()=>{selectedVehicle=v.id;popup(item.v)})}
let previous=item.v;item.v=v
item.node.classList.toggle('late',v.delay>=60);item.node.classList.toggle('est',!!v.approx)
if(previous===v||previous&&!v.approx&&previous.time===v.time)continue
let start=item.points?interpolate(item,ms):v.p
if(distance(start,v.p)>800||previous&&v.time-previous.time>90)start=v.p
let points=v.approx?[start,...v.track.slice(1)]:[start,...(start===v.p?[]:v.track),v.p]
let steps=[0]
for(let i=1;i<points.length;i++)steps.push(steps.at(-1)+(v.approx?1:distance(points[i-1],points[i])))
Object.assign(item,{start:ms,duration:v.approx?15000:10000,points,steps,total:steps.at(-1),p:start})
item.m.setLatLng(start);item.node.style.transform='';item.finished=false}
cull()}
function cull(){
let area=map.getBounds().pad(.35);visible=[]
for(let item of moving.values()){
let inside=area.contains(item.p)||item.points.some(p=>area.contains(p))
item.m.getElement().style.visibility=inside?'':'hidden'
if(inside){item.finished=false;item.anchor=map.project(item.m.getLatLng());visible.push(item)}}
}
map.on('zoomstart',()=>zooming=true).on('zoomend',()=>{zooming=false;cull()}).on('moveend',cull)
function frame(ms){
if(!zooming&&!document.hidden)for(let item of visible){
if(item.finished)continue
item.p=interpolate(item,ms)
let pos=map.project(item.p).subtract(item.anchor)
item.node.style.transform='translate3d('+pos.x.toFixed(2)+'px,'+pos.y.toFixed(2)+'px,0)'
if(item.v.id===selectedVehicle&&map._popup)map._popup.setLatLng(item.p)
item.finished=ms>=item.start+item.duration||!item.total}
requestAnimationFrame(frame)}
requestAnimationFrame(frame)
