import {point as parsePoint,dispatchPoint} from './location'
import {useState,useRef,useEffect} from 'react'

// Approximate area centres, never a customer's street address.
const pins=new Map([['673003',[11.2418,75.7962]],['676307',[10.957,75.8993]]])
async function centre(text){
 const pin=text.match(/\b[1-9]\d{5}\b/)?.[0]
 if(!pin)return null
 if(!pins.has(pin)){
 const res=await fetch('https://pincodez.info/api/v1/pincodes/'+pin,{signal:AbortSignal.timeout(6000),credentials:'omit'})
 const json=await res.json(),c=(json.data||json).centroid
 if(!(c?.latitude>5&&c.latitude<38&&c.longitude>67&&c.longitude<99))return null
 pins.set(pin,[+c.latitude,+c.longitude])
 }
 return pins.get(pin)
}
function project([lat,lon]){
 return [(lon+180)/360,(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2]
}
function layout(coords,w,h,road){
 const fallback={a:[60,h-66],b:[w-60,66],tiles:[]}
 if(!coords?.every(Boolean))return fallback
 const [a,b]=coords.map(project),points=road.map(project)
 const xs=[a,b,...points].map(p=>p[0]),ys=[a,b,...points].map(p=>p[1])
 const dx=Math.max(...xs)-Math.min(...xs)||1e-9,dy=Math.max(...ys)-Math.min(...ys)||1e-9
 const z=Math.min(18,Math.round(Math.log2(Math.min((w-120)/Math.abs(dx),(h-140)/Math.abs(dy))/256)))
 const scale=Math.min(320*2**z,(w-120)/Math.abs(dx),(h-140)/Math.abs(dy))
 const tile=scale/2**z

 const x=(Math.min(...xs)+Math.max(...xs))*scale/2-w/2,y=(Math.min(...ys)+Math.max(...ys))*scale/2-h/2
 const local=([u,v])=>[u*scale-x,v*scale-y],tiles=[]
 for(let i=Math.floor(x/tile);i*tile<x+w;i++)for(let j=Math.floor(y/tile);j*tile<y+h;j++){
 tiles.push({left:i*tile-x,top:j*tile-y,tile,src:'https://tile.openstreetmap.org/'+z+'/'+i+'/'+j+'.png'})
 }
 return {a:local(a),b:local(b),tiles,route:points.map(local)}
}
export default function RiderMap({origin,pin,stage,name,city,destination,onPoints,routeKey}){
 const box=useRef(),path=useRef(),rider=useRef(),progress=useRef(0)
 const [[w,h],size]=useState([320,300]),[coords,set]=useState(null),[failed,fail]=useState(false),[visible,show]=useState(false)
 useEffect(()=>{
 const observer=new ResizeObserver(([e])=>size([Math.max(220,e.contentRect.width),e.contentRect.height]))
 const io=new IntersectionObserver(([e])=>{if(e.isIntersecting){show(true);io.disconnect()}})
 io.observe(box.current);observer.observe(box.current)
 return ()=>{observer.disconnect();io.disconnect()}
 },[])
 useEffect(()=>{
 if(!visible)return
 let alive=true
 Promise.all([dispatchPoint(origin)||centre(origin||''),parsePoint(destination)||centre(String(pin))]).then(c=>{
 if(!alive)return
 if(!c.every(Boolean))return fail(true)
 set(c)
 onPoints({key:routeKey,start:c[0].join(','),end:c[1].join(',')})
 }).catch(()=>{if(alive)fail(true)})
 return ()=>{alive=false}
 },[origin,pin,visible,destination,onPoints,routeKey])
 const [road,setRoad]=useState([])
 const shipped=stage>=3
 useEffect(()=>{
 if(!coords)return
 let alive=true
 const ends=coords.map(([lat,lon])=>lon.toFixed(3)+','+lat.toFixed(3)).join(';')
 fetch('https://router.project-osrm.org/route/v1/driving/'+ends+'?overview=simplified&geometries=geojson',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8000)})
 .then(r=>r.json()).then(data=>{
 const pts=data.routes?.[0]?.geometry?.coordinates
 if(alive&&pts?.length>1&&data.waypoints.every(w=>w.distance<500))setRoad(pts.map(([lon,lat])=>[lat,lon]))
 }).catch(()=>{})
 return ()=>{alive=false}
 },[coords])
 const {a,b,tiles,route=[]}=layout(failed?null:coords,w,h,road)
 const [x,y]=a,[u,v]=b
 const d='M'+[a,...route,b].map(p=>p.join(',')).join(' L')
 const ready=tiles.length>0
 useEffect(()=>{
 if(!ready)return
 const line=path.current,length=line.getTotalLength(),from=progress.current,to=[0,0,0,.36,.78,1][stage]
 const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.abs(to-from)*3500
 const start=performance.now()
 let frame
 function move(t){
 const f=duration?Math.min(1,Math.max(0,(t-start)/duration)):1
 const n=from+(to-from)*f*f*(3-2*f)
 const point=line.getPointAtLength(n*length)
 progress.current=n
 rider.current.style.left=point.x+'px';rider.current.style.top=point.y+'px'
 line.style.strokeDashoffset=String(1-n)
 if(f<1)frame=requestAnimationFrame(move)
 }
 move(start)
 return ()=>cancelAnimationFrame(frame)
 },[d,stage,ready])
 return <><div ref={box} className="courierMap" role="img" aria-label={'Delivery progress from '+origin+' to '+name}>
 {!ready?<div className="pinNotice">{failed?'Map unavailable. Check the store and delivery pins.':'Loading map…'}</div>:<>
 {tiles.map(t=><img key={t.src} src={t.src} alt="" onError={()=>fail(true)} style={{left:t.left,top:t.top,width:t.tile+.5,height:t.tile+.5}}/>)}
 <svg className="tripLine" width="100%" height="100%" aria-hidden="true">
 <g><path d={d} stroke="white" strokeWidth="8"/>
 <path d={d} stroke="#ab2940" strokeDasharray="6 7" strokeWidth="4"/>
 <path d={d} stroke="#ce112d" strokeWidth="5" pathLength="1" strokeDasharray="1 1" strokeDashoffset="1" ref={path}/></g>
 {[a,b].map(([cx,cy],i)=><circle key={i} cx={cx} cy={cy} r="7" fill={i?'#b81029':'#302234'} stroke="white" strokeWidth="3"/>)}
 </svg>
 <div className="courier" ref={rider} style={{left:x,top:y,transform:'translate(-50%,-112%) scaleX('+(u<x?-1:1)+')'}}><img src="/exclsv-rider.webp" alt="" draggable="false"/></div>
 {[a,b].map(([left,top],i)=><b key={i} className="tripTag" style={{left:Math.max(60,Math.min(w-60,left)),top:top+(i&&Math.hypot(x-u,y-v)<110?34:10)}}>{i?name:'EXCLSV'}</b>)}
 <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a></>}
 </div>
 <div className="routeCaption"><b>{city}</b><span>{!parsePoint(origin)&&'Store area · '}{!parsePoint(destination)&&'Postal area · '}{road.length?'Estimated route':'Approximate line'} · {shipped?'Status-based progress':stage?'At store':'Awaiting confirmation'}</span></div></>
}
