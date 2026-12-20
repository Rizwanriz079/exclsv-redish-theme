import {requests,kept,settlement} from '../app/sales'
import {point} from '../app/location'
import {accepts,zone} from '../app/coverage'
import {homeRows,defaultRates,sizes,cats,regions,statuses,bill,initial,offerTotal} from '../app/store'
export async function handleOrders(req,db,user){
 const send=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
 const fail=error=>send({error},400)
 if(req.headers.get('content-type')!=='application/json'||req.headers.get('sec-fetch-site')==='cross-site')return fail('Invalid request')
 const b=await req.json().catch(()=>null)
 if(!b||typeof b.action!=='string'||typeof b.session!=='string')return fail('Invalid request')
 const now=Date.now()
 const sql=(q,...args)=>db.prepare(q).bind(...args)
 // Fetch the shared settings and session in one round trip per request.
 const snapshot=new Map()
 const get=key=>snapshot.has(key)?snapshot.get(key):sql('SELECT * FROM records WHERE id=?',key).first()
 const save=(id,data,owner=uid)=>sql('INSERT INTO records VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data,ts=excluded.ts,owner=excluded.owner',id,owner,JSON.stringify(data),now)
 const guest=!user?.userId
 if(guest){
 if(!/^[a-f0-9]{64}$/.test(b.guestKey))return fail('Reload the store to continue as a guest')
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(b.guestKey))
 user={userId:'guest-'+Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join(''),displayName:'Guest',email:''}
 }
 const uid=user.userId
 const admin=!guest&&user.isOwner===true
 const {action,session}=b
 if(!/^[a-f0-9-]{36}$/.test(session))return fail('Refresh the page')
 const keys=['catalog','visit:'+session,'clubRules','team','shopPrefs','homeLayout']
 if(action==='load')keys.push('profile:'+uid,'saved:'+uid,'watch:'+uid,'ref:'+uid)
 if(['detail','discover'].includes(action))keys.push('recent:'+uid)
 const rows=await sql('SELECT * FROM records WHERE id IN ('+keys.map(()=>'?').join(',')+')',...keys).all()
 for(const k of keys)snapshot.set(k,null)
 for(const row of rows.results)snapshot.set(row.id,row)
 let raw=snapshot.get('catalog')
 snapshot.delete('catalog') // Migration writes below must read the new version.
 if(!raw){
  await sql("INSERT INTO records VALUES('catalog',?,?,?) ON CONFLICT DO NOTHING",uid,JSON.stringify(initial),now).run()
  raw=await get('catalog')
 }
 const oldNames=['Ivory Crochet Camp Shirt','Sky Stripe Oxford Shirt','Scarlet Resort Shirt','Black Boxy Shirt','Sage Linen Shirt','Classic White Poplin','Mocha Check Shirt','Midnight Navy Shirt','Sand Linen Shirt']
 if(raw.data.includes('Shirt')){
  const updated=JSON.parse(raw.data).map(p=>{
   const i=p.id-1
   if(!initial[i]||p.name!==oldNames[i]||p.img!=='/'+i+'.webp')return p
   const {name,cat,img}=initial[i]
   return {...p,name,cat,img}
  })
  if(JSON.stringify(updated)!==raw.data){
   await sql("UPDATE records SET data=? WHERE id='catalog' AND data=?",JSON.stringify(updated),raw.data).run()
   raw=await get('catalog')
  }
 }
 let products=JSON.parse(raw.data)
 // Rebuild legacy checkout-based counts once, under the same catalog guard as purchases.
 if(products.some(p=>!p.deliveredCounts)){
  const counts=new Map()
  const rows=await sql("SELECT data FROM records WHERE id LIKE 'purchase:%' AND (data::jsonb->>'status')='Delivered'").all()
  for(const row of rows.results)for(const i of kept(JSON.parse(row.data)))counts.set(i.id,(counts.get(i.id)||0)+i.qty)
  for(const p of products){p.sold=counts.get(p.id)||0;p.deliveredCounts=true}
  await sql("UPDATE records SET data=? WHERE id='catalog' AND data=?",JSON.stringify(products),raw.data).run()
  raw=await get('catalog')
  products=JSON.parse(raw.data)
 }
 async function saveOrder(row,o){
  const result=await db.batch([
   sql("UPDATE records SET data=? WHERE id=? AND data=? AND EXISTS(SELECT 1 FROM records WHERE id='catalog' AND data=?)",JSON.stringify(o),row.id,row.data,raw.data),
   sql("UPDATE records SET data=? WHERE id='catalog'",JSON.stringify(products))
  ])
  return result[0].meta.changes?send({ok:true,requests:requests(o)}):fail('Order or stock changed. Refresh and retry.')
 }
 function adjust(items,stock,sales){
  for(const i of items){
   const p=products.find(x=>x.id===i.id),index=sizes.indexOf(i.size)
   if(!p||index<0)continue
   p.stock[index]+=stock*i.qty
   p.sold=Math.max(0,(p.sold||0)+sales*i.qty)
  }
 }
 // Check current IDs and all previous tracking links in the same write statement.
 const freeId=`NOT EXISTS(SELECT 1 FROM records AS p WHERE p.id LIKE 'purchase:%'
 AND (upper((p.data::jsonb->>'id'))=? OR EXISTS(
 SELECT 1 FROM jsonb_array_elements_text(p.data::jsonb->'previousIds') AS a(value) WHERE upper(a.value)=?)))`
 const key='visit:'+session,old=await get(key)
 if(old&&old.owner!==uid)return send({error:'Account changed'},409)
 const prev=old?JSON.parse(old.data):{},abandoned=old&&prev.items?.length&&now-old.ts>=1800000
 if(action==='profile'){
 const profile=Object.fromEntries(['name','phone','street','city','state','pin'].map(k=>[k,String(b.profile?.[k]||'').trim()]))
 if(!profile.name||Object.values(profile).some(x=>x.length>180)||(profile.state&&!regions.includes(profile.state))||(profile.pin&&!/^[1-9][0-9]{5}$/.test(profile.pin))||(profile.phone&&!/^[0-9]{10}$/.test(profile.phone)))return fail('Check the profile name, mobile number and PIN code.')
 await save('profile:'+uid,profile).run()
 return send({profile})
 }
 const coupons=async()=> (await sql("SELECT data FROM records WHERE id LIKE 'voucher:%' ORDER BY ts DESC").all()).results.map(r=>JSON.parse(r.data))

 const read=async(k,f={})=>JSON.parse((await get(k))?.data||JSON.stringify(f))
 const purchases=async()=> (await sql("SELECT data FROM records WHERE owner=? AND id LIKE 'purchase:%'",uid).all()).results.map(r=>JSON.parse(r.data))
 const invite='CLUB'+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(uid))).slice(0,6),x=>x.toString(16).padStart(2,'0')).join('').toUpperCase()
 const club=await read('clubRules',{earn:1,spend:100,bonus:100,discount:100,minimum:500})
 const credit=async()=> (await sql("SELECT data FROM records WHERE id LIKE 'purchase:%' AND (data::jsonb->>'coupon')=? AND (data::jsonb->>'status')='Delivered'",invite).all()).results.map(r=>JSON.parse(r.data)).reduce((n,o)=>n+(settlement(o).full?0:o.refBonus??100),0)
 async function voucherFor(code){
 if(!/^[A-Z0-9_-]{3,24}$/.test(code))return null
 if(code==='WELCOME50'||/^CLUB[A-F0-9]{12}$/.test(code)){
 if(code===invite||(await purchases()).length)return null
 if(code!=='WELCOME50'&&!await get('invite:'+code))return null
 return {code,kind:'fixed',value:code==='WELCOME50'?50:club.discount,minimum:code==='WELCOME50'?500:club.minimum,active:true}
 }
 return read('voucher:'+code,null)
 }
 const team=await read('team',[])
 const staff=!guest&&team.includes(user.email.toLowerCase())
 if(action==='team'&&admin){
 const email=String(b.email).trim().toLowerCase()
 if(!/^[^@ ]+@[^@ ]+\.[^@ ]+$/.test(email))return fail('Enter a staff email')
 await save('team',b.remove?team.filter(e=>e!==email):[...new Set([...team,email])]).run()
 return send({ok:true})
 }
 if(action==='stock'&&(staff||admin)){
 const p=products.find(x=>x.id===b.id)
 if(!p||JSON.stringify(p.stock)!==JSON.stringify(b.previous)||!Array.isArray(b.stock)||b.stock.length!==5||!b.stock.every(x=>Number.isInteger(x)&&x>=0&&x<100000))return fail('Check stock or refresh inventory')
 p.stock=b.stock
 const result=await sql("UPDATE records SET data=? WHERE id='catalog' AND data=?",JSON.stringify(products),raw.data).run()
 return result.meta.changes?send({products}):fail('Refresh inventory')
 }
 if(action==='removeReferral'){
 await sql("DELETE FROM records WHERE id=? AND owner=?",'ref:'+uid,uid).run()
 return send({ok:true})
 }
 if(action==='redeem'){
 const code=String(b.code||'').trim().toUpperCase()
 const offer=await voucherFor(code)
 return offer?.active?send({offer}):fail('Invalid or inactive coupon.')
 }
 const prefs={origin:'Panniyankara, Calicut, Kerala, India',...await read('shopPrefs')}
 if(action==='pinCheck'){
 const {pin,source}=b
 if(typeof pin!=='string'||!/^[1-9][0-9]{5}$/.test(pin)||!['product','checkout'].includes(source))return fail('Invalid delivery check')
 const covered=accepts(pin,prefs)
 const product=source==='product'?products.find(p=>p.id===b.product&&!p.hidden):null
 if(source==='product'&&!product)return fail('Unknown tee')
 // A repeat in the same minute, on the same page and browser, counts once.
 const id=['pincheck',session,pin,product?.id||source,Math.floor(now/60000)].join(':')
 await sql('INSERT INTO records VALUES(?,?,?,?) ON CONFLICT DO NOTHING',id,session,JSON.stringify({pin,covered,source,tee:product?.name}),now).run()
 return send({ok:true})
 }

 const balance=os=>os.reduce((n,o)=>n+(o.status==='Delivered'?settlement(o).earned:0)+settlement(o).restore-(o.points||0),0)
 const views=['detail','discover'].includes(action)?await read('recent:'+uid,[]):[]
 const layout=await read('homeLayout',{rows:homeRows,rates:defaultRates})
 // Keep saved ordering and titles while retiring old sections.
 layout.rows=layout.rows.filter(row=>homeRows.some(r=>r.key===row.key))
 if(!layout.vibeFirst)layout.rows=homeRows.map(r=>({...r,...layout.rows.find(x=>x.key===r.key),show:r.show}))
 if(action==='layout'&&admin){
  const {rows,rates}=b
  if(!Array.isArray(rows)||rows.length!==homeRows.length||!homeRows.every(r=>rows.some(x=>x?.key===r.key))||!rows.every(r=>typeof r.title==='string'&&r.title.trim()&&r.title.length<=48&&typeof r.show==='boolean'&&(!r.image||/^\/photos\?id=[a-f0-9-]{36}$/.test(r.image))))return fail('Check section names and images')
  if(![rates?.pair,rates?.trio].every(n=>Number.isInteger(n)&&n>=1&&n<=100)||rates.pair>rates.trio)return fail('Choose 1–100% with the larger discount on three tees')
  await save('homeLayout',{vibeFirst:true,rows:rows.map(({key,title,show,image})=>({key,title:title.trim(),show,image:image||''})),rates:{pair:rates.pair,trio:rates.trio}}).run()
  return send({ok:true})
 }
 if(action==='discover'){
  const ratings=(await sql("SELECT data,split_part(id,':',2) AS product FROM records WHERE id LIKE 'review:%' ORDER BY ts DESC LIMIT 8").all()).results.map(r=>({...JSON.parse(r.data),product:Number(r.product)}))
  const counts=(await sql("SELECT (data::jsonb->>'id') AS product,count(*) AS n FROM records WHERE id LIKE 'seen:%' GROUP BY product").all()).results
  return send({ratings,recent:views,counts:Object.fromEntries(counts.map(r=>[r.product,r.n])),layout,prefs})
 }
 if(action==='detail'){
  const p=products.find(x=>x.id===b.id&&!x.hidden)
  if(!p)return fail('Product unavailable')
  await sql("INSERT INTO records VALUES(?,?,?,?) ON CONFLICT DO NOTHING",'seen:'+p.id+':'+uid,uid,JSON.stringify({id:p.id}),now).run()
  await save('recent:'+uid,[p.id,...views.filter(i=>i!==p.id)].slice(0,9)).run()
  const reviews=(await sql("SELECT data FROM records WHERE id LIKE ? ORDER BY ts DESC LIMIT 30",'review:'+p.id+':%').all()).results.map(r=>JSON.parse(r.data))
  return send({reviews,recent:views.filter(i=>i!==p.id),eligible:(await purchases()).some(o=>o.status==='Delivered'&&o.items.some(i=>i.id===p.id))})
 }
 if(action==='review'){
  if(!(await purchases()).some(o=>o.status==='Delivered'&&o.items.some(i=>i.id===b.id)))return fail('Only delivered purchases can be reviewed')
  if(![1,2,3,4,5].includes(b.rating)||!b.text?.trim()||b.photo&&(!/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(b.photo)||b.photo.length>90000))return fail('Check your review and photo')
  await save('review:'+b.id+':'+uid,{rating:b.rating,text:b.text.slice(0,600),photo:b.photo||'',date:now}).run()
  return send({ok:true})
 }
 if(action==='watch'){
  const p=products.find(x=>x.id===b.id)
  if(!p||!sizes.includes(b.size)||p.stock[sizes.indexOf(b.size)])return fail('Choose a sold-out size')
  await save('watch:'+uid,{...await read('watch:'+uid),[b.id+'-'+b.size]:true}).run()
  return send({ok:true})
 }
 if(['request','decision','receive'].includes(action)){
  if(!String(b.key).startsWith('purchase:'))return fail('Invalid order')
  const row=await get(b.key)
  if(!row||(!admin&&row.owner!==uid))return fail('Order unavailable')
  const o=JSON.parse(row.data)
  const line=b.line,item=o.items[line]
  if(!Number.isInteger(line)||!item||o.status!=='Delivered')return fail('Select a delivered item')
  o.requests=requests(o)
  delete o.request
  const r=o.requests.find(x=>x.line===line)
  if(action==='request'){
   const reason=String(b.reason||'').trim().slice(0,300)
   if(row.owner!==uid||r||!reason||!['Refund',...sizes].includes(b.choice)||item.size===b.choice)return fail('Check the item, size and reason')
   o.requests.push({line,choice:b.choice,reason,state:'Pending',at:now})
  }else if(action==='decision'){
   if(!admin||r?.state!=='Pending'||!['Approved','Declined'].includes(b.state))return fail('Request unavailable')
   if(b.state==='Approved'){
    if(r.choice==='Refund')adjust([item],0,-1)
    else{
     const replacement=products.find(p=>p.id===item.id),index=sizes.indexOf(r.choice)
     if(!replacement||index<0||replacement.stock[index]<item.qty)return fail('Replacement size unavailable')
     replacement.stock[index]-=item.qty
    }
   }
   r.state=b.state
   r.decided=now
  }else{
   if(!admin||r?.state!=='Approved'||r.received)return fail('Return unavailable')
   adjust([item],1,0)
   r.received=now
  }
  return saveOrder(row,o)
 }
 if(action==='prefs'&&admin){
  const handle=String(b.handle||'').trim().replace(/^@/,'')
  if(handle&&!/^[a-zA-Z0-9_.]{1,30}$/.test(handle))return fail('Check Instagram handle')
  const {phone,days,drop,banners,headline}=b
  const pins=String(b.pins||'').trim()
  if(!['kerala','custom'].includes(b.zone)||b.zone==='custom'&&(!pins||pins.length>12000||pins.split(',').some(x=>! /^[1-9][0-9]{0,5}$/.test(x.trim()))))return fail('Enter valid comma-separated PIN codes or prefixes')
  if(phone&&!/^[0-9]{10,15}$/.test(phone)||pins&& !/^[0-9, ]+$/.test(pins)||!Number.isInteger(days)||days<1||days>90||!Array.isArray(banners)||banners.some(u=>u&&!/^\/photos\?id=[a-f0-9-]{36}$/.test(u)))return fail('Check your settings')
  await save('shopPrefs',{origin:String(b.origin||'').trim().slice(0,200)||'Panniyankara, Calicut, Kerala, India',handle,phone,zone:b.zone,pins,days,drop,banners,headline:String(headline).slice(0,100)}).run()
  return send({ok:true})
 }
 if(action==='expense'&&admin){
  if(!b.label?.trim()||!Number.isFinite(b.amount)||b.amount<=0)return fail('Check expense')
  await save('expense:'+crypto.randomUUID(),{label:b.label.slice(0,80),amount:b.amount,category:b.category}).run()
  return send({ok:true})
 }

 if(action==='load')await sql('INSERT INTO records VALUES(?,?,?,?) ON CONFLICT DO NOTHING','invite:'+invite,uid,'{}',now).run()
 if(action==='load'){
 const ref=String(b.ref||'').trim().toUpperCase()
 if(/^CLUB[A-F0-9]{12}$/.test(ref)&&await voucherFor(ref))await save('ref:'+uid,{code:ref}).run()
 if(ref)snapshot.delete('ref:'+uid)
 const referral=await voucherFor((await read('ref:'+uid)).code||'')
 const history=await purchases()
 return send({guest,club,referral,layout,prefs,staff,invite,first:!history.length,watch:await read('watch:'+uid),points:balance(history)+await credit(),profile:JSON.parse((await get('profile:'+uid))?.data||'{}'),admin,products,name:user.displayName,email:user.email,cart:prev.cart||[],saved:JSON.parse((await get('saved:'+uid))?.data||'[]')})
 }
 if(action==='save'){await save('saved:'+uid,b.ids.filter(x=>Number.isInteger(x)).slice(0,500)).run();return send({ok:true})}
 if(action==='visit'||action==='buy'){
 const items=[],seen=new Set()
 for(const {id,size,qty} of b.cart){
 const p=products.find(x=>x.id===id),i=sizes.indexOf(size)
 if(!p||i<0||seen.has(id+size)||!Number.isInteger(qty)||qty<1||qty>100)return fail('Check your bag')
 if(action==='buy'&&(qty>p.stock[i]||p.hidden))return fail(p.name+' is unavailable in this quantity. Update your bag.')
 seen.add(id+size);items.push({img:p.img,name:p.name,id,size,qty,price:p.price})
 if(action==='buy'){p.stock[i]-=qty}
 }
 const fresh=old&&now-old.ts>=1800000
 const area=[req.cf?.city,req.cf?.region,req.cf?.country].filter(Boolean).join(', ')
 const identity={area:area||(!fresh&&prev.area)||'',email:user.email,name:user.displayName,entered:fresh||!old?now:prev.entered||null}
 const data={viewed:!!(b.product||(!fresh&&prev.viewed)),checkout:!!(b.page==="Checkout"||(!fresh&&prev.checkout)),...identity,items,cart:b.cart,page:String(b.page).slice(0,80),added:!!((!fresh&&prev.added)||items.length),returned:!!(items.length&&((!fresh&&prev.returned)||(abandoned&&items.some(i=>prev.items.some(j=>i.id===j.id&&i.size===j.size))))),...bill(items,layout.rates)}
 if(action==='visit'){
 if(fresh)await db.batch([sql("INSERT INTO records SELECT ?,owner,data,ts FROM records WHERE id=? AND ts=? ON CONFLICT DO NOTHING",'past:'+session+':'+old.ts,key,old.ts),save(key,data)])
 else await save(key,data).run()
 return send({ok:true,products,layout,prefs})
 }
 const paymentMethod=b.paymentMethod??'cash'
 if(!['cash','upi'].includes(paymentMethod))return fail('Choose cash or UPI on delivery')
 const address=b.address
 if(address?.coordinates&&!point(address.coordinates))return fail('Enter Indian latitude, longitude or clear the delivery pin')
 if(address&&typeof address==='object')address.coordinates=point(address.coordinates)?.join(',')||''
 if(address&&typeof address==='object')address.landmark=String(address.landmark||'').trim().slice(0,150)
 if(!regions.includes(address?.state)||address.country!=='India'||! /^[1-9][0-9]{5}$/.test(address.pin))return fail('Select an Indian state or union territory and enter a valid six-digit PIN code.')
 if(!items.length||!['name','phone','street','city','state','pin'].every(k=>typeof address?.[k]==='string'&&address[k].trim()&&address[k].length<250)||!/^\d{10}$/.test(address.phone)||!/^\d{6}$/.test(address.pin))return fail('Please check your delivery details')
 const code=String(b.coupon||'').toUpperCase().trim()
 const voucher=await voucherFor(code)
 const totals=offerTotal(items,voucher,layout.rates)
 if(code&&!totals.coupon)return fail('Coupon unavailable or minimum not reached. Refresh checkout.')
 if(!accepts(address.pin,prefs,address.state))return fail('We don’t deliver to this area yet. We hope to reach you soon!')
 const points=b.points||0
 if(!Number.isInteger(points)||points<0||points>totals.total||points>balance(await purchases())+await credit())return fail('Refresh your Club points')
 totals.total-=points
 if(totals.total!==b.total)return fail('Price changed. Reload to review your total.')
 const id='EX'+crypto.randomUUID().slice(0,8).toUpperCase()
 const order={id,origin:prefs.origin||'',earned:Math.floor(totals.total/club.spend)*club.earn,refBonus:code.startsWith("CLUB")?club.bonus:0,points,gift:b.gift?String(b.gift).slice(0,180):"",address,paymentMethod,email:user.email,items,...totals,recovered:data.returned,status:statuses[0],date:now,events:[{status:statuses[0],at:now}]}
 const result=await db.batch([
 sql("UPDATE records SET data=?,ts=? WHERE id='catalog' AND data=? AND NOT EXISTS(SELECT 1 FROM records WHERE id=?) AND "+freeId,JSON.stringify(products),now,raw.data,'purchase:'+b.token,id,id),
 sql('INSERT INTO records VALUES(?,?,?,?)','purchase:'+b.token,uid,JSON.stringify(order),now),
 sql('INSERT INTO records VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data,ts=excluded.ts,owner=excluded.owner',key,uid,JSON.stringify({...identity,viewed:data.viewed,checkout:true,items:[],cart:[],page:'Confirmation',added:true,total:0}),now)])
 if(!result[0].meta.changes)return fail('Order or inventory changed. Check My orders before retrying.')
 return send({order,products})
 }
 function normalize(o){
 if(!o.items||!o.date||!o.status)return o
 const events=o.events||[]
 if(events[0]?.status==='Order placed')return o
 const later=events.filter(e=>e.status!=='Confirmed'||e.at>o.date)
 return {...o,status:o.status==='Confirmed'&&!later.length?'Order placed':o.status,events:[{status:'Order placed',at:o.date},...later]}
 }
 const list=async(q,...args)=>(await sql(q,...args).all()).results.map(r=>({...normalize(JSON.parse(r.data)),ts:r.ts,key:r.id}))
 if(action==='orders')return send({club,points:balance(await purchases())+await credit(),orders:await list("SELECT * FROM records WHERE owner=? AND id LIKE 'purchase:%' ORDER BY ts DESC",uid)})
 if(action==='tickets')return send({tickets:await list("SELECT * FROM records WHERE owner=? AND id LIKE 'msg:%' ORDER BY ts DESC",uid)})
 if(action==='contact'){if(!b.message?.trim())return fail('Enter your message');await save('msg:'+crypto.randomUUID(),{message:b.message.slice(0,1500),email:user.email}).run();return send({ok:true})}
 if(!admin)return send({error:'Access denied'},403)
 if(action==='clubRules'){
 const rules={}
 for(const k of ['earn','spend','bonus','discount','minimum']){
 const n=b.rules?.[k]
 if(!Number.isSafeInteger(n)||n<(['bonus','earn'].includes(k)?0:1)||n>100000)return fail('Check reward amounts')
 rules[k]=n
 }
 if(rules.earn>rules.spend||rules.discount>rules.minimum)return fail('Points cannot exceed spend and discount cannot exceed the minimum.')
 await save('clubRules',rules).run()
 return send({ok:true})
 }
 if(action==='renameOrder'){
  const id=String(b.id||'').trim().toUpperCase()
  if(!/^purchase:.+/.test(b.key)||!(/^[A-Z0-9][A-Z0-9-]{2,23}$/).test(id))return fail('Use 3–24 letters, digits or hyphens. Start with a letter or digit.')
  const row=await get(b.key)
  if(!row)return fail('Order unavailable')
  const o=JSON.parse(row.data)
  if(o.id!==b.current)return fail('Order ID changed. Refresh and try again.')
  if(o.id===id)return send({id})
  o.previousIds=[...(o.previousIds||[]),o.id]
  o.id=id
  const result=await sql('UPDATE records SET data=? WHERE id=? AND data=? AND '+freeId,JSON.stringify(o),b.key,row.data,id,id).run()
  return result.meta.changes?send({id}):fail('ID already used or order changed. Refresh and choose a new ID.')
 }
 if(action==='reply'&&b.key?.startsWith('msg:')&&b.reply?.trim()){
 await sql("UPDATE records SET data=(data::jsonb||jsonb_build_object('reply',?::text,'answered',?::bigint))::text WHERE id=?",b.reply.slice(0,1200),now,b.key).run()
 return send({ok:true})}
 if(action==='voucher'){
 const {code,kind,value,minimum,active}=b.offer
 if(code==='WELCOME50'||code.startsWith('CLUB')||!/^[A-Z0-9_-]{3,24}$/.test(code)||!['percent','fixed'].includes(kind)||!Number.isInteger(value)||value<1||value>(kind==='percent'?100:100000)||!Number.isInteger(minimum)||minimum<0)return fail('Check code, discount and minimum spend')
 await save('voucher:'+code,{code,kind,value,minimum,active:!!active}).run()
 return send({ok:true})
 }
 if(action==='dashboard'){
 let demand=null
 if(b.areas){
 const since=b.days===7||b.days===30?now-b.days*86400000:0
 const checks=(await sql(`SELECT (data::jsonb->>'pin') pin, COUNT(*) checks, COUNT(DISTINCT owner) browsers,
 SUM(CASE WHEN (data::jsonb->>'covered')='false' THEN 1 ELSE 0 END) outside,
 SUM(CASE WHEN (data::jsonb->>'source')='checkout' THEN 1 ELSE 0 END) checkout, MAX(ts) latest
 FROM records WHERE id LIKE 'pincheck:%' AND ts>=? GROUP BY pin ORDER BY outside DESC,checks DESC,latest DESC`,since).all()).results
 const recent=(await sql("SELECT data,ts FROM records WHERE id LIKE 'pincheck:%' AND ts>=? ORDER BY ts DESC LIMIT 20",since).all()).results.map(r=>({...JSON.parse(r.data),ts:r.ts}))
 const unique=(await sql("SELECT COUNT(DISTINCT owner) n FROM records WHERE id LIKE 'pincheck:%' AND ts>=?",since).first()).n
 demand={checks,recent,unique,days:since?b.days:0}
 }

 const people=new Map(),orders=[],visits=[],past=[]
 const records=(await sql("SELECT * FROM records WHERE id LIKE 'profile:%' OR id LIKE 'purchase:%' OR id LIKE 'visit:%' OR id LIKE 'past:%' ORDER BY ts DESC").all()).results
 for(const row of records){
 const data=normalize(JSON.parse(row.data)),person=row.owner
 if(!people.has(person))people.set(person,{person})
 const p=people.get(person)
 if(row.id.startsWith('profile:')){for(const k of ['name','email','phone','city'])if(data[k])p[k]=data[k];continue}
 p.email ||= data.email
 p.name ||= data.name||data.address?.name
 p.city ||= data.address?.city
 p.phone ||= data.address?.phone
 const item={...data,key:row.id,person,ts:row.ts}
 if(row.id.startsWith('purchase:'))orders.push(item)
 else if(row.id.startsWith('visit:'))visits.push(item)
 else past.push({area:data.area,key:row.id,person,ts:row.ts,viewed:data.viewed,checkout:data.checkout,entered:data.entered,page:data.page,items:[],total:0,added:data.added})
 }
 const viewCounts=Object.fromEntries((await sql("SELECT (data::jsonb->>'id') AS product, COUNT(*) AS n FROM records WHERE id LIKE 'seen:%' GROUP BY product").all()).results.map(r=>[r.product,r.n]))
 const inviters=Object.fromEntries((await sql("SELECT id,owner FROM records WHERE id LIKE 'invite:%'").all()).results.map(r=>[r.id.slice(7),r.owner]))
 const pendingRefs=(await sql("SELECT owner, data, ts FROM records WHERE id LIKE 'ref:%' ORDER BY ts DESC").all()).results.filter(r=>!orders.some(o=>o.person===r.owner)).map(r=>({person:r.owner,coupon:JSON.parse(r.data).code,status:'Signed in · no order',date:r.ts}))
 return send({demand,club,inviters,pendingRefs,layout,prefs,team,viewCounts,expenses:await list("SELECT * FROM records WHERE id LIKE 'expense:%' ORDER BY ts DESC"),offers:await coupons(),products,visits,past,people:[...people.values()],orders,messages:await list("SELECT * FROM records WHERE id LIKE 'msg:%' ORDER BY ts DESC"),now})
 }
 if(action==='exception'&&String(b.key).startsWith('purchase:')){
  const row=await get(b.key)
  if(!row)return fail('Order unavailable')
  const order=JSON.parse(row.data)
  const next={'Normal':['Attempt failed'],'Attempt failed':['Retry scheduled','Returning to sender'],'Retry scheduled':['Attempt failed','Normal'],'Returning to sender':['Returned to sender']}
  if(!['Shipped','Out for delivery'].includes(order.status)||!next[order.issue||'Normal']?.includes(b.issue))return fail('Check the delivery stage')
  order.issue=b.issue
  order.issueLog=[...(order.issueLog||[]),{at:now,issue:b.issue}]
  if(b.issue==='Returned to sender')adjust(order.items,1,0)
  return saveOrder(row,order)
 }
 if(action==='status'&&statuses.includes(b.status)&&typeof b.key==='string'&&b.key.startsWith('purchase:')){
  const row=await get(b.key)
  if(!row)return fail('Order not found')
  const order=normalize(JSON.parse(row.data))
  if(order.issue&&order.issue!=='Normal')return fail('Resolve delivery exception before updating')
  const place=typeof b.place==='string'?b.place.trim():''
  if(place.length>100)return fail('Use a shorter location')
  const events=order.events||[{status:statuses[0],at:order.date}]
  const step=statuses.indexOf(b.status)
  if(step>statuses.indexOf(order.status)+1)return fail('Complete the previous step first')
  if(step<2&&place)return fail('Add a checkpoint after packing')
  if(step<statuses.indexOf(order.status))return fail('The order has already advanced. Refresh the page.')
  const tracking=String(b.tracking||'').trim().toUpperCase()
  if(tracking){
   if(step<3||! /^[A-Z0-9]{8,30}$/.test(tracking))return fail('Select Shipped and enter a valid postal ID')
   order.tracking=tracking
  }
  if(b.days){
   const days=Number(b.days)
   if(!step||!Number.isInteger(days)||days<1||days>90)return fail('Enter 1 to 90 days')
   order.days=days
   order.eta=(events.find(e=>e.status==='Confirmed')?.at||now)+days*86400000
  }
  if(b.coordinates){
   if(!point(b.coordinates))return fail('Check the delivery coordinates')
   order.address.coordinates=point(b.coordinates).join(',')
  }
  if(b.dispatch){
   if(!point(b.dispatch))return fail('Check the store coordinates')
   order.origin=point(b.dispatch).join(',')
  }
  if(order.status===b.status&&!place&&!tracking&&!b.days&&!b.coordinates&&!b.dispatch)return send({ok:true})
  if(!step&&place)return fail('Add a location once packed')
  order.events=order.status===b.status&&!place?events:[...events,{status:b.status,at:now,...(place?{place}:{})}]
  if(step===5&&order.status!=='Delivered')adjust(order.items,0,1)
  order.status=b.status
  return saveOrder(row,order)
 }
 if(action==='edit'){
 const p=b.product,i=products.findIndex(x=>x.id===p.id)
 if(p.images&&(!Array.isArray(p.images)||p.images.length>8||p.images.some(x=>typeof x!=='string'||! /^(https:\/\/|\/(?!\/))/.test(x))))return fail('Check gallery links')
 if(!p.name?.trim()||!cats.includes(p.cat)||!Number.isInteger(p.price)||p.price<=0||!/^([/]|https:\/\/)/.test(p.img)||p.stock.length!==5||!p.stock.every(n=>Number.isInteger(n)&&n>=0))return fail('Check price, photo and stock')
 if(i<0)products.unshift({...p,id:now,sold:0,deliveredCounts:true});else {if(JSON.stringify(products[i])!==JSON.stringify(b.original))return fail('Stock changed. Reopen the product.');products[i]={...p,sold:products[i].sold,deliveredCounts:true}}
 const res=await sql("UPDATE records SET data=? WHERE id='catalog' AND data=?",JSON.stringify(products),raw.data).run()
 return res.meta.changes?send({products}):fail('Reload and retry')
 }
 return fail('Unknown action')
}
