const phone=matchMedia('(max-width:800px)')
function sheet(open){
 document.body.classList.toggle('expanded',open)
 $('drawer').setAttribute('aria-expanded',open)
 if(!open)q('aside').scrollTop=0
}
$('drawer').onclick=()=>sheet(!document.body.classList.contains('expanded'))
let startY
$('drawer').onpointerdown=e=>{startY=e.clientY;e.target.setPointerCapture(e.pointerId)}
let dragged=false; $('drawer').onpointerup=e=>{dragged=Math.abs(e.clientY-startY)>15;if(dragged)sheet(e.clientY<startY)}; $('drawer').addEventListener('click',e=>{if(dragged){dragged=false;e.stopImmediatePropagation()}},true)
q('.tabs').addEventListener('click',()=>sheet(true))
for(let id of ['pa','pb'])$(id).addEventListener('click',()=>{sheet(false);notice($('hint').textContent)})
map.on('click',e=>{if(!e.closed&&page===0){if(points.every(Boolean))sheet(true);else notice($('hint').textContent)}})
function notice(msg){$('notice').hidden=false;$('notice').textContent=msg;clearTimeout(notice.timer);notice.timer=setTimeout(()=>$('notice').hidden=true,4100)}
let me,watchId,useStart=false,center=false
function locate(start=false,focus=true){
 useStart=start;center=focus
 function error(e){
 if(watchId!=null)navigator.geolocation.clearWatch(watchId)
 watchId=null;useStart=center=false
 me?.remove();me=null
 notice(en?'Location unavailable. Choose a point on the map.':'Няма достъп до местоположението. Избери точка на картата.')
 }
 if(!navigator.geolocation)return error()
 if(watchId!=null)navigator.geolocation.clearWatch(watchId)
 watchId=navigator.geolocation.watchPosition(({coords:c})=>{
 let p=[c.latitude,c.longitude]
 if(me)me.setLatLng(p)
 else me=L.marker(p,{interactive:false,keyboard:false,zIndexOffset:10000,icon:L.divIcon({className:'me',iconSize:[20,20]})}).addTo(map)
 if(useStart)choose(0,p,en?'My location':'Моето местоположение',false)
 if(center||(!planning&&!points.some(Boolean)&&!locate.seen&&map.distance(p,[42.696,23.324])<35000))map.setView(p,16)
 locate.seen=true;center=useStart=false
 },error,{enableHighAccuracy:true,maximumAge:10000,timeout:20000})
}
$('gps').onclick=()=>locate(true)
$('locate').innerHTML=$('gps').innerHTML
$('locate').onclick=()=>locate()
locate(false,false)
$('language').onclick=()=>{let u=new URL(location.href);u.pathname='/';u.searchParams.set('lang',en?'bg':'en');location.replace(u)}

