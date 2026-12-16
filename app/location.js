export function point(value){
 const match=String(value||'').trim().match(/^(\d{1,2}(?:\.\d+)?)\s*,\s*(\d{1,2}(?:\.\d+)?)$/)
 if(!match)return null
 const [,lat,lon]=match.map(Number)
 return lat>=6&&lat<=38&&lon>=68&&lon<=98?[lat,lon]:null
}
export function dispatchPoint(value){
 return point(value)||(/^panniyankara\s*,\s*(calicut|kozhikode)/i.test(value)?[11.224822,75.79564]:null)
}
