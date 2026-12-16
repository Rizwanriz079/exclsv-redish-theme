const day=86400000,offset=19800000
export const periods=['Today','This week','This month','All time']
export const amount=rows=>rows.reduce((n,o)=>n+o.total,0)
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
