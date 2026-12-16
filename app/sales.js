const day=86400000,offset=19800000
export const periods=['Today','This week','This month','All time']
export const amount=rows=>rows.reduce((n,o)=>n+net(o),0)
export const delivered=o=>o.status==='Delivered'?o.events?.find(e=>e.status==='Delivered')?.at:null
export function report(orders,now){
 const local=new Date(now+offset),today=Math.floor((now+offset)/day)*day-offset
 const starts=[today,today-((local.getUTCDay()+6)%7)*day,Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),1)-offset,0]
 return periods.map((name,i)=>{
 const inside=t=>Number.isFinite(t)&&t>=starts[i]&&t<=now
 const placed=orders.filter(o=>inside(o.date))
 const sales=orders.filter(o=>i===3?o.status==='Delivered':inside(delivered(o)))
 return {name,placed,sales,total:amount(sales),start:starts[i]}
 })
}

// Old orders used one request. Keep it addressable by its original line number.
export const requests=o=>o.requests??(o.request?[o.request]:[])
export const refunded=(o,line)=>requests(o).some(r=>r.line===line&&r.choice==='Refund'&&r.state==='Approved')
export const kept=o=>o.items.filter((_,i)=>!refunded(o,i))
export const closed=o=>o.issue==='Returned to sender'
export function settlement(o){
 const rows=o.items||[], gross=rows.reduce((n,i)=>n+i.price*i.qty,0)
 const returned=rows.reduce((n,i,j)=>n+(refunded(o,j)?i.price*i.qty:0),0)
 const ratio=closed(o)?1:gross?returned/gross:0
 const earned=o.earned??Math.floor(o.total/100)
 return {refund:Math.round(o.total*ratio),restore:Math.round((o.points||0)*ratio),earned:Math.floor(earned*(1-ratio)+1e-8),full:ratio===1}
}
export const net=o=>o.total-settlement(o).refund
