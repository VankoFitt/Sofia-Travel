importScripts('zip.js')
const url='https://gtfs.sofiatraffic.bg/api/v1/',dec=new TextDecoder(),txt=a=>a?dec.decode(a):'',send=(type,payload)=>postMessage({type,payload}),now=()=>Math.floor(Date.now()/1000)
const clock=()=>new Date().toLocaleString('sv-SE',{timeZone:'Europe/Sofia'}),sec=s=>+s.slice(0,2)*3600 + +s.slice(3,5)*60 + +s.slice(6,8),day=()=>clock().slice(0,10).replaceAll('-',''),tm=()=>sec(clock().slice(11)),D=(a,b)=>Math.hypot((a[0]-b[0])*111200,(a[1]-b[1])*82000)
let S={},R={},T={},trips=[],walk={},date,ready=false,positions=[],updates={},alerts=[],posTime=0,upTime=0,alertTime=0,plan,shapes={},liveBusy=false
async function get(path){let r=await fetch(url+path+(path==='static'?'':'?t='+Math.floor(now()/(path==="vehicle-positions"?10:30))),{cache:'no-store',signal:AbortSignal.timeout(path==='static'?90000:18000)});if(!r.ok)throw Error(path);return new Uint8Array(await r.arrayBuffer())}
function parse(a){
let i=0,o={},v=()=>{let x=0,k=1,b;do{if(i>=a.length)throw Error('protobuf');b=a[i++];x+=(b&127)*k;k*=128}while(b>127);return x}
while(i<a.length){let h=v(),w=h&7,j=h>>3,b;if(!w)b=v();else if(w===2){let n=v();b=a.subarray(i,i+n);i+=n}else if(w===5){b=new DataView(a.buffer,a.byteOffset+i,4).getFloat32(0,true);i+=4}else if(w===1)i+=8;else throw Error('wire');(o[j]??=[]).push(b)}return o}
let one=(o,i)=>o[i]?.[0],sub=(o,i)=>parse(one(o,i)||[]),str=(o,i)=>txt(one(o,i)),many=(o,i)=>(o[i]||[]).map(parse)
async function feed(path){
let o=parse(await get(path)),stamp=one(sub(o,1),3),rows=many(o,2)
if(!stamp||Math.abs(now()-stamp)>240)throw Error('old '+path)
if(path==='vehicle-positions'){
positions=rows.map(e=>{let v=sub(e,4),t=sub(v,1),p=sub(v,2);return {id:str(t,1),r:str(t,5),p:[one(p,1),one(p,2)],code:str(sub(v,8),1),time:one(v,5)||stamp}}).filter(v=>v.p[0]&&v.p[1]);posTime=stamp
}else if(path==='trip-updates'){
let u={}
for(let e of rows){let a=sub(e,3),t=sub(a,1),id=str(t,1),times={}
for(let b of many(a,2)){let ev=sub(b,2),dep=sub(b,3),time=one(ev,2)||one(dep,2);if(time)times[str(b,4)]=time}
u[id]={times,cancel:one(t,4)===3}}
updates=u;upTime=stamp
}else{
let trans=o=>{let arr=many(o,1);return str(arr.find(a=>str(a,2)==='bg')||arr[0]||{},1)}
alerts=rows.map(e=>sub(e,5)).filter(a=>!a[1]||many(a,1).some(b=>(one(b,1)||0)<=now()&&(one(b,2)||Infinity)>now())).map(a=>({routes:many(a,5).map(b=>str(b,2)).filter(Boolean),stops:many(a,5).map(b=>str(b,5)).filter(Boolean),text:(trans(sub(a,10))+' '+trans(sub(a,11))).replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim()})).filter(a=>a.text);alertTime=stamp}
}
async function live(full=true){if(liveBusy)return;liveBusy=true
await Promise.allSettled(['vehicle-positions',...(full?['trip-updates']:[]),...(!alertTime||now()-alertTime>120?['alerts']:[])].map(feed))
liveBusy=false;if(ready){refresh();if(full&&plan)route()}}
function csv(s){return s.includes('"')?s.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(k=>k.replace(/^"|"$/g,'').replaceAll('""','"')):s.split(',')}
async function init(){
date=day()
let archive=await get('static')
let files=fflate.unzipSync(archive,{filter:a=>/^(stops|routes|trips|calendar_dates|transfers|stop_times|shapes)\.txt$/.test(a.name)})
archive=null
function each(key,fn){let s=txt(files[key+'.txt']);delete files[key+'.txt'];let i=s.indexOf('\n')+1;while(i<s.length){let j=s.indexOf('\n',i);if(j<0)j=s.length;let l=s.slice(i,j).trimEnd();if(l)fn(l);i=j+1}}
let services=new Set()
each('calendar_dates',s=>{if(s.endsWith(','+date+',1'))services.add(s.split(',')[0])})
each('routes',s=>{let [id,,n,,,k]=csv(s);if(['0','1','3'].includes(k)&&!id.startsWith('TB'))R[id]={n,k:+k}})
each('stops',s=>{let [id,code,n,,a,b]=csv(s);if(+a&&+b)S[id]={id,n,code,p:[+a,+b],lines:[]}})
each('trips',s=>{let [id,r,service,to,,,,shape]=csv(s);if(R[r]&&services.has(service))T[id]={id,r,to,shape,s:[],a:[],d:[]}})
each('stop_times',s=>{let id=s.slice(0,s.indexOf(',')),t=T[id];if(!t)return;let [,a,d,stop,q]=s.split(',',5);if(!S[stop])return;let i=+q;t.s[i]=stop;t.a[i]=sec(a);t.d[i]=sec(d||a)})
for(let t of Object.values(T)){t.s=t.s.filter(Boolean);t.a=t.a.filter(Number.isFinite);t.d=t.d.filter(Number.isFinite);if(t.s.length<2)continue
trips.push(t);shapes[t.shape]=[];for(let id of t.s){let s=S[id];if(!s.lines.includes(t.r))s.lines.push(t.r);walk[id]??={}}}
S=Object.fromEntries(Object.entries(S).filter(([id,s])=>s.lines.length))
if(!trips.length)throw Error('no service')
send('stops',{S,R})
each('transfers',s=>{let [a,b,,,,,type,d]=s.split(',');if(S[a]&&S[b]&&type==='2')walk[a][b]=Math.max(80,+d)})
let list=Object.values(S)
for(let a of list)for(let b of list)if(a!==b&&Math.abs(a.p[0]-b.p[0])<.003){let d=D(a.p,b.p);if(d<260)walk[a.id][b.id]??=Math.ceil(d/1.05)+90}
each('shapes',s=>{let [id,a,b,i]=s.split(',');if(shapes[id])shapes[id][+i]=[+a,+b]})
for(let id in shapes)shapes[id]=shapes[id].filter(Boolean)
send('rail',Object.fromEntries(Object.keys(R).filter(r=>R[r].k===1).map(r=>[r,shapes[r+'_0']||shapes[r+'_1']||[]])))
ready=true;refresh();if(plan)route()
}
function geometry(t){
if(t.g)return t.g
let points=shapes[t.shape]||[],idx=[],start=0
for(let id of t.s){let best=1e9,k=start;for(let j=start;j<points.length;j++){let v=D(points[j],S[id].p);if(v<best){best=v;k=j}if(best<60&&v>600)break}idx.push(k);start=k}
return t.g={points,idx}}
function segment(t,i,j){let {points,idx}=geometry(t);return [S[t.s[i]].p,...points.slice(idx[i],idx[j]+1),S[t.s[j]].p]}
function length(p){let d=0;for(let i=1;i<p.length;i++)d+=D(p[i-1],p[i]);return d}
let midnight=now()-tm();function delay(t,i){
let u=updates[t.id];if(!u||now()-upTime>=240)return null;
let a=u.times[t.s[i]];if(!a)return null
let d=a-(midnight+t.a[i]);return Math.abs(d)<5400?d:null}
function train(t,time){
let j=t.a.findIndex(a=>a>time),i=j-1
if(j<0)return S[t.s.at(-1)].p
if(i<0||time<=t.d[i])return S[t.s[Math.max(i,0)]].p
let pts=segment(t,i,j),d=length(pts)*(time-t.d[i])/Math.max(1,t.a[j]-t.d[i])
for(let k=1;k<pts.length;k++){let a=pts[k-1],b=pts[k],l=D(a,b);if(d<=l)return a.map((v,q)=>v+(b[q]-v)*d/(l||1));d-=l}
return pts.at(-1)}
let previous=new Map()
function track(t,v){
let old=previous.get(v.id);previous.set(v.id,v)
if(!old||!t||v.time<=old.time||D(old.p,v.p)>800)return []
let a=shapes[t.shape];if(!a?.length)return []
let i=-1,j=-1,x=65,y=65
for(let k=0;k<a.length;k++){let p=a[k],dx=D(p,old.p),dy=D(p,v.p);if(dx<x){i=k;x=dx}if(dy<y){j=k;y=dy}}
if(i<0||j<=i||j-i>120)return []
let pts=a.slice(i+1,j);return length([old.p,...pts,v.p])<D(old.p,v.p)*1.8+30?pts:[]}
function refresh(){
midnight=now()-tm();let time=tm(),vehicles=[],actual=new Set()
for(let v of positions){if(!R[v.r]||now()-v.time>240||now()-posTime>240)continue
let t=T[v.id],i=t?.a.findIndex(a=>a>=time);if(t&&updates[v.id]){let j=t.s.findIndex(id=>updates[v.id].times[id]>=now());if(j>=0)i=j}
vehicles.push({...v,track:track(t,v),to:t?.to,next:t&&i>=0?t.s[i]:null,terminal:t?.s.at(-1),delay:t&&i>=0?delay(t,i):null});actual.add(v.id)}
for(let t of trips){if(R[t.r].k!==1||actual.has(t.id)||time<t.d[0]||time>=t.a.at(-1))continue
let track=Array.from({length:16},(_,i)=>train(t,time+i))
vehicles.push({id:t.id,r:t.r,to:t.to,p:track[0],track,approx:true})}
if(previous.size>1800)previous=new Map(positions.map(v=>[v.id,v]))
send('live',{vehicles,alerts:now()-alertTime<480?alerts:[],posTime,upTime,alertTime})}
function search(from,to,ban,start){
let best={},answer=null,results=[],end={}
for(let s of Object.values(S)){let a=D(from,s.p),b=D(to,s.p);if(a<900)best[s.id]={at:start+Math.ceil(a/1.05),legs:[],dist:a};if(b<900)end[s.id]=b}
for(let round=0;round<4;round++){
let next={},finish=null
for(let t of trips){
if(ban===t.r||t.a.at(-1)<start-5400||t.d[0]>start+10800||updates[t.id]?.cancel&&now()-upTime<240)continue
let board=null
for(let i=0;i<t.s.length;i++){
let id=t.s[i],prev=best[id];if(!board&&!prev)continue
let delta=delay(t,i),at=t.a[i]+(delta??board?.delta??0)
if(board&&at>board.dep&&at<(next[id]?.at??Infinity)){
let leg={t,i:board.i,j:i,dep:board.dep,arr:at,delay:board.delta,walk:board.prev.dist}
let n=next[id]={at,legs:[...board.prev.legs,leg],dist:0}
if(end[id]!=null){let eta=at+Math.ceil(end[id]/1.05);if(eta<(finish?.eta??Infinity))finish={eta,legs:n.legs,last:end[id]}}}
if(!board&&prev&&prev.at<=t.d[i]+(delta??0)&&prev.legs.at(-1)?.t.r!==t.r)board={prev,i,delta,dep:t.d[i]+(delta??0)}
}}
if(finish&&finish.eta<(answer?.eta??Infinity)){results.push(finish);answer=finish}
best={}
for(let [id,n] of Object.entries(next)){if(n.at>=(answer?.eta??start+14400))continue
if(!best[id]||best[id].at>n.at+75)best[id]={...n,at:n.at+75}
for(let [b,w] of Object.entries(walk[id]))if(!best[b]||best[b].at>n.at+w)best[b]={at:n.at+w,legs:n.legs,dist:D(S[id].p,S[b].p)}}
if(!Object.keys(best).length)break
}
return results}
function route(){
let {from,to}=plan,start=tm(),arr=search(from,to,null,start).reverse(),seen=new Set(),out=[]
if(arr.length)for(let leg of arr[0].legs.slice(0,2))arr.push(...search(from,to,leg.t.r,start))
for(let a of arr.sort((a,b)=>a.eta-b.eta)){
let key=a.legs.map(l=>l.t.r).join('-');if(seen.has(key))continue;seen.add(key)
let cost=0,valid=-1,dist=a.last*1.22
let legs=a.legs.map(({t,i,j,dep,arr,delay,walk})=>{let path=segment(t,i,j);dist+=length(path)+walk*1.22;if(dep>=valid){cost+=.8;valid=dep+1800}
return {r:t.r,to:t.to,a:t.s[i],b:t.s[j],stops:t.s.slice(i,j+1),path,dep,arr,delay,walk}})
out.push({legs,cost,dist,minutes:Math.ceil((a.eta-start)/60),last:a.last,eta:a.eta});if(out.length===4)break}
send('routes',{data:out,token:plan.token})}
onmessage=e=>{plan=e.data;if(ready&&plan)route()}
init().catch(e=>{send('error',e.message);console.error(e)});live();let tick=0;setInterval(()=>{if(date!==day())send("reload");else live(++tick%3===0)},10000)


