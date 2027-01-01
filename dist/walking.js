const walks=new Map()
let queue=Promise.resolve(),generation=0
function foot(a,b,version){
 const coords=[a,b].map(([lat,lon])=>lon.toFixed(5)+','+lat.toFixed(5)).join(';')
 if(walks.has(coords))return walks.get(coords)
 const request=queue.then(async()=>{
 if(version!==generation){walks.delete(coords);return}
 try{
 const res=await fetch('https://routing.openstreetmap.de/routed-foot/route/v1/driving/'+coords+'?overview=full&geometries=geojson',{signal:AbortSignal.timeout(10000)})
 const data=await res.json(),r=data.routes[0]
 if(!res.ok||!r||data.waypoints.some(p=>p.distance>90))throw Error()
 return {path:r.geometry.coordinates.map(([x,y])=>[y,x]),distance:r.distance}
 }catch{walks.delete(coords)}
 })
 queue=request.then(()=>new Promise(done=>setTimeout(done,1050)))
 if(walks.size>100)walks.delete(walks.keys().next().value)
 walks.set(coords,request)
 return request
}
function drawWalks(a,bounds,fit){
 const version=++generation
 const starts=[points[0],...a.legs.map(l=>S[l.b].p)]
 const ends=[...a.legs.map(l=>S[l.a].p),points[1]]
 const labels=q('.card.active')?.querySelectorAll('.walking')
 const total=q('.card.active .walkTotal')
 let sum=0,missing=false
 Promise.all(starts.map(async(p,i)=>{
 if(map.distance(p,ends[i])<5)return
 const label=labels?.[i]
 const title=i===ends.length-1?(en?'Walk to destination':'Пеша до целта'):(en?'Walk':'Пеша')
 if(label)label.textContent=title+'…'
 const r=await foot(p,ends[i],version)
 if(version!==generation)return
 if(!r){missing=true;if(label)label.textContent=title+(en?' · path unavailable':' · няма данни за пътя');return}
 sum+=r.distance
 if(label)label.textContent=title+' · '+km(r.distance)+' · ~'+Math.ceil(r.distance/75)+(en?' min':' мин')
 L.polyline(r.path,{weight:7,color:'white',interactive:false}).addTo(paths)
 L.polyline(r.path,{weight:5,color:'#1666e6',dashArray:'1 9',interactive:false}).addTo(paths)
 bounds.extend(L.latLngBounds(r.path))
 })).then(()=>{
 if(version!==generation)return
 if(!missing&&total)total.textContent=(en?'Walk ':'Пеша ')+km(sum)
 if(fit&&!map.getBounds().contains(bounds))fitJourney(bounds)
 })
}
function fitJourney(bounds){map.fitBounds(bounds,{paddingTopLeft:phone.matches?[24,125]:[36,58],paddingBottomRight:phone.matches?[54,115]:[36,58],maxZoom:16,animate:false})}
