export const cats=['Graphic','Oversized','Striped','Essentials']
export const sizes=['S','M','L','XL','XXL']
export const initial=['Sunset Graphic Tee','Washed Black Oversized Tee','Scarlet Oversized Tee','Coastal Stripe Tee','Sage Everyday Tee','Classic White Tee','Vintage Racing Tee','Navy Stripe Tee','Sand Oversized Tee'].map((name,i)=>({id:i+1,name,cat:cats[[0,1,1,2,3,3,0,2,1][i]],price:[1499,1299,1599,1199,1799,1399,1499,1299,1699][i],stock:i===7?[0,0,0,0,0]:[3,7,8,5,2],img:'/tee-'+i+'.webp'}))
export function bill(items,rates=defaultRates){
 const qty=items.reduce((s,p)=>s+p.qty,0), subtotal=items.reduce((s,p)=>s+p.qty*p.price,0),discount=Math.round(subtotal*(qty>=3?rates.trio/100:qty>=2?rates.pair/100:0)),shipping=qty===1?49:0
 return {qty,subtotal,discount,shipping,total:subtotal-discount+shipping}
}
export const statuses=['Order placed','Confirmed','Packed','Shipped','Out for delivery','Delivered']

export const regions='Andaman and Nicobar Islands|Andhra Pradesh|Arunachal Pradesh|Assam|Bihar|Chandigarh|Chhattisgarh|Dadra and Nagar Haveli and Daman and Diu|Delhi|Goa|Gujarat|Haryana|Himachal Pradesh|Jammu and Kashmir|Jharkhand|Karnataka|Kerala|Ladakh|Lakshadweep|Madhya Pradesh|Maharashtra|Manipur|Meghalaya|Mizoram|Nagaland|Odisha|Puducherry|Punjab|Rajasthan|Sikkim|Tamil Nadu|Telangana|Tripura|Uttar Pradesh|Uttarakhand|West Bengal'.split('|')
export function offerTotal(items,coupon,rates){
 const base=bill(items,rates),eligible=base.subtotal-base.discount
 const saving=coupon&&coupon.active&&eligible>=coupon.minimum?Math.min(eligible,coupon.kind==='percent'?Math.round(eligible*coupon.value/100):coupon.value):0
 return {...base,coupon:saving?coupon.code:'',saving,total:base.total-saving}
}

export const defaultRates={pair:10,trio:15}
export const homeRows=Object.entries({
 vibes:'Pick your vibe',best:'Best sellers',combo:'Build your drip',club:'EXCLSV Club',fresh:'New in',reviews:'Verified reviews',why:'Why EXCLSV?'
}).map(([key,title])=>({key,title,show:['vibes','best','combo','club'].includes(key)}))
