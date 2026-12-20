'use client'
import RiderMap from './RiderMap'
import {orderPDF} from './document'
import {accepts,zone} from './coverage'
import celebration from './celebrate'
import {Children,useRef,useState as state,useEffect as effect} from 'react'
import {LocateFixed,FileText,Pencil,RotateCcw,MessageCircle,ChevronRight,Search,UserRound,Heart,ShoppingBag,MapPin,Truck,Clock,Menu,X,SlidersHorizontal,Plus,Minus,Check,Trash2,Pause,Play} from 'lucide-react'
import {net,kept,closed,requests,settlement,report,periods,amount,delivered} from './sales'
import {budgets,matches} from './filters'
import {homeRows,defaultRates,offerTotal,cats,sizes,regions,initial,bill,statuses} from './store'
const money=n=>'₹'+n.toLocaleString('en-IN'),sum=p=>p.stock.reduce((a,b)=>a+b,0),when=t=>new Date(t).toLocaleString('en-IN')
const info={'Our story':'EXCLSV is a collection of T-shirts for everyday wear, from bold graphic prints to relaxed oversized fits.','Shipping':'Standard delivery within India costs ₹49 for one T-shirt. Two or more T-shirts ship free. Your order status is available in My orders.','Returns':'For a return request, send your order number and the reason through Contact. Keep the T-shirt unworn with tags intact until your request is reviewed.','Privacy':'We use a guest identifier saved in this browser or your existing account for your wishlist, browsing history, stock alerts, rewards and orders. Opening an invitation while signed in links the referral code to your account. The store owner can see both accounts and referral status. Remove the code in your bag before ordering to unlink it. Product reviews and review photos are visible to other shoppers. The tracking map uses OpenStreetMap tiles and may look up the six-digit delivery PIN with Pincodez. Google Maps can show a checkpoint. Locating the address or opening directions shares the destination address and landmark with Google Maps. We store a browser identifier, page activity, bag contents and timestamps for store analytics. We count delivery PIN searches by browser, time and product or checkout. When available, we use approximate network location to count visits by area. Only the store owner can see the area report. Delivery details are saved when you place an order. Contact us about your data.','Terms':'This private store is a preview. Prices and stock are examples. Ordering is currently paused. No payments are collected or products dispatched.'}
const slides=[['The Tee','Edit.','Shop now','Shop','/exclsv.webp'],['Oversized','Tees.','Shop now','Oversized','/ex-oversized.webp'],['Graphic','Tees.','Shop now','Graphic','/ex-graphic.webp']]
// Before the store responds the local cart contains only new additions.
function mergeBag(existing,pending,products){
 const merged=existing.map(item=>({...item}))
 for(const item of pending){
  const tee=products.find(p=>p.id===item.id)
  const match=merged.find(c=>c.id===item.id&&c.size===item.size)
  const left=tee&&!tee.hidden?tee.stock[sizes.indexOf(item.size)]:0
  if(match)match.qty+=Math.max(0,Math.min(item.qty,left-match.qty))
  else if(left>0)merged.push({...item,qty:Math.min(item.qty,left)})
 }
 return merged
}
function go(x){
 if(location.pathname.startsWith('/x-')&&!x.startsWith('Admin')){location.assign('/#'+encodeURIComponent(x));return}location.hash=encodeURIComponent(x)}
let previewMode=false
async function api(action,data={}){
 if(previewMode&&action==='save'){localStorage.setItem('previewSaved',JSON.stringify(data.ids));return {}}
 if(previewMode&&action==='visit'){localStorage.setItem('previewCart',JSON.stringify(data.cart));return {}}
 const session=localStorage.excelsId ||= crypto.randomUUID()
 const guestKey=localStorage.exclsvGuest ||= (crypto.randomUUID()+crypto.randomUUID()).replaceAll('-','')
 const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,session,guestKey,...data})})
 if(r.status===401){
 window.dispatchEvent(new Event('store-auth'))
 throw Error('Sign in to continue')
 }
 if(r.status===409&&action==='load'&&!data.retry){localStorage.excelsId=crypto.randomUUID();return api('load',{...data,retry:true})}
 const result=await r.json()
 if(!r.ok)throw Error(result.error)
 if(action==='load')previewMode=!!result.preview
 if(action==='load'&&result.preview){
  try{
   const cart=JSON.parse(localStorage.previewCart||'[]'),saved=JSON.parse(localStorage.previewSaved||'[]')
   if(Array.isArray(cart))result.cart=cart.filter(i=>initial.some(p=>p.id===i?.id)&&sizes.includes(i.size)&&Number.isInteger(i.qty)&&i.qty>0&&i.qty<=100)
   if(Array.isArray(saved))result.saved=saved.filter(Number.isInteger)
  }catch{}
 }
 return result
}
const Btn=({to,children,...props})=><button onClick={()=>go(to)} {...props}>{children||to}</button>
const stamp=t=>new Intl.DateTimeFormat('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',timeZone:'Asia/Kolkata'}).format(t)+' IST'
function Approved(){
 const host=useRef(null)
 effect(()=>{
 let gone=false,player
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 import('./lottie-light').then(({default:lottie})=>{
 if(gone||!host.current)return
 player=lottie.loadAnimation({container:host.current,renderer:'svg',loop:false,autoplay:true,animationData:structuredClone(celebration)})
 }).catch(()=>{})
 return ()=>{gone=true;player?.destroy()}
 },[])
 return <div role="status" className="approved"><div aria-hidden="true" className="celebration"><Check/><div ref={host}/></div><h2>Order confirmed!</h2><p>We’re getting your tees ready.</p></div>
}
function DeliveryPin(){
 const [value,set]=state(''),[note,msg]=state(''),[finding,locating]=state(false)
 const request=useRef(0)
 function change(pin){
  request.current++
  locating(false)
  set(pin)
  msg('')
 }
 function locate(){
  const id=++request.current
  function error(e){
   if(id!==request.current)return
   locating(false)
   msg(e?.code===1?'Location access is off. Enter your address below or allow location in browser settings.':'Couldn’t locate you. Try again or enter your address below.')
  }
  if(!navigator.geolocation)return error()
  locating(true)
  msg('')
  try{
   navigator.geolocation.getCurrentPosition(({coords:c})=>{
    if(id!==request.current)return
    change(c.latitude.toFixed(6)+','+c.longitude.toFixed(6))
    msg('Pin added. Check the map and complete the address below.')
   },error,{enableHighAccuracy:true,timeout:10000,maximumAge:0})
  }catch{error()}
 }
 return <div className="gpsPanel">
  <button type="button" className="locateDelivery" disabled={finding} onClick={locate}>
   <span><LocateFixed size={21}/></span>
   <strong>{finding?'Finding your location…':value?'Update my location':'Use my current location'}</strong>
   <ChevronRight size={19}/>
  </button>
  <div className="gpsHint" role="status">{finding?'Waiting for your device…':note||'Optional · Add a GPS pin if you’re at the delivery address.'}</div>
  {value&&<div className="gpsTools"><a target="_blank" rel="noreferrer" href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(value)}><MapPin size={16}/>Check on Maps ↗</a><button type="button" onClick={()=>change('')}>Remove pin</button></div>}
  <details><summary>{value?'Edit coordinates':'Enter coordinates manually'}</summary>
   <label>Latitude, longitude<input name="coordinates" placeholder="Latitude, longitude" value={value} onChange={e=>change(e.target.value)} autoComplete="off"/></label>
  </details>
 </div>
}
function DeliveryAddress({me}){
 const profile=me.profile||{}
 return <div className="deliveryCard">
  <h2>Delivery address</h2>
  <input type="hidden" name="country" value="India"/>
  <DeliveryPin/>
  <h3><UserRound size={17}/>Contact details</h3>
  <div className="recipientFields">
   <label>Full name<input required name="name" autoComplete="name" placeholder="First and last name" maxLength={200} defaultValue={profile.name||''}/></label>
   <label>Mobile number<input required name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="10-digit mobile number" maxLength={10} pattern="[0-9]{10}" defaultValue={profile.phone||''}/></label>
  </div>
  <h3><MapPin size={17}/>Shipping details</h3>
  <label>House, street and locality<input required name="street" autoComplete="street-address" placeholder="House or flat no., street, area" maxLength={200} defaultValue={profile.street||''}/></label>
  <label>Nearby landmark <small>(optional)</small><input name="landmark" maxLength={150} placeholder="Opposite the post office"/></label>
  <div className="postalFields">
   <label>City<input required name="city" autoComplete="address-level2" placeholder="City or town" maxLength={200} defaultValue={profile.city||''}/></label>
   <DeliveryFields key={zone(me.prefs)} me={me}/>
  </div>
 </div>
}
function Journey({order:o,origin}){
 const stage=statuses.indexOf(o.status)
 const events=o.events||[{status:'Order placed',at:o.date}]
 const last=[...events].reverse().find(e=>e.place)
 const area=[o.address.city,o.address.state,o.address.pin,'India'].filter(Boolean).join(', ')
 const [coords,setCoords]=state(null)
 const routeKey=[origin,o.address.pin,o.address.coordinates].join('|')
 const [destination,showDestination]=state(true)
 const useHub=!!last&&!destination&&o.status!=='Delivered'
 const label=useHub?last.place.replace(/,? *India$/i,'')+', India':area
 const query=encodeURIComponent(label)
 return <div className="journey">
 {o.issue&&o.issue!=='Normal'?<h3>{o.issue}</h3>:<div className="milestone">{stage===0?<Clock/>:stage===5?<Check/>:<Truck/>}<div><b>{['Awaiting store confirmation','Order confirmed','Packed for dispatch','Shipped','Out for delivery','Delivered'][stage]}</b><div>{['Your order is with the store for review.','The store accepted your order. Packing is next.','Your parcel is ready for courier pickup.','Your parcel is with the courier.','Your parcel is on its way to your address.','Delivery has been completed.'][stage]}</div></div></div>
 }<ol className="timeline">{statuses.map((s,i)=>{
 const event=events.find(e=>e.status===s)
 return <li key={s} className={i===stage?'current':i<stage?'past':''} aria-current={i===stage?'step':undefined}>
 <span>{s}</span>{i>stage&&<small>Pending</small>}{event&&<time dateTime={new Date(event.at).toISOString()}>{stamp(event.at)}</time>}
 </li>
 })}</ol>
 {stage>=0&&!closed(o)&&<div className="mapPanel">
 <div className="mapToolbar"><b><MapPin size={18}/>{useHub?'Checkpoint':'Delivery to '+o.address.name}</b>
 {last&&stage<5&&<button className="under" onClick={()=>showDestination(!destination)}>{useHub?'Show delivery area':'Show checkpoint'}</button>}</div>
 {useHub&&<p>{label}</p>}
 {useHub&&<p>Reported {stamp(last.at)}</p>}
 {useHub?<iframe loading="lazy" title={'Checkpoint '+label} referrerPolicy="no-referrer" src={'https://maps.google.com/maps?q='+query+'&region=IN&gl=IN&z=12&output=embed'}/>:<RiderMap key={routeKey} routeKey={routeKey} onPoints={setCoords} origin={origin} name={o.address.name} city={o.address.city} pin={o.address.pin} destination={o.address.coordinates} stage={stage}/>}
 {!useHub&&coords?.key===routeKey&&<div className="routeTools"><a target="_blank" rel="noopener noreferrer" href={'https://www.google.com/maps/dir/?api=1&travelmode=driving&origin='+coords.start+'&destination='+coords.end}>Directions ↗</a></div>}
 {last&&<section><b>Checkpoint history</b>{events.filter(e=>e.place).slice().reverse().map(e=><p key={e.at}>{e.status} · {e.place} · {stamp(e.at)}</p>)}</section>}
 </div>}
 </div>
}
function Support({page,orders,me,fail}){
 const [tickets,setTickets]=state([]),[sent,Sent]=state(false),[sending,Sending]=state(false)
 const returns=page==='Returns',shipping=page==='Shipping'
 const load=()=>api('tickets').then(d=>setTickets(d.tickets)).catch(fail)
 effect(()=>{if(!me)return;load();const timer=setInterval(()=>{if(!document.hidden)load()},15000);return ()=>clearInterval(timer)},[me])
 async function submit(e){
 e.preventDefault();const form=e.currentTarget,data=Object.fromEntries(new FormData(form))
 if(!data.message.trim())return fail(Error('Enter a message'))
 Sending(true)
 try{await api('contact',{message:[returns?'Return request':'Support',data.order,data.reason,data.message].filter(Boolean).join(' · ')});form.reset();Sent(true);await load()}catch(e){fail(e)}finally{Sending(false)}
 }
 return <section className="care"><div className="tabs">{['My orders','Shipping','Returns','Contact'].map(x=><Btn to={x} key={x} className={page===x?'selected':''}/>)}</div>
 <div className="supportGrid"><div><h1>{shipping?'Shipping & delivery':returns?'Returns':'Contact us'}</h1>
 {shipping?<><p>Standard delivery across India</p><div className="rates"><div>One T-shirt<b>₹49</b></div><div>Two or more<b>Free</b></div></div>
 <h3>Follow your parcel</h3><p>Open an order to see its timeline and delivery area. Once the store adds a checkpoint, you can switch between that location and your destination.</p>
 <Btn to="My orders" className="primary">Track my order</Btn>
 <details><summary>When will my order arrive?</summary>Delivery dates depend on the carrier. Ask the store for an estimate using your order number.</details>
 <details><summary>Can I change the address?</summary>Contact the store before dispatch. Wait for confirmation of the change.</details><Btn to="Contact" className="under">Contact the store</Btn></>:<>
 <p>{returns?'Keep your tee unworn with its tags attached. Select the order and describe the item. Wait for return instructions before sending anything back.':'Send a message to the store. Replies appear below under Your requests.'}</p>
 {returns&&!orders.length?<div className="box"><h3>No orders to return</h3><p>Once you place an order, select it here to request a return.</p><Btn to="Contact" className="primary">Ask a question</Btn></div>:<form className="box" onSubmit={submit}>
 <label>Order {returns?'':'(optional)'}<select name="order" required={returns}><option value="">Select an order</option>{orders.map(o=><option key={o.id} value={o.id}>{o.id} · {new Date(o.date).toLocaleDateString("en-IN")}</option>)}</select></label>
 <label>{returns?'Return reason':'Topic'}<select name="reason">{(returns?['Size or fit','Damaged item','Wrong item','Other']:['Order tracking','Product question','Address change','Other']).map(t=><option key={t}>{t}</option>)}</select></label>
 <label>Message<textarea name="message" required rows={4} maxLength={1200} placeholder={returns?'Which T-shirt and size are you returning?':'How can we help?'}/></label>
 <button className="primary" disabled={sending}>{sending?'Sending…':returns?'Request return':'Send message'}</button>{sent&&<p role="status">Request received. Check below for updates.</p>}</form>}</>}
 </div><div className="supportImage"><img className={shipping?"singleModel":"pairModels"} src={shipping?'/tee-hero.webp':returns?'/oversized-studio.webp':'/graphic-studio.webp'} alt="EXCLSV collection"/><h3>{shipping?'Delivery questions?':returns?'How returns work':'Order updates'}</h3><p>{shipping?'Include your order number when you message us.':returns?'The store reviews your request and replies here with the next steps.':'Check the latest status and map in My orders.'}</p><Btn className="under" to={shipping?'Contact':'My orders'}/></div></div>
 {!shipping&&<><div className="row heading"><h2>Your requests</h2><button onClick={load}>Refresh</button></div>{tickets.length?tickets.map(t=><div className="box" key={t.key}><strong>{t.reply?'Answered':'Awaiting review'}</strong> · {stamp(t.ts)}<p>{t.message}</p>{t.reply&&<blockquote>{t.reply}</blockquote>}</div>):<p>No requests yet.</p>}</>}
 </section>
}
function ClubTerms({rules:r}){
 return <>{r.earn?'Earn '+r.earn+' point'+(r.earn===1?'':'s')+' per '+money(r.spend)+' paid on delivered orders.':'Purchase rewards paused.'} {r.bonus>0&&<>Earn {r.bonus} points when a friend’s first order using your code is delivered.</>}</>
}
function ClubAccount({me}){
 const [copied,set]=state('')
 effect(()=>{if(sessionStorage.clubJump){sessionStorage.removeItem('clubJump');document.getElementById('club')?.scrollIntoView()}},[])
 if(me.preview)return null
 const link=location.origin+'/?ref='+me.invite
 const offer='Get '+money(me.club.discount)+' off your first EXCLSV order of '+money(me.club.minimum)+' or more after bundle discounts.'
 async function copy(){try{await navigator.clipboard.writeText(link);set('Link copied')}catch{window.prompt('Copy your invitation',link)}}
 return <section id="club" className="accountClub">
 <div><h2>EXCLSV Club</h2><strong>{me.points} pts</strong><p>Worth {money(me.points)} at checkout</p><ClubTerms rules={me.club}/></div>
 <div><h3>Invite a friend</h3><p>Your friend gets {money(me.club.discount)} off their first order of {money(me.club.minimum)} or more after bundle discounts.</p>
 <code>{me.invite}</code><div className="inviteActions"><a target="_blank" rel="noopener noreferrer" href={'https://wa.me/?text='+encodeURIComponent(offer+' Use code '+me.invite+' in your bag or open '+link)}><MessageCircle size={17}/>Share on WhatsApp</a><button onClick={copy}>{copied||'Copy link'}</button></div>
 {me.first&&<small>First order? Enter a friend’s code or WELCOME50 for ₹50 off ₹500. One code per order.</small>}</div></section>
}
function RewardsAdmin({dash,refresh,fail}){
 const [message,set]=state('')
 const names=new Map(dash.people.map(p=>[p.person,p.email||p.name]))
 const name=id=>names.get(id)||('Member '+(id||'').slice(-6))
 const referrals=[...dash.pendingRefs,...dash.orders.filter(o=>o.coupon?.startsWith('CLUB'))]
 const delivered=referrals.filter(o=>o.status==='Delivered'&&!settlement(o).full)
 async function save(e){
 e.preventDefault()
 const rules=Object.fromEntries(Array.from(new FormData(e.currentTarget),([k,v])=>[k,+v]))
 try{await api('clubRules',{rules});await refresh();set('Saved for new orders')}catch(err){fail(err)}
 }
 return <section className="rewardAdmin"><form className="box" onSubmit={save} onChange={()=>set('')}>
 <h2>Club rewards</h2><p>New orders only. Points unlock on delivery. Each point is worth ₹1 at checkout.</p>
 <div className="ruleGrid">{Object.entries({earn:'Points earned',spend:'Per amount paid (₹)',bonus:'Referral points',discount:'Friend discount (₹)',minimum:'Minimum basket (₹)'}).map(([k,label])=><label key={k}>{label}<input type="number" name={k} required min={['earn','bonus'].includes(k)?0:1} max="100000" defaultValue={dash.club[k]}/></label>)}</div>
 <button className="primary">Save rewards</button> <span role="status">{message}</span></form>
 <h2>Referrals</h2><p>{dash.pendingRefs.length} awaiting first order · {delivered.length} delivered · {delivered.reduce((n,o)=>n+(o.refBonus??100),0)} referral points earned</p>
 {referrals.length===0&&<p>No referral links claimed or codes used yet.</p>}
 {referrals.map(o=><article className="box ruleGrid" key={o.key||o.person}><div>Invited by<b>{name(dash.inviters[o.coupon])}</b>{o.coupon}</div><div>Friend<b>{name(o.person)}</b>{stamp(o.date)}</div><div>{o.id||'Invitation'}<b>{o.status}</b>{o.status==='Delivered'?(o.refBonus??100)+' points credited':'No credit yet'}</div></article>)}
 <h2>Order points</h2>{dash.orders.map(o=><article className="box ruleGrid" key={o.key}><b>{o.id} · {name(o.person)}</b><span>{settlement(o).earned} points {o.status==='Delivered'?'earned':'pending'}</span><span>{o.points||0} redeemed</span></article>)}</section>
}

function Account({me,Me,orders,ordersReady,saved,fail}){
 const [done,Done]=state(false)
 if(!me)return <p>Loading account…</p>
 const profile=me.profile||{}
 const name=profile.name||me.name||'Customer'
 async function save(e){
 e.preventDefault()
 try{const {profile}=await api('profile',{profile:Object.fromEntries(new FormData(e.target))});Me({...me,profile});Done(true)}catch(e){fail(e)}
 }
 return <section className="customer"><h1>My account</h1><div className="accountGrid"><div>
 <div className="identity"><span>{name.charAt(0).toUpperCase()}</span><div><h3>{name}</h3><div>{me.email}</div></div></div>
 <div className="shortcuts"><Btn to="My orders"><ShoppingBag/>My orders <b>{ordersReady?orders.length:'…'}</b></Btn><Btn to="Wishlist"><Heart/>Wishlist <b>{saved.length}</b></Btn></div>
 <div className="accountLinks">{['Returns','Shipping','Contact'].map(x=><Btn key={x} to={x}>{x}<ChevronRight size={18}/></Btn>)}<small>{me.guest?"Guest access is linked to this browser.":"Your orders are saved to this profile."}</small></div>
 </div><form className="box profile" onSubmit={save} onChange={()=>Done(false)}>
 <h2>My profile</h2><p>Save your details for faster checkout in India.</p>
 <label>Full name<input required name="name" maxLength={100} autoComplete="name" defaultValue={name}/></label>
 <label>Mobile number<input inputMode="tel" name="phone" autoComplete="tel-national" pattern="[0-9]{10}" placeholder="10-digit mobile number" defaultValue={profile.phone}/></label>
 <h3>Delivery address</h3>
 <label>House, street and locality<input name="street" autoComplete="street-address" maxLength={180} defaultValue={profile.street}/></label>
 <div className="cityFields"><label>City<input name="city" maxLength={100} defaultValue={profile.city}/></label><label>PIN code<input name="pin" inputMode="numeric" pattern="[1-9][0-9]{5}" defaultValue={profile.pin}/></label></div>
 <label>State or union territory<select name="state" defaultValue={profile.state||''}><option value="">Choose a region</option>{regions.map(x=><option key={x}>{x}</option>)}</select></label>
 <button className="primary">Save profile</button>{done&&<p role="status">Your profile has been saved.</p>}</form></div></section>
}
const articles={
 'Our story':[['A wardrobe built around tees','EXCLSV started with a simple idea. A favourite T-shirt should work just as well on a slow morning as it does on a night out.'],['Find your fit','Choose an oversized tee for a relaxed silhouette, a graphic print for a statement, or an everyday solid to wear under a jacket. Check the size guide on each product before choosing your fit.'],['Mix your own set','Bundle two or more tees for automatic savings and free shipping. The discount appears automatically in your bag.']],
 Privacy:[['Account and checkout','Your signed-in account identifies your wishlist, orders and support requests. Your saved profile can include a name, phone number and delivery address. Updating it leaves past orders unchanged.'],['Shopping activity','The store links your signed-in account to visit start times, pages and last activity. A browser identifier links your bag to this browser. The store records page activity, bag contents and timestamps to show active visits and abandoned carts.'],['Orders and maps','Store administrators can review orders, delivery details and support messages. Google Maps receives a delivery area or a reported checkpoint when the tracking map loads.'],['Your choices','Edit your saved details in My account. Contact the store to ask about access, corrections or removal of your information.']],
 Terms:[['Private store preview','Orders in this preview are for testing. No payment is collected and no parcel is dispatched.'],['Prices and delivery','Prices are shown in Indian rupees. Delivery is limited to India. One tee has a ₹49 shipping fee. Shipping is free on two or more. Review your total before placing an order.'],['Order approval','Placing an order submits it for review. The store must confirm it before packing. Tracking updates come from the store and do not represent live GPS.'],['Return requests','Keep tags attached and the item unworn. Submit a request from Returns and wait for a reply before sending an item back. Sending a request does not guarantee approval.']]
}
function Reading({page}){
 const story=page==='Our story'
 return <section className="customer"><div className="reading"><div><div className="eyebrow">EXCLSV</div><h1>{page==='Privacy'?'Privacy policy':page==='Terms'?'Store terms':page}</h1>{articles[page].map(([title,body])=><section key={title}><h3>{title}</h3><p>{body}</p></section>)}<Btn className="primary" to={story?'Shop':'Contact'}>{story?'Explore T-shirts':'Contact the store'}</Btn></div><div><img src={story?'/graphic-studio.webp':'/exclsv.webp'} alt="EXCLSV T-shirts"/><div className="accountLinks">{['Our story','Terms','Privacy','My orders','Shipping','Returns'].filter(x=>x!==page).map(x=><Btn key={x} to={x}>{x}<ChevronRight size={18}/></Btn>)}</div></div></div></section>
}

function excelOrders(orders){
 const rows=[['Order','Placed IST','Status','Amount INR','City','State','Coupon','Discount INR','Delivery issue'],...orders.map(o=>[o.id,stamp(o.date),o.issue&&o.issue!=='Normal'?o.issue:o.status,net(o),o.address.city,o.address.state,o.coupon||'',o.saving||0,o.issue||''])]
 const xml='<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Orders"><Table>'+rows.map(row=>'<Row>'+row.map(v=>'<Cell><Data ss:Type="'+(typeof v==='number'?'Number':'String')+'">'+String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</Data></Cell>').join('')+'</Row>').join('')+'</Table></Worksheet></Workbook>'
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([xml],{type:'application/vnd.ms-excel'}));link.download='EXCLSV-orders.xml';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
function downloadReport(rows){
 const csv=rows.map(row=>row.map(x=>'"'+String(x).replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download='EXCLSV-orders.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function Insights({os,products,messages,now}){
 const days=Array.from({length:7},(_,i)=>{const t=now-(6-i)*86400000;return {...report(os,t+(i===6?0:86400000-1-((t+19800000)%86400000)))[0],label:new Date(t).toLocaleDateString('en-IN',{weekday:'short',timeZone:'Asia/Kolkata'})}})
 const max=Math.max(1,...days.map(d=>d.total))
 const units=new Map()
 for(const o of os)if(o.status==='Delivered')for(const item of kept(o))units.set(item.name,(units.get(item.name)||0)+item.qty)
 const top=[...units].sort((a,b)=>b[1]-a[1]).slice(0,4)
 return <><div className="tasks">{[['Awaiting approval',os.filter(o=>o.status==='Order placed').length,'Orders'],['Ready to pack',os.filter(o=>o.status==='Confirmed').length,'Orders'],['Low stock sizes',products.filter(p=>!p.hidden).flatMap(p=>p.stock).filter(n=>n<=2).length,'Inventory'],['Unanswered',messages.filter(m=>!m.reply).length,'Inbox']].map(([label,n,to])=><Btn key={label} to={'Admin/'+to}><span>{label}</span><b>{n}</b><ChevronRight size={17}/></Btn>)}</div>
 <div className="insights"><section><h3>Last 7 days</h3><p>{money(days.reduce((s,d)=>s+d.total,0))} delivered</p><div className="bars">{days.map(d=><div key={d.label} title={money(d.total)}><small>{d.total?new Intl.NumberFormat('en-IN',{notation:'compact'}).format(d.total):'0'}</small><i style={{height:Math.max(3,100*d.total/max)}}/><small>{d.label}</small></div>)}</div></section>
 <section><h3>Top T-shirts</h3><p>Units delivered · All time</p>{top.length?top.map(([name,n])=><div className="rank" key={name}><span>{name}</span><b>{n}</b></div>):<p>Your first delivery will appear here.</p>}</section></div></>
}
function Redeem({coupon,Apply,items,rates}){
 const [code,Code]=state(''),[msg,Msg]=state(''),[pending,Pending]=state(false)
 async function redeem(e){
 e.preventDefault();Pending(true);Msg('')
 try{const {offer}=await api('redeem',{code})
 if(!offerTotal(items,offer,rates).saving)Msg('Minimum spend after bundle savings is '+money(offer.minimum))
 else{Apply(offer);Code('')}
 }catch(e){Msg(e.message)}finally{Pending(false)}
 }
 return coupon?<div className="redeemed"><span>{coupon.code} · {offerTotal(items,coupon,rates).saving?'Applied':'Spend '+money(coupon.minimum)+' after bundle savings'}</span><button className="under" onClick={async()=>{try{if(coupon.code.startsWith("CLUB"))await api("removeReferral");Apply(null)}catch(e){window.alert(e.message)}}}>Remove</button></div>:<form className="redeem" onSubmit={redeem}><label>Coupon or referral code<input value={code} placeholder="Enter code" maxLength={24} onChange={e=>{Code(e.target.value);Msg('')}}/></label><button disabled={pending||!code.trim()} className="primary">{pending?'Checking…':'Redeem'}</button>{msg&&<small role="alert">{msg}</small>}</form>
}
function DeliveryStatus({pin,prefs,region,ready=true,product,edited=true}){
 effect(()=>{
 if(!ready||!edited||!/^[1-9][0-9]{5}$/.test(pin))return
 const timer=setTimeout(()=>api('pinCheck',{pin,source:product?'product':'checkout',product}).catch(()=>{}),400)
 return ()=>clearTimeout(timer)
 },[pin,ready,edited,product])
 const valid=/^[1-9][0-9]{5}$/.test(pin)
 const ok=accepts(pin,prefs,region)
 return <div role="status" className={'pinResult '+(ready&&valid?(ok?'canShip':'noShip'):'')}>{!ready?(valid?'Checking delivery…':'Enter your delivery PIN'):!pin?(zone(prefs)==='kerala'?'Delivery within Kerala only':'Enter your PIN to check delivery'):!valid?'Enter a six-digit PIN':ok?'Delivery available · '+pin+' · About '+(prefs.days||5)+' days after confirmation':zone(prefs)==='kerala'&&region!==undefined&&region!=='Kerala'?'Choose Kerala for delivery':'We don’t deliver to '+pin+' yet. We hope to reach your area soon!'}</div>
}
function DeliveryFields({me}){
 const prefs=me?.prefs||{},local=zone(prefs)==='kerala'
 const [edited,markEdited]=state(false)
 const [region,setRegion]=state(local?'Kerala':me?.profile?.state||''),[pin,setPin]=state(me?.profile?.pin||'')
 return <><label>PIN code<input required name="pin" placeholder="6 digits" inputMode="numeric" autoComplete="postal-code" value={pin} onChange={e=>{markEdited(true);setPin(e.target.value.replace(/\D/g,'').slice(0,6))}} pattern="[1-9][0-9]{5}"/></label>
 <label className="regionField">State or union territory<select name="state" autoComplete="address-level1" value={region} onChange={e=>setRegion(e.target.value)} required>{!local&&<option value="">Select state or union territory</option>}{(local?['Kerala']:regions).map(r=><option key={r}>{r}</option>)}</select></label>
 <DeliveryStatus pin={pin} edited={edited} region={region} prefs={prefs}/></>
}
function TeePanel({p,me,fail,size,Z,qty,N,E,step,heart,saved,add,rates,cart}){
 const [unit,setUnit]=state('in')
 const dialog=useRef(null),[pin,P]=state(''),[notice,Notify]=state(''),[fit,F]=state(''),[ease,Fit]=state(0)
 const prefs=me?.prefs||{},liked=saved.includes(p.id)
 const available=s=>Math.max(0,p.stock[sizes.indexOf(s)]-(cart.find(i=>i.id===p.id&&i.size===s)?.qty||0))
 const count=size?available(size):sum(p)

 function choose(s){Z(s);N(1);E('')}
 function suggest(e){
 e.preventDefault()
 const f=new FormData(e.currentTarget)
 const base=[55,66,77,90].filter(n=>Number(f.get('weight'))-(Number(f.get('height'))-170)*.38>n).length
 F(sizes[Math.max(0,Math.min(4,base+ease))])
 }
 return <div className="productInfo teePanel">
 <div className="teeTitle"><div><div className="eyebrow">{p.cat}{p.color?' · '+p.color:''}</div><h1>{p.name}</h1></div>
 <button className="saveTee" aria-label="Wishlist" aria-pressed={liked} onClick={()=>heart(p.id)}><Heart size={21} fill={liked?'currentColor':'none'}/></button></div>
 <div className="teePrice"><b>{money(p.price)}</b><span>Incl. taxes</span><span className="stockNote">{count?(size?count+' left in '+size:'In stock'):sum(p)?'In your bag':'Sold out'}</span></div>
 <section className="measureGuide" aria-label="Size guide">
 <div className="sizeHeading"><b>Choose size{size?' · '+size:''}</b><button className="under" onClick={()=>dialog.current.showModal()}>Find my fit</button></div>
 <div className="measureRow"><span>Size guide · Chest</span><div role="group" aria-label="Measurement unit">{['in','cm'].map(u=><button key={u} aria-pressed={unit===u} onClick={()=>setUnit(u)}>{u}</button>)}</div></div>
 <div className="sizeTiles" role="group" aria-label="Select tee size">{sizes.map((s,i)=><button key={s} aria-pressed={size===s} disabled={!available(s)} onClick={()=>choose(s)}><b>{s}</b><span>{unit==='in'?(36+i*2)+'″':Math.round((36+i*2)*2.54)+' cm'}</span></button>)}</div>
 <small>Measure around the fullest part of your chest. Sizes are approximate.</small>
 </section>
 <div className="buyLine">{step(qty,n=>N(qty+n),size?count:1)}<button className="primary buyTee" disabled={!count||p.hidden||qty>count} onClick={()=>add(p,size,qty)}><ShoppingBag size={18}/>{sum(p)?'Add to bag':'Sold out'}</button></div>
 {p.stock.includes(0)&&<div className="alertSizes">Restock alerts {sizes.map((s,i)=>!p.stock[i]&&<button className="under" key={s} onClick={()=>api('watch',{id:p.id,size:s}).then(()=>Notify('Watching size '+s+' in your account')).catch(fail)}>Notify me · {s}</button>)}<small role="status">{notice}</small></div>}
 <div className="teeDeal"><Truck size={20}/><div><b>Free delivery on 2+ tees</b><span>Save {rates.pair}% on 2 or {rates.trio}% on 3 or more.</span></div></div>
 <div className="pinLine"><label htmlFor="deliveryPin"><MapPin size={17}/> Delivery PIN</label><input id="deliveryPin" inputMode="numeric" autoComplete="postal-code" placeholder="6-digit PIN" maxLength={6} value={pin} onChange={e=>P(e.target.value.replace(/\D/g,''))}/></div>
 <DeliveryStatus pin={pin} product={p.id} prefs={prefs} ready={!!me}/>
 <div className="helpLine"><Btn to="Returns"><RotateCcw size={16}/>Returns & exchanges</Btn><Btn to="Shipping">Shipping</Btn>{prefs.phone&&<a href={'https://wa.me/'+prefs.phone+'?text='+encodeURIComponent('Question about '+p.name)}>WhatsApp ↗</a>}</div>
 <dialog className="fitSheet" ref={dialog} aria-label="Find my fit"><div className="row"><h2>Find my fit</h2><button aria-label="Close" onClick={()=>dialog.current.close()}><X/></button></div>
 <form onSubmit={suggest} onChange={()=>F('')}>
 <label>Height (cm)<input name="height" type="number" min="135" max="220" required/></label>
 <label>Weight (kg)<input name="weight" type="number" min="35" max="180" required/></label>
 <div>{['Fitted','Regular','Relaxed'].map((label,i)=><button key={label} type="button" aria-pressed={ease===i-1} onClick={()=>{Fit(i-1);F('')}}>{label}</button>)}</div>
 <button className="primary">Suggest size</button>
 </form>{fit&&<p role="status">Estimated size <b>{fit}</b> · Check the chest measurement before ordering.</p>}
 {fit&&<button className="under" disabled={!available(fit)} onClick={()=>{choose(fit);dialog.current.close()}}>{available(fit)?'Choose '+fit:fit+' unavailable'}</button>}</dialog>
 </div>
}
function Feedback({p,live,grid,fail}){
 const [data,D]=state(null)
 const reload=()=>api('detail',{id:p.id}).then(D).catch(fail)
 effect(()=>{reload()},[p.id])
 async function review(e){
 e.preventDefault()
 const form=e.target,{rating,text,file}=Object.fromEntries(new FormData(form))
 try{
 let photo=''
 if(file.size){
 if(file.size>5000000)throw Error('Choose a photo under 5 MB')
 const img=await createImageBitmap(file),canvas=document.createElement('canvas'),scale=Math.min(1,400/Math.max(img.width,img.height))
 canvas.width=img.width*scale;canvas.height=img.height*scale;canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);photo=canvas.toDataURL('image/jpeg',.65);img.close()
 }
 await api('review',{id:p.id,rating:+rating,text,photo});form.reset();reload()
 }catch(err){fail(err)}
 }
 if(!data||(!data.eligible&&!data.reviews.length))return null
 return <><section className="box extras"><h3>{data.reviews.length?'Customer reviews ('+data.reviews.length+')':'Review your tee'}</h3>
 {data.reviews.map((r,i)=><article key={i}><strong>{'★'.repeat(r.rating)}</strong><p>{r.text}</p>{r.photo&&<img width="155" src={r.photo} alt="Customer photo"/>}</article>)}
 {data.eligible?<form onSubmit={review}><div className="ratingButtons" role="group" aria-label="Rating">{[1,2,3,4,5].map(n=><label key={n}><input type="radio" name="rating" value={n} required defaultChecked={n===5}/>{n} ★</label>)}</div><textarea name="text" required maxLength={600} placeholder="How was the fit? Your review and photo will be shared with shoppers."/><input name="file" type="file" accept="image/*"/><button className="primary">Save my review</button></form>:null}</section>
 </>
}
function IdEditor({o,refresh,fail}){
 const [editing,edit]=state(false),[busy,pending]=state(false)
 async function save(e){
  e.preventDefault()
  const id=e.target.elements.orderNumber.value.trim().toUpperCase()
  pending(true)
  try{await api('renameOrder',{key:o.key,current:o.id,id});edit(false);await refresh()}
  catch(err){fail(err)}finally{pending(false)}
 }
 return editing?<form className="numberEditor" onSubmit={save}>
 <label>Order ID<input autoFocus required name="orderNumber" minLength={3} maxLength={24} defaultValue={o.id}/></label>
 <small>3–24 letters, numbers or hyphens. Previous IDs stay reserved for tracking.</small>
 <div><button className="primary" disabled={busy}>Save ID</button> <button type="button" onClick={()=>edit(false)}>Cancel</button></div></form>:<button className="under" onClick={()=>edit(true)}><Pencil size={15}/>Edit order ID</button>
}
function OrderDownload({o}){
 const confirmed=statuses.indexOf(o.status)>0
 const title=confirmed?'Invoice':'Order acknowledgement'
 const dialog=useRef(null),[doc,set]=state(null),[message,msg]=state(''),[zoom,Z]=state(false)
 effect(()=>()=>{if(doc)URL.revokeObjectURL(doc.url)},[doc])
 function open(){
  msg('');Z(false)
  if(!doc){
   const {images,blob}=orderPDF(o,confirmed,stamp(o.date))
   const file=new File([blob],'EXCLSV-'+o.id+(confirmed?'-invoice':'-acknowledgement')+'.pdf',{type:'application/pdf'})
   set({images,file,url:URL.createObjectURL(file)})
  }
  dialog.current.showModal()
 }
 async function share(){
  try{await navigator.share({files:[doc.file],title})}
  catch(err){if(err.name!=='AbortError')msg('Sharing is blocked here. Try Download PDF or open the store in your browser.')}
 }
 return <><button className="invoiceAction" onClick={open}><FileText size={17}/>View {title.toLowerCase()}</button>
 <dialog className="pdfSheet" ref={dialog} aria-label={title} onClose={()=>set(null)}>
 {doc&&<div className="pdfFrame"><div className="pdfTop"><b>{title}</b><button onClick={()=>Z(!zoom)}>{zoom?'Fit':'Zoom'}</button><button aria-label="Close document" onClick={()=>dialog.current.close()}><X size={21}/></button></div>
 <div className={'pdfPages'+(zoom?' magnify':'')}>{doc.images.map((src,i)=><img key={i} src={src} alt={title+' for order '+o.id+', page '+(i+1)}/>)}</div>
 <div className="pdfBottom"><a href={doc.url} download={doc.file.name} onClick={()=>msg('If the file didn’t save, try the alternate download.')}>Download PDF</a>
 {navigator.canShare?.({files:[doc.file]})&&<button onClick={share}>Share / Save</button>}
 <a target="_blank" rel="noopener" href={doc.url}>Open PDF ↗</a>
 {message&&<small role="status">{message}</small>}
 {message&&<form method="post" target="_blank" action="/receipt" encType="multipart/form-data"><input type="hidden" name="filename" value={doc.file.name}/>{doc.images.map((src,i)=><input type="hidden" key={i} name="page" value={src.split(',')[1]}/>)}<button type="submit">Alternate download</button></form>}</div></div>}</dialog></>
}
function matchesOrder(o,filter){
 if(filter==='All')return true
 if(filter==='Returns')return closed(o)||o.issue==='Returning to sender'||requests(o).length>0
 if(filter==='Delivered')return o.status==='Delivered'
 return o.status!=='Delivered'&&!closed(o)&&o.issue!=='Returning to sender'
}
function Service({o,manage,refresh,fail,track}){
 const [recent,setRecent]=state(null),[busy,setBusy]=state(false)
 effect(()=>setRecent(null),[JSON.stringify(requests(o))])
 const list=manage?requests(o):recent||requests(o)
 async function act(action,line,values={}){
  if(busy)return
  setBusy(true)
  try{
   const response=await api(action,{key:o.key,line,...values})
   if(manage)await refresh()
   else setRecent(response.requests)
  }catch(err){fail(err)}finally{setBusy(false)}
 }
 return <div className="extras">
 {manage&&<><button className="under" onClick={e=>{const el=e.target.nextElementSibling;el.classList.add('paper');window.print();el.classList.remove('paper')}}>Print address label</button><div className="shippingLabel"><h2>EXCLSV · {o.id}</h2><h3>{o.address.name}</h3><p>{o.address.street}<br/>{o.address.city}, {o.address.state} · {o.address.pin}<br/>India · {o.address.phone}</p>{o.tracking}</div></>}
 <div className="receiptActions">{track&&<Btn className="primary" to={'Order/'+o.id}><MapPin size={17}/>Track order</Btn>}
 <OrderDownload key={o.id+o.status} o={o}/></div>
 {o.issueLog?.map((x,i)=><p key={i}>{stamp(x.at)} · {x.issue==='Normal'?'Delivery resumed':x.issue}</p>)}
 {manage&&['Shipped','Out for delivery'].includes(o.status)&&<div>{({'Normal':['Attempt failed'],'Attempt failed':['Retry scheduled','Returning to sender'],'Retry scheduled':['Attempt failed','Normal'],'Returning to sender':['Returned to sender']}[o.issue||'Normal']||[]).map(issue=><button className="under" key={issue} onClick={()=>{if(confirm('Update delivery to '+issue+'?'))api('exception',{key:o.key,issue}).then(refresh).catch(fail)}}>{issue==='Normal'?'Resume delivery':issue}</button>)}</div>}
 {o.gift&&<p>Gift wrap · {o.gift}</p>}

 {o.status==='Delivered'&&o.items.map((item,line)=>{
  const r=list.find(x=>x.line===line)
  if(manage&&!r)return null
  return <section className="returnItem" key={line}>
   <b>{item.name} · {item.size} × {item.qty}</b>
   {r?<><p>{r.choice==='Refund'?'Refund':'Exchange for '+r.choice} · {r.state} · {r.reason}</p>
    {manage&&r.state==='Pending'&&<div className="tabs">{['Approved','Declined'].map(state=><button disabled={busy} key={state} onClick={()=>act('decision',line,{state})}>{state==='Approved'?'Approve':'Decline'}</button>)}</div>}
    {r.received?<small>Received · {stamp(r.received)}</small>:manage&&r.state==='Approved'&&<button disabled={busy} className="under" onClick={()=>{if(confirm('Confirm that all units on this line are back and fit for resale?'))act('receive',line)}}>Receive & restock</button>}
   </>:<form onSubmit={e=>{e.preventDefault();act('request',line,Object.fromEntries(new FormData(e.currentTarget)))}}>
    <Choices name="choice"><option>Refund</option>{sizes.filter(k=>k!==item.size).map(k=><option key={k} value={k}>Exchange · {k}</option>)}</Choices>
    <input name="reason" aria-label="Return reason" placeholder="Reason for return" required maxLength={300}/>
    <button className="under" disabled={busy}>Request return</button>
   </form>}
  </section>
 })}
 </div>
}
function Trends({history,orders=[],now,sessions=false}){
 const [days,D]=state(7),[metric,M]=state(sessions?2:0),[focus,F]=state(null)
 const day=86400000,offset=19800000,start=Math.floor((now+offset)/day)*day-offset-(days-1)*day
 const size=days===1?day/24:day
 const bins=Array.from({length:days===1?24:days},(_,i)=>({at:start+i*size,n:[0,0,0,0]}))
 const bucket=t=>t<=now?bins[Math.floor((t-start)/size)]:null
 for(const o of orders){
  const b=bucket(delivered(o))
  if(b){b.n[0]+=net(o);b.n[1]++}
 }
 for(const v of history){
  const b=bucket(v.entered||v.ts)
  if(b){b.n[2]++;if(v.added)b.n[3]++}
 }
 const names=['Net sales','Deliveries','Sessions','Added to bag']
 const totals=names.map((_,i)=>bins.reduce((s,b)=>s+b.n[i],0))
 const fmt=(i,n)=>i===0?money(n):n.toLocaleString('en-IN')
 const label=b=>new Date(b.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',...(days===1?{hour:'numeric'}:{day:'numeric',month:'short'})})
 const values=bins.map(b=>b.n[metric]),peak=Math.max(...values),index=focus??values.indexOf(peak)
 const top=Math.max(2,Math.ceil(peak/2)*2)
 const points=values.map((v,i)=>[(i+.5)*100/bins.length,100-v*100/top]).filter((_,i)=>bins[i].at<=now)
 return <section className="pulseBoard">
 <div className="row"><h3>{sessions?'Session activity':'Store performance'}</h3><div className="switches">{[1,7,30].map(d=><button key={d} aria-pressed={days===d} onClick={()=>{D(d);F(null)}}>{d===1?'Today':d+' days'}</button>)}</div></div>
 <div className="pulseCards">{names.map((name,i)=>sessions&&i<2?null:<button key={name} aria-pressed={metric===i} onClick={()=>{M(i);F(null)}}>{name}<b>{fmt(i,totals[i])}</b></button>)}</div>
 <div className="row"><strong>{names[metric]} · IST</strong><span>{focus===null&&peak?'Peak · ':''}{label(bins[index])} · {fmt(metric,values[index])}</span></div>
 <div className="plotArea"><div className="axis">{[top,top/2,0].map(n=><span key={n}>{n.toLocaleString('en-IN',{notation:'compact'})}</span>)}</div>
 <div className="plot">
 {metric===0&&<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="roseFill" x2="0" y2="1"><stop stopColor="#e51c3a" stopOpacity=".24"/><stop offset="1" stopColor="#fff0f1" stopOpacity=".15"/></linearGradient></defs><polygon points={points[0][0]+',100 '+points.join(' ')+' '+points.at(-1)[0]+',100'} fill="url(#roseFill)"/><polyline points={points.join(' ')} fill="none" stroke="#d41130" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/></svg>}
 {bins.map((b,i)=><button key={i} disabled={b.at>now} aria-label={label(b)+' '+names[metric]+' '+fmt(metric,values[i])} aria-pressed={i===index} onFocus={()=>F(i)} onMouseEnter={()=>F(i)} onClick={()=>F(i)}>{b.at<=now&&<i className={metric?'bar':'dot'} style={{'--level':values[i]*100/top+'%'}}/>}</button>)}
 </div></div>
 <div className="ticks">{[0,.5,1].map(t=><span key={t}>{label(bins[Math.round(t*(bins.length-1))])}</span>)}</div>
 <small>{!peak?'No activity for this metric yet. ':''}{metric<2?'By delivery date. Net sales exclude approved refunds.':'By session start, using last activity where entry time is missing.'}</small>
 </section>
}
function SessionBoard({rows,now}){
 const [filter,S]=state('All'),[query,Q]=state(''),[limit,L]=state(12)
 const status=v=>now-v.ts<60000?'Live':v.items.length&&now-v.ts>=1800000?'Abandoned':'Idle'
 const matches=rows.filter(v=>(filter==='All'||status(v)===filter)&&[v.key.slice(-6),v.name,v.email,v.page,v.area,...v.items.map(i=>i.name)].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
 return <><Trends history={rows} now={now} sessions/>
 <section className="pulseBoard"><div className="row"><h3>Session log</h3><small>{matches.length} of {rows.length} sessions · All time</small></div>
 <div className="switches">{['All','Live','Idle','Abandoned'].map(k=><button key={k} aria-pressed={filter===k} onClick={()=>{S(k);L(12)}}>{k} · {k==='All'?rows.length:rows.filter(v=>status(v)===k).length}</button>)}</div>
 <input type="search" placeholder="Search visitor, location, page or product" aria-label="Search sessions" value={query} onChange={e=>{Q(e.target.value);L(12)}}/>
 {matches.slice(0,limit).map(v=><article className="logItem" key={v.key}>
 <div><b>{v.name||'Visitor'} · {v.key.slice(-6)}</b><small>{v.area||'Area unknown'}</small></div>
 <div><b>{v.page}</b><small>Entered {v.entered?stamp(v.entered):'time unknown'}</small><small>Last seen {stamp(v.ts)}</small></div>
 <div><b>{v.items.length?money(v.total):'Empty bag'}</b>{v.items.map(i=><small key={i.id+i.size}>{i.name} · {i.size} × {i.qty}</small>)}</div>
 <strong data-status={status(v)}>{status(v)}</strong></article>)}
 {!matches.length&&<p>No sessions match these filters.</p>}{matches.length>limit&&<button className="under" onClick={()=>L(limit+12)}>Show more sessions</button>}</section></>
}
function Geography({orders}){
 const [area,A]=state('')
 const states=[...new Set(orders.map(o=>o.address.state))]
 const selected=orders.filter(o=>!area||o.address.state===area)
 return <section className="box extras"><h3>Sales across India</h3><Choices value={area} onChange={e=>A(e.target.value)} aria-label="Sales region"><option value="">All India</option>{states.map(s=><option key={s}>{s}</option>)}</Choices>
 <p>{selected.length} deliveries · {money(selected.reduce((n,o)=>net(o)+n,0))}</p>
 <iframe title="Sales region" width="100%" height="285" loading="lazy" referrerPolicy="no-referrer" src={'https://maps.google.com/maps?q='+encodeURIComponent(area?area+', India':'India')+'&region=IN&gl=IN&z='+(area?6:4)+'&output=embed'}/></section>
}
function Business({dash,history,products,refresh,fail,tab}){
 const {orders,expenses,prefs}=dash
 const done=orders.filter(o=>o.status==='Delivered'),sales=amount(done),cost=expenses.reduce((n,e)=>n+e.amount,0)
 async function submit(e){
 e.preventDefault()
 const f=e.target,v=Object.fromEntries(new FormData(f))
 try{
 if(tab==='Storefront'){
 const banners=[...(prefs.banners||[])]
 for(let i=0;i<3;i++){
 const file=v['image'+i]
 if(v['reset'+i])banners[i]=''
 else if(file.size){const res=await fetch('/photos',{method:'POST',body:file});if(!res.ok)throw Error(await res.text());banners[i]=(await res.json()).url}
 }
 await api('prefs',{...v,banners,days:+v.days,drop:v.drop?Date.parse(v.drop+'+05:30'):0})
 }else await api('expense',{...v,amount:+v.amount})
 f.reset();await refresh();alert('Saved')
 }catch(err){fail(err)}
 }
 if(tab==='Storefront')return <form className="box extras" onSubmit={submit} key={JSON.stringify(prefs)}><h3>Home campaigns</h3>
 <input name="headline" placeholder="Campaign message" defaultValue={prefs.headline}/><label>Countdown target · India time<input name="drop" type="datetime-local" defaultValue={prefs.drop?new Date(prefs.drop+19800000).toISOString().slice(0,16):''}/></label>
 {slides.map(([title],i)=><div key={i}><label>{title} · 1942 × 809<input type="file" name={'image'+i} accept="image/jpeg,image/webp,image/png"/></label>{prefs.banners?.[i]&&<label><input type="checkbox" name={'reset'+i}/> Restore original</label>}</div>)}
 <label>Instagram handle<input name="handle" defaultValue={prefs.handle}/></label><h3>Delivery & support</h3><label>Store dispatch address or coordinates<input name="origin" defaultValue={prefs.origin} maxLength={200} placeholder="Store address, city, Kerala, PIN"/></label><small>Shown to customers as the route starting point.</small><fieldset className="zoneOptions"><legend>Delivery area</legend>{[['kerala','Kerala · listed PIN codes'],['custom','Custom PIN codes or prefixes']].map(([v,t])=><label key={v}><input type="radio" name="zone" value={v} defaultChecked={zone(prefs)===v}/>{t}</label>)}<label>Custom coverage only<input name="pins" placeholder="676307, 673, 682" defaultValue={prefs.pins}/></label><small>Custom coverage replaces the Kerala list. Separate entries with commas.</small></fieldset><label>Estimated days after confirmation<input type="number" name="days" min="1" max="90" required defaultValue={prefs.days||5}/></label><label>WhatsApp with country code, digits only<input name="phone" defaultValue={prefs.phone}/></label><button className="primary">Save changes</button></form>
 if(tab==='Profit')return <section className="box extras"><h3>Delivered sales · {money(sales)}</h3><p>Logged costs · {money(cost)}</p><h2>Estimated profit · {money(sales-cost)}</h2><p>All time · Approved refunds already reduce revenue. Log only additional costs.</p><form onSubmit={submit}><Choices name="category">{['Stock','Shipping','Packaging','Advertising','Refund','Other'].map(k=><option key={k}>{k}</option>)}</Choices><input name="label" placeholder="Description" required/><input name="amount" placeholder="Amount ₹" type="number" min="0.01" step=".01" required/><button className="primary">Record expense</button></form>{expenses.map(x=><p key={x.key}>{stamp(x.ts)} · {x.category} · {x.label} · {money(x.amount)}</p>)}</section>
 const bars=(title,rows)=> <section className="box extras"><h3>{title}</h3>{rows.length?rows.map(([k,n])=><div key={k}>{k} · {n}<progress max={Math.max(1,...rows.map(r=>r[1]))} value={n}/></div>):'No data yet'}</section>
 const uniq=a=>new Set(a.map(x=>x.person)).size
 const counts=a=>Object.entries(a.reduce((m,k)=>{m[k]=(m[k]||0)+1;return m},Object.create(null))).sort((a,b)=>b[1]-a[1])
 return <><Trends {...{history,orders,now:dash.now}}/><div className="row"><h3>All-time insights</h3><button className="under" onClick={()=>window.print()}>Print / PDF</button></div><div className="reportGrid">{bars('Shopping stages · unique accounts, all time',[['Visitors',uniq(history)],['Viewed products',uniq(history.filter(h=>h.viewed))],['Added to bag',uniq(history.filter(h=>h.added))],['Checkout',uniq(history.filter(h=>h.checkout))],['Ordered',uniq(orders)]])}
 <Geography orders={done}/>{bars('Orders by state',counts(orders.map(o=>o.address.state)))}{bars('Orders by city',counts(orders.map(o=>o.address.city)))}
 {bars('Product views · distinct accounts',products.map(p=>[p.name,dash.viewCounts[p.id]||0]).sort((a,b)=>b[1]-a[1]))}
 {bars('Returns by product',counts(orders.flatMap(o=>requests(o).map(r=>o.items[r.line].name))))}
 {bars('Units remaining · 3 or fewer',products.flatMap(p=>p.stock.flatMap((n,i)=>n<=3?[[p.name+' · '+sizes[i],n]]:[])))}
 <section className="box"><h3>Customer segments</h3>{dash.people.map(p=>{const os=done.filter(o=>o.person===p.person);return <p key={p.person}>{p.name||p.email} · {!os.length?'Prospect':dash.now-os[0].date>90*86400000?'Inactive':os.length>=5?'VIP':os.length>1?'Returning':'New'}</p>})}</section></div></>
}
function Campaign({prefs}){
 const [now,set]=state(0)
 effect(()=>{if(!prefs?.drop)return;set(Date.now());const id=setInterval(()=>set(Date.now()),1000);return ()=>clearInterval(id)},[prefs?.drop])
 const t=Math.ceil((prefs?.drop-now)/1000)
 return prefs?.headline?<div className="deal" style={{textAlign:'center'}}>{prefs.headline} {now>0&&t>0&&<b> · {Math.floor(t/86400)}d {Math.floor(t/3600)%24}h {Math.floor(t/60)%60}m {t%60}s</b>}</div>:null
}

function HomeEditor({layout,refresh,fail}){
 const [rows,Rows]=state(layout?.rows||homeRows),[saving,Busy]=state(false),[hint,Hint]=state('')
 function patch(i,changes){Rows(rows.map((r,j)=>j===i?{...r,...changes}:r));Hint('')}
 function shift(i,d){const next=rows.slice();next.splice(i+d,0,next.splice(i,1)[0]);Rows(next);Hint('')}
 async function save(e){
 e.preventDefault()
 const editor=e.target,form=new FormData(editor),updated=[]
 Busy(true);Hint('')
 try{
 for(const r of rows){
 const file=form.get(r.key)
 let image=r.image||''
 if(file?.size){const res=await fetch('/photos',{method:'POST',body:file});if(!res.ok)throw Error(await res.text());image=(await res.json()).url}
 updated.push({...r,image})
 }
 await api('layout',{rows:updated,rates:{pair:+form.get('pair'),trio:+form.get('trio')}})
 Rows(updated);editor.querySelectorAll('input[type=file]').forEach(input=>input.value='');await refresh();Hint('Saved to the storefront')
 }catch(err){fail(err)}finally{Busy(false)}
 }
 return <form className="box extras homeEdit" onSubmit={save} onChange={()=>Hint('')}>
 <h3>Homepage sections</h3><p>Move sections with the arrows. Turn off a section to hide it. Optional photos appear above the heading.</p>
 {rows.map((r,i)=><section key={r.key}><div className="row"><b>{homeRows.find(x=>x.key===r.key).title}</b><div>
 <button type="button" aria-label={'Move '+r.title+' up'} disabled={!i} onClick={()=>shift(i,-1)}>↑</button>
 <button type="button" aria-label={'Move '+r.title+' down'} disabled={i===rows.length-1} onClick={()=>shift(i,1)}>↓</button>
 <button type="button" aria-pressed={r.show} onClick={()=>patch(i,{show:!r.show})}>{r.show?'Visible':'Hidden'}</button></div></div>
 <input aria-label={'Heading for '+r.key} value={r.title} required maxLength={48} onChange={e=>patch(i,{title:e.target.value})}/>
 {r.image&&<button type="button" onClick={()=>patch(i,{image:''})}><img width="64" src={r.image} alt="Section"/> Remove photo</button>}
 <input aria-label={'Photo for '+r.key} type="file" name={r.key} accept="image/webp,image/jpeg,image/png"/></section>)}
 <h3>Automatic bundle discounts</h3><p>These percentages apply to the bag and checkout.</p>
 {['pair','trio'].map((k,i)=><label key={k}>{i?'3+ tees (%)':'2 tees (%)'}<input name={k} type="number" min="1" max="100" required defaultValue={(layout?.rates||defaultRates)[k]}/></label>)}
 <button className="primary" disabled={saving}>{saving?'Saving…':'Save homepage and discounts'}</button><span role="status">{hint}</span></form>
}

function RailButtons(){
 const ref=useRef(null),[range,Range]=state([false,false])
 effect(()=>{
 const rail=ref.current.closest('.drip,.homeBlock')?.querySelector('.pickRail,.grid,.reviewRail')
 if(!rail)return
 function sync(){Range([rail.scrollLeft>2,rail.scrollLeft+rail.clientWidth<rail.scrollWidth-2])}
 const observer=new ResizeObserver(sync)
 observer.observe(rail)
 const items=new MutationObserver(sync)
 items.observe(rail,{childList:true})
 rail.addEventListener('scroll',sync,{passive:true});sync()
 return ()=>{observer.disconnect();items.disconnect();rail.removeEventListener('scroll',sync)}
 },[])
 function move(n){
 const rail=ref.current.closest('.drip,.homeBlock').querySelector('.pickRail,.grid,.reviewRail')
 const step=(rail.firstElementChild?.getBoundingClientRect().width||0)+parseFloat(getComputedStyle(rail).columnGap)
 rail.scrollBy({left:n*step*Math.max(1,Math.floor((rail.clientWidth+1)/step)),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 }
 return <div className="railNav" ref={ref} hidden={!range.some(Boolean)}>{[-1,1].map((n,i)=><button key={n} type="button" aria-label={i?'Next items':'Previous items'} disabled={!range[i]} onClick={()=>move(n)}><ChevronRight size={18}/></button>)}</div>
}
function Combo({live,cart,C,O,fail,rates,title='Build your drip'}){
 const [picks,Pick]=state([]),[active,select]=state(null)
 const options=live.filter(sum)
 const picked=picks.map(i=>({...i,...live.find(p=>p.id===i.id),qty:1}))
 const remaining=(p,size)=>p.stock[sizes.indexOf(size)]-(cart.find(i=>i.id===p.id&&i.size===size)?.qty||0)-picks.filter(i=>i.id===p.id&&i.size===size).length
 const cost=bill(picked,rates)
 function addAll(){
 const next=cart.map(c=>({...c}))
 for(const {id,size} of picks){
 const p=options.find(x=>x.id===id)
 if(!p||remaining(p,size)<0)return fail(Error('Stock changed. Remove the unavailable tee and choose again.'))
 const match=next.find(x=>x.id===id&&x.size===size)
 if(match)match.qty++;else next.push({id,size,qty:1})
 }
 C(next);Pick([]);O('Bag')
 }
 if(!options.length)return null
 const tee=options.find(p=>p.id===active)||options[0]
 const complete=picked.length===3
 const batch=10, start=Math.floor(options.indexOf(tee)/batch)*batch
 function browse(offset){select(options[start+offset*batch].id)}
 function choose(size){
 const next=[...picks,{id:tee.id,size,img:tee.img,name:tee.name,price:tee.price}]
 Pick(next)
 select(options[(options.indexOf(tee)+1)%options.length].id)
 }
 return <section className="drip">
 <div className="kitTitle"><h2>{title}</h2><strong>{rates.trio}% off</strong></div>
 <p className="kitIntro">Choose a tee, then tap a size. Free shipping on your trio.</p>
 <div className="kitBody">
 <div className="kitPreview"><img key={tee.id} src={complete?picked[2].img:tee.img} alt={complete?picked[2].name:tee.name}/><span>{complete?'3 / 3':'TEE 0'+(picked.length+1)+' / 03'}</span></div>
 <div className="kitCatalog">
 <div className="kitNav"><b>Pick a tee</b>{options.length>batch&&<div><button aria-label="Previous tees" disabled={complete||start===0} onClick={()=>browse(-1)}><ChevronRight size={18}/></button><span aria-live="polite">{start+1}–{Math.min(start+batch,options.length)} of {options.length}</span><button aria-label="Next tees" disabled={complete||start+batch>=options.length} onClick={()=>browse(1)}><ChevronRight size={18}/></button></div>}</div>
 <div className="teeChoices" role="group" aria-label="Choose a tee">{options.map((p,i)=><button className={i<start||i>=start+batch?'otherPage':''} key={p.id} aria-label={p.name} aria-pressed={!complete&&tee.id===p.id} disabled={complete} title={p.name} onClick={()=>select(p.id)}><img loading="lazy" src={p.img} alt=""/>{tee.id===p.id&&!complete&&<Check size={15}/>}</button>)}</div></div>
 <div className="kitDetails">
 {!complete?<><div className="kitName"><b>{tee.name}</b><span>{money(tee.price)}</span></div>
 <b className="kitSizeLabel">Choose a size</b><div className="kitSizes">{sizes.map(size=><button key={size} aria-label={tee.name+' '+size} disabled={remaining(tee,size)<1} onClick={()=>choose(size)}>{size}</button>)}</div></>:<div className="kitReady"><Check/> Your trio is ready</div>}
 <div className="kitProgress">
 <div className="slots">{[0,1,2].map(i=>picked[i]?<button key={i} aria-label={'Remove '+picked[i].name+' '+picked[i].size} onClick={()=>{select(picked[i].id);Pick(picks.filter((_,n)=>n!==i))}}><img src={picked[i].img} alt={picked[i].name}/><b>{picked[i].size}</b><X size={15}/></button>:<span key={i}>{i+1}</span>)}</div>
 <div aria-live="polite"><b>{picked.length}/3 picked</b>{!!picked.length&&<p>{money(cost.subtotal-cost.discount)}{cost.discount>0&&<small>Save {money(cost.discount)}</small>}</p>}</div></div>
 {complete&&<button className="primary" onClick={addAll}><ShoppingBag size={17}/>Add trio to bag · {money(cost.total)}</button>}
 </div></div></section>
}
function Points({points=0}){
 const [value,set]=state(points)
 effect(()=>{if(matchMedia('(prefers-reduced-motion: reduce)').matches){set(points);return}
 const start=performance.now();let frame
 function tick(now){const t=Math.min(1,(now-start)/700);set(Math.round(points*t));if(t<1)frame=requestAnimationFrame(tick)}
 frame=requestAnimationFrame(tick);return ()=>cancelAnimationFrame(frame)},[points])
 return <b>{value} pts</b>
}
function HomeFeed({me,live,grid,cart,C,O,fail,rates}){
 const [feed,set]=state({})
 const host=useRef(null)
 effect(()=>{if(!me)return;let active=true
 api('discover').then(d=>{if(active)set(d)}).catch(fail)
 return ()=>{active=false}},[me?.email])
 const rows=me?.layout?.rows||feed.layout?.rows||homeRows
 const find=id=>live.find(p=>p.id===id)
 const reviews=(feed.ratings||[]).filter(r=>find(r.product))
 effect(()=>{
 if(!host.current||!window.IntersectionObserver)return
 const ob=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('arrived');ob.unobserve(e.target)}}))
 host.current.querySelectorAll('.homeBlock').forEach(el=>ob.observe(el))
 return ()=>ob.disconnect()
 },[feed,live.length])
 function section({key,title,show,image}){
 if(!show)return null
 let body,link,heading=true
 switch(key){
 case 'fresh':link='New In';body=grid(live.filter(sum).sort((a,b)=>b.id-a.id).slice(0,4));break
 case 'best':if(!live.some(p=>sum(p)&&p.sold>0)){title='Featured tees';link='Shop';body=grid(live.filter(sum).slice(0,4));break}link='Best Sellers';body=grid(live.filter(p=>sum(p)&&p.sold>0).reverse().sort((a,b)=>(b.sold||0)-(a.sold||0)).slice(0,4));break
 case 'combo':heading=false;body=<Combo {...{title,live,cart,C,O,fail,rates}}/>;break
 case 'vibes':heading=false;body=<Vibes title={title}/>;break
 case 'reviews':if(!reviews.length)return null;body=<div className="reviewRail">{reviews.map((r,i)=><article key={i}><strong>{'★'.repeat(r.rating)}</strong><p>{r.text}</p>{r.photo&&<img src={r.photo} alt="Customer review"/>}<Btn className="under" to={'shirt/'+r.product}>{find(r.product).name} ↗</Btn></article>)}</div>;break
 case 'club':heading=false;body=<div className="clubCard"><div><h2>{title}</h2><Points points={me?.points}/></div><p>{me?.club&&<ClubTerms rules={me.club}/>}</p><Btn to="Account" onClick={()=>{sessionStorage.clubJump="1";go("Account")}}>My rewards <ChevronRight size={16}/></Btn></div>;break
 case 'why':body=<div className="whyGrid">{[[Check,'Verified reviews','Only buyers with delivered orders can review.','Shop'],[Truck,'India delivery','Free shipping on two or more tees.','Shipping'],[RotateCcw,'Size exchanges','Request an exchange from My orders.','Returns'],[ShoppingBag,'Pay on delivery','Choose cash or UPI at your door.','Shop']].map(([Icon,label,text,to])=><Btn key={label} to={to}><Icon/><b>{label}</b><span>{text}</span></Btn>)}</div>;break
 default:return null
 }
 return <section key={key} className={'homeBlock home-'+key}>
 {image&&<img className="sectionArtwork" src={image} alt="" loading="lazy"/>}
 {heading&&<div className="row heading"><h2>{title}</h2><div className="railGroup">{link&&<Btn to={link} className="under">View all</Btn>}{key==='reviews'&&<RailButtons/>}</div></div>}{body}</section>
 }
 return <div className="homeFeed" ref={host}>{rows.map(section)}</div>
}
function Choices({children,name,value,defaultValue,onChange,disabled,...props}){
 const options=Children.toArray(children).map(({props:p})=>[p.value??p.children,p.children])
 const [local,set]=state(defaultValue||options[0]?.[0])
 const current=value??local
 return <div className="choiceSet" role="group" {...props}>
 {name&&<input type="hidden" name={name} value={current}/>}
 {options.map(([key,label])=><button type="button" key={key} disabled={disabled} aria-pressed={current===key} onClick={()=>{set(key);onChange?.({target:{value:key}})}}>{label}</button>)}
 </div>
}
function RecordView({title,children}){
 const ref=useRef(null),[active,set]=state(false)
 return <div className="entryCard"><div className="entryTitle">{title}</div>
 <button className="under" onClick={()=>{set(true);ref.current.showModal()}}>View details ↗</button>
 <dialog ref={ref} onClose={()=>set(false)}><div className="entryHead"><b>Details</b><button aria-label="Close details" onClick={()=>ref.current.close()}><X/></button></div>
 {active&&<><div className="entryTitle">{title}</div>{children}</>}</dialog></div>
}
function productPhotos(p){
 if(p.images?.length)return p.images
 const i=p.id-1
 if(initial[i]?.img===p.img&&p.img)return [p.img,'/model-'+i+'.webp','/angle-'+i+'.webp','/back-'+i+'.webp']
 return p.img?[p.img]:[]
}
function Gallery({p}){
 const touch=useRef(0)
 const images=productPhotos(p),[current,select]=state(images[1]?.startsWith("/model-")?1:0)
 return <div className="productGallery"><img onTouchStart={e=>touch.current=e.touches[0].clientX} onTouchEnd={e=>{const dx=touch.current-e.changedTouches[0].clientX;if(Math.abs(dx)>50)select((current+images.length+Math.sign(dx))%images.length)}} className="feature" alt={p.name} src={images[current]||p.img}/>{p.spin&&images.length>=4&&<label>360° · Drag to rotate<input style={{width:'100%',accentColor:'crimson'}} type="range" min="0" max={images.length-1} value={current} onChange={e=>select(+e.target.value)}/></label>}{images.length>1&&<div className="thumbs galleryStrip">{images.map((url,i)=><button key={i} aria-pressed={i===current} onClick={()=>select(i)}><img src={url} alt={'View photo '+(i+1)}/><span>{url.startsWith('/model-')?'On model':url.startsWith('/angle-')?'Angle':url.startsWith('/back-')?'Back':url.startsWith('/tee-')?'Front':'Photo '+(i+1)}</span></button>)}</div>}</div>
}
const dealText=c=>(c.kind==='percent'?c.value+'%':money(c.value))+' off'+(c.minimum?' on '+money(c.minimum)+'+':'')
function Coupons({offers,orders,refresh,fail}){
 async function save(offer){try{await api('voucher',{offer});await refresh();return true}catch(e){fail(e)}}
 return <><form className="box vouchers" onSubmit={async e=>{e.preventDefault();const f=e.target,d=Object.fromEntries(new FormData(f));d.code=d.code.trim().toUpperCase();if(offers.some(c=>c.code===d.code))return fail(Error('Use a different code'));if(await save({...d,value:+d.value,minimum:+d.minimum,active:true}))f.reset()}}>
 <h3>Create checkout offer</h3><p>One code per order. Applied after bundle savings, before shipping. Share codes directly with shoppers. They enter a code at checkout.</p>
 <label>Code<input name="code" pattern="[A-Za-z0-9_\-]{3,24}" required placeholder="WELCOME10"/></label>
 <div className="cityFields"><div>Discount<Choices name="kind"><option value="percent">Percent</option><option value="fixed">Rupees</option></Choices></div><label>Value<input type="number" name="value" min="1" required/></label></div>
 <label>Minimum spend (₹)<input type="number" min="0" name="minimum" defaultValue="0" required/></label><button className="primary">Publish coupon</button></form>
 {offers.map(c=>{const used=orders.filter(o=>o.coupon===c.code);return <div className="box" key={c.code}><div className="row"><b>{c.code} · {dealText(c)}</b><button className="under" onClick={()=>save({...c,active:!c.active})}>{c.active?'Disable':'Activate'}</button></div><p>{used.length} orders · {money(used.reduce((n,o)=>n+o.saving,0))} saved</p></div>})}</>
}
function Parcel({o}){
 const [copied,Copy]=state(false)
 if(!o.eta&&!o.tracking)return null
 return <div className="parcel">{o.eta&&!closed(o)&&o.status!=='Delivered'&&<p><b>Estimated delivery · {new Date(o.eta).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',dateStyle:'long'})}</b><br/>{o.days} calendar days from confirmation</p>}
 {o.tracking&&<><b>India Post · {o.tracking}</b><div className="tabs"><button onClick={async()=>{try{await navigator.clipboard.writeText(o.tracking);Copy(true)}catch{window.prompt('Copy tracking ID',o.tracking)}}}>{copied?'Copied':'Copy ID'}</button><a href="https://www.indiapost.gov.in/" target="_blank" rel="noopener noreferrer">Track on India Post</a></div><small>Paste the ID into Track and Trace for postal scans. </small></>}</div>
}
function Activity({rows,now,title,os}){
 const [query,Q]=state('')
 const matches=rows.filter(v=>(v.key.slice(-6)+' '+(v.name||'')+' '+v.page+' '+v.items.map(i=>i.name).join(' ')).toLowerCase().includes(query.toLowerCase()))
 const pages=Object.entries(rows.reduce((a,v)=>{a[v.page]=(a[v.page]||0)+1;return a},Object.create(null))).sort((a,b)=>b[1]-a[1]).slice(0,5)
 const carts=rows.filter(v=>v.items.length),added=rows.filter(v=>v.added).length
 return <section className="activity">
 <div className="insights"><section><h3>Last page seen</h3>{pages.length?pages.map(([k,n])=><div className="meter" key={k}><div className="row"><span>{k}</span>{n}</div><i style={{width:n*100/rows.length+'%'}}/></div>):'No page activity yet'}</section>
 <section><h3>Shopping activity</h3>{[['Sessions',rows.length],['Added to bag',added],['Open bags',carts.length],['At checkout',rows.filter(v=>v.page==='Checkout').length]].map(([k,n])=><div className="meter" key={k}><div className="row">{k}<b>{n}</b></div><i style={{width:100*n/(rows.length||1)+'%'}}/></div>)}<b>{money(amount(carts))} in bags</b></section></div>
 {title!=='Overview'&&<input type="search" placeholder="Find a visitor, page or product" value={query} onChange={e=>Q(e.target.value)}/>}
 {matches.slice(0,title==='Overview'?5:matches.length).map(v=><RecordView key={v.key} title={<>{v.name||'Visitor '+v.key.slice(-6)} · {v.entered?stamp(v.entered):'Entry time unknown'} · {v.page} · <strong>{now-v.ts<60000?'Live':v.items.length&&now-v.ts>=1800000?'Abandoned':Math.floor((now-v.ts)/60000)+' min ago'}</strong> · {money(v.total)}</>}><p>Last seen {stamp(v.ts)}</p>{v.items.length?v.items.map(i=><div className="rank" key={i.id+i.size}>{i.name} · {i.size} × {i.qty}<b>{money(i.price*i.qty)}</b></div>):'Empty bag'}</RecordView>)}
 {!matches.length&&<p>No matching sessions.</p>}</section>
}
function Areas({dash,history,days,period}){
 const [search,setSearch]=state(''),[outside,toggle]=state(true)
 const d=dash.demand
 if(!d||d.days!==days)return <p>Loading delivery checks…</p>
 const rows=d.checks.filter(r=>r.pin.includes(search)&&(!outside||r.outside))
 const sum=k=>d.checks.reduce((n,r)=>n+r[k],0)
 const max=Math.max(1,...rows.map(r=>outside?r.outside:r.checks))
 const cities=new Map()
 for(const visit of history){
 if(days&&visit.ts<dash.now-days*86400000)continue
 const name=visit.area||'Location unavailable'
 cities.set(name,(cities.get(name)||0)+1)
 }
 return <section className="areaReport">
 <div className="tabs">{[7,30,0].map(n=><button key={n} className={days===n?'selected':''} aria-pressed={days===n} onClick={()=>period(n)}>{n?n+' days':'All time'}</button>)}</div>
 <div className="areaStats">{[['PINs checked',d.checks.length],['Total checks',sum('checks')],['Unique browsers',d.unique],['Outside coverage',sum('outside')]].map(([label,n])=><div key={label}>{label}<strong>{n}</strong></div>)}</div>
 <section className="box"><h2>Delivery demand</h2><p>Repeated checks of the same PIN on the same product or checkout count once per browser per minute.</p>
 <div className="tabs"><button className={outside?'selected':''} onClick={()=>toggle(true)}>Outside coverage</button><button className={!outside?'selected':''} onClick={()=>toggle(false)}>All checks</button></div>
 <input type="search" aria-label="Filter PIN codes" placeholder="Search PIN or prefix" value={search} onChange={e=>setSearch(e.target.value.replace(/\D/g,'').slice(0,6))}/>
 {!rows.length&&<p>No matching checks yet.</p>}
 {rows.map(r=><article key={r.pin}><div className="row"><b>{r.pin}</b><strong>{outside?r.outside:r.checks} {outside?'unavailable':'total'}</strong></div>
 <div className="areaBar"><i style={{width:100*(outside?r.outside:r.checks)/max+'%'}}/></div>
 <div>All checks for this PIN · {r.browsers} browsers · {r.checks-r.checkout} product · {r.checkout} checkout</div><small>Last checked {stamp(r.latest)}</small></article>)}</section>
 <section className="box"><h2>Visitor areas</h2><p>Approximate network locations by session, separate from delivery PINs. Some visits have no location data.</p>
 {[...cities].sort((a,b)=>b[1]-a[1]).map(([city,n])=><article className="row" key={city}><b>{city}</b><span>{n} {n===1?'visit':'visits'}</span></article>)}</section>
 <section className="box"><h2>Latest PIN checks</h2>{!d.recent.length&&<p>Checks will appear here.</p>}{d.recent.map((r,i)=><article key={i}><b>{r.pin} · {r.covered?'Available':'Outside coverage'}</b><div>{r.tee||'Checkout'} · {stamp(r.ts)}</div></article>)}</section>
 </section>
}

function Traffic({history,visits,now}){
 const [period,Period]=state(0)
 const zone=19800000,day=86400000,today=Math.floor((now+zone)/day)*day-zone
 const starts=[today,today-6*day,today-29*day,0]
 const known=history.filter(v=>v.entered)
 const data=known.filter(v=>v.entered>=starts[period])
 const unique=rows=>new Set(rows.map(v=>v.person)).size
 const live=visits.filter(v=>now-v.ts<60000)
 const unit=period===0?3600000:day
 const buckets=new Map()
 const key=t=>period===3?new Date(t+zone).toISOString().slice(0,7):Math.floor((t+zone)/unit)
 if(period!==3)for(let i=starts[period];i<today+day;i+=unit)buckets.set(key(i),0)
 for(const v of data)buckets.set(key(v.entered),(buckets.get(key(v.entered))||0)+1)
 const bars=[...buckets].sort(([a],[b])=>a<b?-1:1),peak=Math.max(1,...buckets.values())
 return <section className="traffic"><div className="tasks">{[['Live now',unique(live),'Live visitors'],['Visitors today',unique(history.filter(v=>v.ts>=today)),'Sessions'],['All-time visitors',unique(history),'Customers'],['Recorded visits',history.length,'Sessions']].map(([k,n,to])=><Btn key={k} to={'Admin/'+to}><span>{k}</span><b>{n}</b><ChevronRight size={16}/></Btn>)}</div>
 <div className="box"><div className="row"><h3>Visit start times · IST</h3><strong>{data.length} visits</strong></div>
 <div className="tabs">{['Today','7 days','30 days','All time'].map((x,i)=><button key={x} className={period===i?'selected':''} onClick={()=>Period(i)}>{x}</button>)}</div>
 <div className="histogram">{bars.map(([k,n])=>{
 const d=new Date(k*unit),label=period===3?k:period===0?String(d.getUTCHours()).padStart(2,'0')+':00':d.toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'UTC'})
 return <div key={k} title={label+' · '+n+' visits'}><b>{n}</b><i style={{height:n?Math.max(6,108*n/peak):2}}/><small>{label}</small></div>
 })}</div>
 <p>{unique(data)} unique accounts started visits in this period. Live counts include accounts seen in the last minute. A new visit begins after 30 minutes away.</p>
 {history.length>known.length&&<small>{history.length-known.length} older visits have no entry time and are excluded from the chart.</small>}</div></section>
}
function Customers({orders,render,people,history,now}){
 const [q,Q]=state(''),[mode,Mode]=state('All')
 const groups=people.map(p=>{
 const list=orders.filter(o=>o.person===p.person),sessions=history.filter(v=>v.person===p.person)
 return {...p,list,sessions,total:amount(list.filter(o=>o.status==='Delivered')),live:!!sessions.length&&now-sessions[0].ts<60000}
 }).sort((a,b)=>(b.sessions[0]?.ts||0)-(a.sessions[0]?.ts||0))
 const visible=groups.filter(g=>(mode==='All'||(mode==='Live'?g.live:mode==='Buyers'?g.list.length:!g.list.length))&&[g.email,g.name,g.phone,g.city].join(' ').toLowerCase().includes(q.toLowerCase()))
 return <><div className="summaryLine row"><b>{groups.length} accounts</b><b>{groups.filter(g=>g.list.length>1).length} repeat buyers</b><b>{money(amount(orders.filter(o=>o.status==='Delivered')))} delivered</b></div>
 <input type="search" placeholder="Name, email, mobile or city" value={q} onChange={e=>Q(e.target.value)}/>
 <div className="tabs">{['All','Live','Buyers','No orders'].map(x=><button key={x} onClick={()=>Mode(x)} className={mode===x?'selected':''}>{x}</button>)}</div>
 {!visible.length&&<p>No matching customers.</p>}
 {visible.map(g=><RecordView key={g.person} title={<><b>{g.name||g.email||'Visitor '+g.person.slice(-6)}</b> · {g.live?'Live · ':''}{g.sessions.length} visits · {g.list.length} orders · {money(g.total)} delivered</>}><p>{[g.email,g.phone,g.city].filter(Boolean).join(' · ')}</p>{g.sessions.map(v=><p key={v.key}>Entered {v.entered?stamp(v.entered):'time unavailable'} · Last seen {stamp(v.ts)} · {v.page}</p>)}{g.list.map(o=>render(o,true))}</RecordView>)}</>
}
function Catalog({products,Products,refresh,fail,inventory}){
 const [edit,A]=state(null),[images,Images]=state([]),[busy,Busy]=state(''),[q,Q]=state(''),[filter,F]=state(inventory?'Low stock':'All')
 const img=images[0]||''
 function open(p){A(p);Images(productPhotos(p));window.scrollTo(0,0)}
 async function upload(files){
 if(files.length+images.length>8)return fail(Error('Choose up to eight images in total'))
 Busy('Uploading…')
 try{
 for(const file of files){
 if(file.size>5242880||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Choose a JPG, PNG or WebP up to 5 MB')
 const preview=new Image();preview.src=URL.createObjectURL(file)
 try{await preview.decode()}finally{URL.revokeObjectURL(preview.src)}
 const r=await fetch('/photos',{method:'POST',body:file})
 if(!r.ok)throw Error('Upload failed. Check the image and try again.')
 const url=(await r.json()).url;Images(old=>[...old,url])}
 }catch(e){fail(e)}finally{Busy('')}
 }
 async function save(e){
 e.preventDefault();const f=Object.fromEntries(new FormData(e.target))
 Busy('Saving…')
 try{const d=await api('edit',{original:edit,product:{...edit,color:f.color.trim(),spin:!!f.spin,name:f.name.trim(),cat:f.cat,img,images,price:+f.price,hidden:!!f.hidden,stock:sizes.map(k=>+f[k])}})
 Products(d.products);A(null);refresh()}catch(e){fail(e)}finally{Busy('')}
 }
 const rows=products.filter(p=>(p.name+' '+p.cat).toLowerCase().includes(q.trim().toLowerCase())&&(filter==='All'||(filter==='Hidden'?p.hidden:!p.hidden&&(filter==='Sold out'?!sum(p):p.stock.some(n=>n<=2)))))
 if(edit)return <form className="editor" onSubmit={save}><div><h3>{edit.id?'Edit T-shirt':'New T-shirt'}</h3><div className="photo">{img?<img src={img} alt="Product preview"/>:<span>Product photo</span>}</div>
 <div className="thumbs">{images.map((url,i)=><div key={i}><button type="button" aria-pressed={i===0} onClick={()=>Images([url,...images.filter((_,j)=>i!==j)])}><img src={url} alt={'Make cover '+(i+1)}/></button><button type="button" onClick={()=>Images(images.filter((_,j)=>j!==i))}>Remove</button></div>)}</div>
 <label className="upload">{busy||'Add photos'}<input multiple type="file" disabled={!!busy} accept="image/png,image/jpeg,image/webp" onChange={e=>{upload([...e.target.files]);e.target.value=''}}/></label><p>{images.length}/8 · JPG, PNG or WebP up to 5 MB each. Tap a photo to make it the cover.</p>
 <div><b>Add image by URL</b><input type="url" id="galleryUrl" placeholder="https://"/><button type="button" onClick={()=>{const el=document.getElementById('galleryUrl');if(images.length<8&&el.value.startsWith('https://')){Images([...images,el.value]);el.value=''}}}>Add link</button></div></div>
 <div><label>T-shirt name<input required name="name" defaultValue={edit.name}/></label><label>Price (₹)<input required type="number" min="1" name="price" defaultValue={edit.price}/></label>
 <label>Colour<input name="color" defaultValue={edit.color||""} placeholder="One colour per listing"/></label><div>Category<Choices name="cat" defaultValue={edit.cat}>{cats.map(c=><option key={c}>{c}</option>)}</Choices></div>
 <label className="clubToggle"><input type="checkbox" name="spin" defaultChecked={edit.spin}/> Enable 360° scrubber · add 4–8 ordered angles</label><h3>Available units</h3><div className="stocks">{sizes.map((s,i)=><label key={s}>{s}<input name={s} type="number" required min="0" defaultValue={edit.stock[i]}/></label>)}</div>
 <label><input type="checkbox" name="hidden" defaultChecked={edit.hidden}/> Hide from shop</label>
 <button className="primary" disabled={!!busy||!img}>Save product</button><button disabled={!!busy} type="button" onClick={()=>A(null)}>Cancel</button></div></form>
 return <><div className="row summaryLine"><span>{rows.length} products · {rows.reduce((n,p)=>n+sum(p),0)} units</span><button className="primary" onClick={()=>open({id:0,stock:sizes.map(()=>0)})}>Add product</button></div>
 <input type="search" placeholder="Search by product or category" value={q} onChange={e=>Q(e.target.value)}/>
 <div className="tabs">{['All','Low stock','Sold out','Hidden'].map(t=><button key={t} className={filter===t?'selected':''} onClick={()=>F(t)}>{t}</button>)}</div>
 <p>Red indicates two or fewer units in a size.</p>{!rows.length&&<p>No matching products.</p>}
 {rows.map(p=><div className="line" key={p.id}><img src={p.img} alt={p.name} onMouseEnter={e=>{const next=productPhotos(p)[1];if(next)e.currentTarget.src=next}} onMouseLeave={e=>e.currentTarget.src=p.img}/><div><b>{p.name}</b><p>{money(p.price)} · {sum(p)} units {p.hidden?' · Hidden':''}</p><div className="sizeList">{sizes.map((s,i)=><span key={s} className={p.stock[i]<=2?'low':''}>{s} · {p.stock[i]}</span>)}</div></div><button className="under" onClick={()=>open(p)}>Edit</button></div>)}</>
}

function SalesPanel({orders,now,overview,renderOrder,route}){
 const reports=report(orders,now)
 const [, ,periodKey,mode,statusKey]=route.split('/')
 const [period,Period]=state(periods[periodKey]?Number(periodKey):3),[stage,Stage]=state(statuses.includes(statusKey)?statusKey:'All'),[search,SearchText]=state(''),[basis,Basis]=state(mode==='sales'?'sales':'placed')
 const selected=reports[period],base=selected[basis]
 const term=search.trim().toLowerCase().replace(/^#/,'')
 const found=base.filter(o=>(stage==='All'||stage===o.status)&&[o.id,...(o.previousIds||[]),o.tracking,o.address.name,o.email,o.address.phone,o.address.city,...o.items.map(i=>i.name)].join(' ').toLowerCase().includes(term))
 const tally=rows=>statuses.map(s=>rows.filter(o=>o.status===s).length)
 const date=t=>new Date(t).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short'})
 function choose(i,b,s='All'){if(overview)return go('Admin/Orders/'+i+'/'+b+'/'+s);Period(i);Basis(b);Stage(s);SearchText('')}
 function counts(rows){const nums=tally(rows);return <div className="stageCounts">{statuses.map((s,i)=><button key={s} aria-pressed={stage===s&&basis==='placed'} onClick={()=>choose(overview?3:period,'placed',stage===s?'All':s)}><b>{nums[i]}</b>{s==='Order placed'?'Awaiting approval':s}</button>)}</div>}
 return <section className="salesPanel">
 {overview?<><h3>Sales by delivery date</h3><div className="salesCards">{reports.slice(0,3).map((r,i)=><section key={r.name}>
 <div className="row"><b>{r.name}</b><span>{i===0?date(now):date(r.start)+' – '+date(now)}</span></div>
 <button className="salesAmount" onClick={()=>choose(i,'sales')}>{money(r.total)}</button>
 <div className="row"><button onClick={()=>choose(i,'sales')}>{r.sales.length} delivered</button><button onClick={()=>choose(i,'placed')}>{r.placed.length} placed</button></div>
 </section>)}</div>
 <p>Sales include shipping and deduct approved refunds on the original delivery date. Payment collection is not verified. Weeks start Monday, India time.</p>
 <h3>Current order status · {orders.length} orders</h3>{counts(orders)}
 </>:<>
 <div className="tabs">{periods.map((x,i)=><button key={x} className={period===i?'selected':''} onClick={()=>choose(i,basis)}>{x}</button>)}</div>
 <div className="salesTools"><Choices aria-label="Date basis" value={basis} onChange={e=>choose(period,e.target.value)}><option value="placed">By order date</option><option value="sales">By delivery date</option></Choices>
 <Choices aria-label="Order status" value={stage} disabled={basis==='sales'} onChange={e=>Stage(e.target.value)}><option value="All">{basis==='sales'?'Delivered':'All statuses'}</option>{statuses.map(s=><option key={s}>{s}</option>)}</Choices>
 <input type="search" aria-label="Search orders" placeholder="Order ID, customer, city or item" value={search} onChange={e=>SearchText(e.target.value)}/></div>

 <div className="row summaryLine"><b>{found.length} orders · {money(amount(found))} {basis==='sales'?'delivered':'order value'}</b><button className="under" disabled={!found.length} onClick={()=>downloadReport([['Order','Placed IST','Status','Value INR','Units'],...found.map(o=>[o.id,stamp(o.date),o.issue||o.status,net(o),o.items.reduce((n,i)=>n+i.qty,0)])])}>Export CSV</button><button className="under" disabled={!found.length} onClick={()=>excelOrders(found)}>Excel XML</button><button className="under" onClick={()=>choose(3,'placed')}>Reset</button></div>
 {found.length?found.map(o=><RecordView className="saleRow" key={o.id} title={<><span><b>{o.id}</b> · {o.address.name}<small>{stamp(basis==='sales'?(delivered(o)||o.date):o.date)}</small></span><strong>{o.issue&&o.issue!=='Normal'?o.issue:o.status}</strong><b>{money(net(o))}</b></>}>{renderOrder(o,true)}</RecordView>):<p>No orders match this view.</p>}</>}
 </section>
}

function Offers({rates}){
 const offers=[<><b>{rates.pair}% OFF</b> 2 tees</>,<><b>{rates.trio}% OFF</b> 3+ tees</>,<><Truck size={18}/>Free shipping on 2+ tees</>]

 const [paused,setPaused]=state(false)
 effect(()=>{const pref=matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>setPaused(pref.matches);sync();pref.addEventListener('change',sync);return ()=>pref.removeEventListener('change',sync)},[])
 return <section className="bundleStrip" aria-label="Store offers">
 <Btn to="Shop" aria-label={rates.pair+"% off 2 tees, "+rates.trio+"% off 3+ tees, free shipping on 2+ tees"}>
 <span className="ribbon" aria-hidden="true" style={{animationPlayState:paused?'paused':'running'}}>{Array.from({length:10},(_,i)=><span className="offerGroup" key={i}>{offers.map((offer,j)=><span key={j}>{offer}</span>)}</span>)}</span>
 </Btn><button aria-label={paused?'Play offers':'Pause offers'} onClick={()=>setPaused(p=>!p)}>{paused?<Play size={16}/>:<Pause size={16}/>}</button>
 </section>
}
function Vibes({title}){
 effect(()=>{
 const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('seen');observer.unobserve(e.target)}}))
 document.querySelectorAll('.vibe').forEach(el=>observer.observe(el))
 return ()=>observer.disconnect()
 },[])
 return <section className="vibes"><h2>{title}</h2><div>{[['Graphic','/graphic-studio.webp'],['Oversized','/oversized-studio.webp'],['Essentials','/tee-hero.webp']].map(([name,img],i)=><Btn key={name} to={name} className="vibe" style={{'--delay':i*90+'ms'}}><img src={img} loading="lazy" alt=""/><span>{name}</span></Btn>)}</div></section>
}
export default function Store({startAdmin=false,startPage='Home'}={}){
 const [page,P]=state(startAdmin?'Admin':startPage),[products,Products]=state(initial),[me,Me]=state(null),[cart,setCart]=state([]),[saved,S]=state([]),[overlay,O]=state(''),[slide,L]=state(0),[query,Q]=state(''),[sort,T]=state('Featured'),[stock,F]=state(false),[cols,G]=state(4),[size,Z]=state(''),[qty,N]=state(1),[error,E]=state(''),[busy,B]=state(false),[orders,R]=state([]),[dash,D]=state(null),[edit,A]=state(null),[token,K]=state('')
 const [ordersReady,OrdersReady]=state(false)
 const [loadFailed,LoadFailed]=state(false)
 const pendingBag=useRef([])
 function C(next){
  if(!me)pendingBag.current=next
  setCart(next)
 }
 const pendingHearts=useRef(new Set())
 const [playing,PlaySlides]=state(false),[inView,InView]=state(true)
 const [selected,Sizes]=state([]),[price,Price]=state(-1)
 function clearFilters(){Sizes([]);Price(-1);F(false);T('Featured')}
 function toggleSize(i){Sizes(selected.includes(i)?selected.filter(n=>n!==i):[...selected,i])}
 const chips=[...(sort==='Featured'?[]:[[sort,()=>T('Featured')]]),...selected.map(i=>['Size '+sizes[i],()=>toggleSize(i)]),...(price<0?[]:[[budgets[price],()=>Price(-1)]]),...(stock?[['In stock',()=>F(false)]]:[])]
 const admin=startAdmin&&page.startsWith('Admin'),tab=page.split('/')[1]||'Overview',product=products.find(p=>page==='shirt/'+p.id),home=page==='Home'
 const [auth,Auth]=state(false)
 function fail(e){if(e.message!=='Sign in to continue')E(e.message||'Please try again')}
 effect(()=>{const show=()=>Auth(true);window.addEventListener('store-auth',show);return ()=>window.removeEventListener('store-auth',show)},[])

 effect(()=>{
 function navigate(){Notice(null);P(decodeURIComponent(location.hash.slice(1))||(startAdmin?'Admin':startPage));O('');N(1);Z('');Q('');clearFilters();A(null);E('');scrollTo(0,0)}
 navigate();addEventListener('hashchange',navigate)
 loadStore()
 return ()=>removeEventListener('hashchange',navigate)
 },[])
 function loadStore(){
 LoadFailed(false);E('')
 api('load',{ref:new URLSearchParams(location.search).get('ref')}).then(d=>{
 if(d.referral)Apply(d.referral)
 if(location.search.includes('ref=')){const url=new URL(location.href);url.searchParams.delete('ref');window.history.replaceState(window.history.state,'',url)}
 Products(d.products)
 const merged=mergeBag(d.cart,pendingBag.current,d.products)
 const quantity=rows=>rows.reduce((n,row)=>n+row.qty,0)
 if(quantity(merged)<quantity(d.cart)+quantity(pendingBag.current)){
  Notice(null)
  E('Stock changed. Check your bag before ordering.')
 }
 setCart(merged)
 const ids=[...new Set([...d.saved,...pendingHearts.current])]
 if(pendingHearts.current.size)api('save',{ids}).catch(fail)
 S(ids);Me(d);K(crypto.randomUUID())}).catch(e=>{LoadFailed(true);fail(e)})
 }
 const [days,period]=state(30)
 function refresh(){return api('dashboard',{areas:tab==='Areas',days}).then(d=>{D(d);Products(d.products)}).catch(fail)}
 effect(()=>{
 if(!me||auth)return
 if(admin){if(!me.admin)return;refresh();const id=setInterval(refresh,8000);return ()=>clearInterval(id)}
 let timer,alive=true
 if(['Account','My orders','Contact','Returns'].includes(page)||page.startsWith('Order/')){
  const reload=()=>{if(!document.hidden)api('orders').then(d=>{if(alive){R(d.orders);OrdersReady(true);Me(m=>m.points===d.points&&JSON.stringify(m.club)===JSON.stringify(d.club)?m:{...m,points:d.points,club:d.club})}}).catch(fail)}
  reload();timer=setInterval(reload,12000)
 }
 function ping(){if(!document.hidden&&!busy)api('visit',{cart,product:product?.id,page:overlay==='Bag'?'Bag':product?.name||page}).then(d=>{if(alive&&d.products){Products(d.products);if(JSON.stringify(d.prefs)!==JSON.stringify(me.prefs)||JSON.stringify(d.layout)!==JSON.stringify(me.layout))Me(m=>({...m,layout:d.layout,prefs:d.prefs}))}}).catch(fail)}
 ping();const id=setInterval(ping,20000);document.addEventListener('visibilitychange',ping)
 return ()=>{alive=false;clearInterval(timer);clearInterval(id);document.removeEventListener('visibilitychange',ping)}
 },[me,page,cart,overlay,admin,busy,auth,days])
 const [coupon,Apply]=state(null)
 effect(()=>{if(!cart.length)Apply(c=>c?.code.startsWith('CLUB')?c:null)},[cart])
 const [usePoints,Use]=state(false)
 const rates=me?.layout?.rates||defaultRates
 const items=cart.map(c=>({...products.find(p=>p.id===c.id),...c})),total=offerTotal(items,coupon,rates)
 const points=usePoints?Math.max(0,Math.min(me?.points||0,total.total)):0
 total.total-=points
 const [notice,Notice]=state(null)
 effect(()=>{if(!notice)return;const timer=setTimeout(()=>Notice(null),notice.removed?5500:2400);return ()=>clearTimeout(timer)},[notice])
 function remove(p){
 C(old=>old.filter(c=>c.id!==p.id||c.size!==p.size))
 Notice({id:crypto.randomUUID(),removed:p,label:'Removed from bag',name:p.name})
 }
 function add(p,s,n){
 if(!s)return E('Select a size first')
 const match=c=>c.id===p.id&&c.size===s,q=(cart.find(match)?.qty||0)+n
 if(q>p.stock[sizes.indexOf(s)]||p.hidden)return E('No more stock available in this size')
 Notice({id:crypto.randomUUID(),decrease:n<0,label:n>0?'Added to bag':'Quantity updated',name:p.name});C([...cart.filter(c=>!match(c)),...(q>0?[{id:p.id,size:s,qty:q}]:[])]);E('');if(page!=='Checkout')O('Bag')
 }
 function heart(id){const ids=saved.includes(id)?saved.filter(x=>x!==id):[...saved,id];S(ids);if(!me){pendingHearts.current=new Set(ids);return}api('save',{ids}).catch(fail)}
 const terms=query.trim().toLowerCase().split(/\s+/)
 let live=products.filter(p=>!p.hidden),list=live.filter(p=>(!cats.includes(page)||p.cat===page)&&(page!=='Wishlist'||saved.includes(p.id))&&matches(p,selected,price,stock)&&terms.every(term=>(p.name+' '+(p.color||'')+' '+p.cat+' tee tees t-shirt tshirt').toLowerCase().includes(term)))
 if(page==='New In'||sort==='Newest')list.sort((a,b)=>b.id-a.id)
 if(page==='Best Sellers')list=list.filter(p=>p.sold>0)
 if((page==='Best Sellers'&&sort==='Featured')||sort==='Most popular')list.sort((a,b)=>(b.sold||0)-(a.sold||0))
 if(sort.includes('Price'))list.sort((a,b)=>(a.price-b.price)*(sort.endsWith('high')?1:-1))
 effect(()=>{
 if(!home||admin)return
 const node=document.querySelector('.hero')
 let x=0,y=0
 function start(e){x=e.touches[0].clientX;y=e.touches[0].clientY}
 function end(e){let dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5){L(i=>(i+(dx<0?1:2))%3)}}
 node?.addEventListener('touchstart',start,{passive:true});node?.addEventListener('touchend',end)
 return ()=>{node?.removeEventListener('touchstart',start);node?.removeEventListener('touchend',end)}
 },[home,admin])
 effect(()=>{
 if(!overlay)return
 const esc=e=>{if(e.key==='Escape')O('')}
 document.body.style.overflow='hidden';addEventListener('keydown',esc)
 return ()=>{document.body.style.overflow='';removeEventListener('keydown',esc)}
 },[overlay])
 effect(()=>{
  const pref=matchMedia('(prefers-reduced-motion: reduce)')
  const sync=()=>PlaySlides(!pref.matches)
  sync();pref.addEventListener('change',sync)
  return ()=>pref.removeEventListener('change',sync)
 },[])
 effect(()=>{
  if(!home)return
  const node=document.querySelector('.hero')
  const obs=new IntersectionObserver(([entry])=>InView(entry.isIntersecting),{threshold:0.3})
  obs.observe(node)
  return ()=>obs.disconnect()
 },[home])
 effect(()=>{
  if(!home||!playing||!inView||overlay)return
  const timer=setInterval(()=>{if(!document.hidden)L(i=>(i+1)%slides.length)},5000)
  return ()=>clearInterval(timer)
 },[home,playing,inView,overlay,slide])
 function chooseSlide(i){L((i+slides.length)%slides.length)}
 effect(()=>{
  if(!home)return
  const images=slides.map(s=>{const image=new Image();image.src=s[4];return image})
  return ()=>{images.length=0}
 },[home])
 const [shown,showSlide]=state(0)
 const nextPhoto=me?.prefs?.banners?.[slide]||slides[slide][4]
 effect(()=>{
 if(!home)return
 let ignore=false
 const img=new Image()
 img.src=nextPhoto
 img.decode().then(()=>{if(!ignore)showSlide(slide)}).catch(()=>{})
 return ()=>{ignore=true}
 },[slide,nextPhoto,home])
 const [title,accent,cta,target,original]=slides[shown],photo=me?.prefs?.banners?.[shown]||original
 const logo=<Btn className="logo" to="Home" aria-label="EXCLSV">{"EXCLSV".split("").map((c,i)=><span key={i} style={{animationDelay:i*55+"ms"}}>{c}</span>)}</Btn>

 const links=<>{['Shop',...cats,'New In','Best Sellers'].map(x=><Btn key={x} to={x} aria-current={page===x?"page":undefined}>{x==='Shop'?'All tees':x}</Btn>)}</>
 function grid(arr){return arr.length?<div className={'grid g'+cols}>{arr.map(p=><article key={p.id}><div className="pic"><a href={'/shirt/'+p.id} onClick={e=>{
 if(e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey){e.preventDefault();go('shirt/'+p.id)}
 }}><img src={p.img} alt={p.name} onMouseEnter={e=>{const next=productPhotos(p)[1];if(next)e.currentTarget.src=next}} onMouseLeave={e=>e.currentTarget.src=p.img}/></a><button className="fav" aria-label="Toggle wishlist" onClick={()=>heart(p.id)}><Heart key={String(saved.includes(p.id))} size={20} fill={saved.includes(p.id)?'crimson':'none'} color={saved.includes(p.id)?'crimson':'currentColor'}/></button>{(!sum(p)||p.id>6||p.id===1)&&<small className="tag">{!sum(p)?'Sold out':'New'}</small>}<Btn className="quick" to={'shirt/'+p.id} aria-label="Choose size"><Plus size={19}/></Btn></div><Btn className="name" to={'shirt/'+p.id}>{p.name}</Btn><div>{money(p.price)}</div></article>)}</div>:<div className="empty">No T-shirts here yet.<br/><Btn className="primary" to="Shop">Shop now</Btn></div>}
 function step(q,change,max){return <div className="step"><button aria-label="Decrease quantity" disabled={q<=1} onClick={()=>change(-1)}><Minus size={16}/></button>{q}<button aria-label="Increase quantity" disabled={q>=max} onClick={()=>change(1)}><Plus size={16}/></button></div>}
 const loading=<div role="status" className="bagLoading">{loadFailed||error?<button className="under" onClick={()=>location.reload()}>Retry</button>:'Loading…'}</div>
 const bag=<>{!me?<div role="status" className="bagLoading">{items.map(p=><div className="line" key={p.id+p.size}><img src={p.img} alt=""/><div><b>{p.name}</b><p>{p.size} × {p.qty}</p></div></div>)}{loadFailed?<button className="under" onClick={loadStore}>Retry loading bag</button>:<>{items.length?'Confirming availability…':'Loading your bag…'}<progress/></>}</div>:items.length?<>{items.map(p=><div className="line" key={p.id+p.size+p.qty}><img src={p.img}/><div><b>{p.name}</b><p>{p.size} · {money(p.price)}</p>{step(p.qty,n=>add(p,p.size,n),p.stock[sizes.indexOf(p.size)])}</div><button aria-label="Remove" onClick={()=>remove(p)}><Trash2 size={19}/></button></div>)}<p className="deal">{total.qty===1?'Add one more for '+rates.pair+'% off and free delivery':total.qty===2?'Add one more for '+rates.trio+'% off':rates.trio+'% off and free delivery applied'}</p><progress aria-label="Free shipping at two tees" max="2" value={Math.min(total.qty,2)}/><Redeem {...{coupon,Apply,items,rates}}/>{!!me?.points&&<label className="clubToggle"><input type="checkbox" checked={usePoints} onChange={e=>Use(e.target.checked)}/> Use Club credit · {money(Math.min(me.points,total.total+points))}</label>}{Object.entries({Subtotal:total.subtotal,Discount:-total.discount,...(total.saving?{[total.coupon]:-total.saving}:{}),Shipping:total.shipping,...(points?{'Club credit':-points}:{}),Total:total.total}).map(([k,v])=><p className="row" key={k}>{k}<b>{money(v)}</b></p>)}</>:<div className="empty"><ShoppingBag size={44}/><h3>Your bag’s looking lonely.</h3><Btn className="primary" to="Shop" onClick={()=>{O('');go('Shop')}}>Unleash the drip</Btn></div>}</>
 async function checkout(e){
 e.preventDefault();B(true)
 try{const {paymentMethod,gift,...address}=Object.fromEntries(new FormData(e.target));if(!accepts(address.pin,me.prefs,address.state))throw Error('We don’t deliver to this area yet. We hope to reach you soon!');let d=await api('buy',{gift,points,cart,coupon:total.coupon,address,paymentMethod,total:total.total,token});Products(d.products);Use(false);Me({...me,first:false,points:me.points-points});C([]);Notice(null);Apply(null);K(crypto.randomUUID());R([d.order]);go('Order/'+d.order.id)}catch(e){fail(e)}finally{B(false)}
 }
 const [filter,Filter]=state('All')
 function order(o,manage=false){
 return <section className="box purchase receipt" key={o.key||o.id}>
 {!manage&&page.startsWith('Order/')&&o.status==='Confirmed'&&<Approved/>}
 <div className="receiptHead"><b>#{o.id}</b><strong className="orderBadge">{o.issue&&o.issue!=='Normal'?o.issue:o.status==='Order placed'?'Awaiting confirmation':o.status}</strong></div>
 {manage&&<IdEditor key={o.id} {...{o,refresh,fail}}/>}
 <p className="placedAt">{stamp(o.date)} · {o.paymentMethod==='upi'?'UPI on delivery':'Cash on delivery'}</p>
 {o.items.map(i=><div className="ordered" key={i.id+i.size}><img src={i.img||products.find(p=>p.id===i.id)?.img||'/tee-hero.webp'} alt={i.name}/><div><b>{i.name}</b><p>Size {i.size} · Qty {i.qty}</p></div><b>{money(i.price*i.qty)}</b></div>)}
 <dl className="orderCosts">
 {Object.entries({Items:o.subtotal,...(o.discount?{'Bundle savings':-o.discount}:{}),...(o.saving?{['Coupon · '+o.coupon]:-o.saving}:{}),...(o.points?{'Club credit':-o.points}:{}),Shipping:o.shipping,'Order total':o.total}).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{label==='Shipping'&&!value?'Free':value<0?'−'+money(-value):money(value??0)}</dd></div>)}
 </dl>
 {closed(o)?<p>Returned to store · No payment due</p>:settlement(o).refund>0&&<p>Approved refund · {money(settlement(o).refund)} · Net total {money(net(o))}</p>}
 {settlement(o).restore>0&&<small>{settlement(o).restore} Club points restored</small>}
 <Service {...{o,manage,refresh,fail}} track={!manage&&['Account','My orders'].includes(page)}/>
 {manage&&o.recovered&&<p>Recovered cart</p>}
 <Parcel o={o}/>
 {(manage||page.startsWith('Order/'))&&<p><b>Deliver to</b><br/>{[o.address.name,o.address.street,o.address.landmark,o.address.city,o.address.state,o.address.pin,o.address.country].filter(Boolean).join(', ')}<br/>{o.address.phone}</p>}
 {manage&&(!o.issue||o.issue==='Normal')&&o.status!=='Delivered'&&<form className="dispatch" key={o.status+o.tracking+o.days+o.events?.length} onSubmit={async e=>{
  e.preventDefault()
  const form=e.currentTarget,fields=Object.fromEntries(new FormData(form))
  if(fields.tracking&&fields.status==='Packed')return E('Select Shipped to save a tracking ID')
  if(!fields.coordinates&&!fields.dispatch&&!fields.days&&!fields.tracking&&!fields.place?.trim()&&fields.status===o.status)return E('Choose a new status or enter a checkpoint')
  try{await api('status',{key:o.key,...fields});await refresh()}catch(e){fail(e)}
 }}>
 {statuses.indexOf(o.status)<2?<input type="hidden" name="status" value={statuses[statuses.indexOf(o.status)+1]}/>:<div>Update order<Choices name="status" defaultValue={o.status}>{statuses.slice(statuses.indexOf(o.status),statuses.indexOf(o.status)+2).map(s=><option value={s} key={s}>{s===o.status?'Add checkpoint':s}</option>)}</Choices></div>}
 <label>Store pin<input name="dispatch" placeholder={o.origin||'Latitude, longitude'}/></label>
 <label>Delivery pin<input name="coordinates" placeholder={o.address.coordinates||'Latitude, longitude'}/></label>
 <label>Days from confirmation<input name="days" type="number" min="1" max="90" defaultValue={o.days} placeholder="e.g. 5"/></label>
 {statuses.indexOf(o.status)>=2&&<label>India Post tracking ID<input name="tracking" defaultValue={o.tracking} placeholder="Consignment number" maxLength={30}/></label>}
 {o.status!=='Order placed'&&<label>Checkpoint in India (optional)<input name="place" placeholder="Hub, city and state" maxLength={100}/></label>}
 <button className="primary">{o.status==='Order placed'?'Confirm order':o.status==='Confirmed'?'Mark as packed':'Save update'}</button>
 </form>}
 {!manage&&page!=='My orders'&&page!=='Account'&&<div className="tabs"><Btn to="Returns"/><Btn to="Contact"/></div>}
 {(manage||page.startsWith('Order/'))&&<Journey order={o} origin={o.origin||(manage?dash?.prefs:me?.prefs)?.origin}/>}
 </section>
 }
 const orderView=orders.find(o=>o.id===tab||o.previousIds?.includes(tab))
 const sections=['Overview','Live visitors','Areas','Sessions','Active carts','Abandoned carts','Recovered orders','Orders','Products','Inventory','Coupons','Rewards','Customers','Inbox','Analytics','Profit','Storefront','Staff']
 function dashboard(){
 const bar=<div className="ownerBar">{logo}<a href="/">View store</a><form action="/owner-session" method="post"><button className="under" name="logout">Sign out</button></form></div>
 if(error&&(!me||!dash))return <main className="wrap admin">{bar}<section role="alert" className="box extras"><h2>Store data unavailable</h2><p>{error}</p><button className="primary" onClick={()=>location.reload()}>Retry</button></section></main>
 if(!me)return <main className="wrap admin">{bar}<p>Checking admin access…</p></main>
 if(me.staff&&!me.admin)return <main className="wrap admin"><h1>Inventory</h1>{products.map(p=><form key={p.id+p.stock.join('-')} className="box extras" onSubmit={async e=>{e.preventDefault();const form=new FormData(e.target);try{Products((await api('stock',{id:p.id,previous:p.stock,stock:sizes.map(s=>+form.get(s))})).products);alert('Stock updated')}catch(e){fail(e)}}}><b>{p.name}</b><div className="stocks">{sizes.map((s,i)=><label key={s}>{s}<input type="number" min="0" required name={s} defaultValue={p.stock[i]}/></label>)}</div><button className="primary">Save stock</button></form>)}</main>
 if(!me.admin)return <main className="wrap"><a href="/x-9cb900e4a5">Owner sign in</a></main>
 if(!dash)return <main className="wrap admin">{bar}<p>Loading store data…</p></main>
 let {visits,orders:os,now,messages,people=[],past=[]}=dash
 const history=[...visits,...past].sort((a,b)=>b.ts-a.ts)
 const active=v=>now-v.ts<60000,ab=v=>v.items.length&&now-v.ts>=1800000
 const carts=visits.filter(v=>v.items.length),lost=carts.filter(ab),recovered=os.filter(o=>o.recovered)
 const customers=[...new Set(os.map(o=>o.email))]
 const metrics=[['Active browsers',visits.filter(active).length,'Live visitors'],['Added to bag',visits.filter(v=>v.added).length,'Sessions'],['Active carts',carts.length-lost.length,'Active carts'],['Abandoned carts',lost.length,'Abandoned carts'],['Recovered orders',recovered.length,'Recovered orders'],['Orders',os.length,'Orders'],['Net order value incl. pending',money(amount(os)),'Orders'],['Abandoned value',money(lost.reduce((s,v)=>s+v.total,0)),'Abandoned carts']]
 const rows=tab==='Sessions'?history:tab==='Live visitors'?visits.filter(active):tab==='Abandoned carts'?lost:tab==='Active carts'?carts.filter(v=>!ab(v)):visits
 return <main className="wrap admin">{bar}<div className="deskLayout"><nav className="adminLinks" aria-label="Store management">
 {Object.entries({Store:[0,7,8,9],Activity:[1,2,3,12,13],Carts:[4,5,6],Growth:[10,11,14,15],Settings:[16,17]}).map(([group,ids])=><div key={group}><b>{group}</b>{ids.map(i=><Btn key={i} aria-current={tab===sections[i]?'page':undefined} to={'Admin/'+sections[i]}>{sections[i]}</Btn>)}</div>)}
 </nav><div className="deskContent">{me.preview&&<p role="status">Read-only preview · Database not connected</p>}<div className="adminLabel">Super Admin</div><h1>{tab}</h1><p>Updated {stamp(now)} · Auto-refresh every 8 seconds</p>
 {['Overview','Customers','Live visitors'].includes(tab)&&<Traffic {...{history,visits,now}}/>}
 {tab==='Areas'&&<Areas {...{dash,history,days,period}}/>}
 {tab==='Rewards'&&<RewardsAdmin {...{dash,refresh,fail}}/>}
 {tab==='Staff'&&<section className="box extras"><h3>Inventory staff</h3><p>These signed-in accounts can update stock only. Site access is managed separately.</p><form onSubmit={e=>{e.preventDefault();api('team',{email:e.target.email.value}).then(refresh).catch(fail)}}><input name="email" type="email" placeholder="Staff email" required/><button className="primary">Grant inventory access</button></form>{dash.team.map(email=><p key={email}>{email} <button className="under" onClick={()=>api('team',{email,remove:true}).then(refresh).catch(fail)}>Revoke</button></p>)}</section>}
 {tab==='Storefront'&&<HomeEditor layout={dash.layout} {...{refresh,fail}}/>}
 {['Analytics','Profit','Storefront'].includes(tab)&&<Business key={tab} {...{dash,history,products,refresh,fail,tab}}/>}
 {tab==='Overview'&&<Insights {...{products,os,now,messages}}/>}
 {['Overview','Orders'].includes(tab)&&<SalesPanel key={page} route={page} orders={os} now={now} overview={tab==='Overview'} renderOrder={order}/>}
 {tab==='Overview'&&<><h3>Store activity</h3><div className="metrics">{metrics.map(([k,v,to])=><Btn key={k} to={'Admin/'+to}>{k}<h2>{v}</h2></Btn>)}</div><p>Live visitors are browser sessions seen within 60 seconds. Added to bag counts sessions that have ever added a T-shirt. Nonempty carts become abandoned after 30 minutes away. Recovered orders come from returning carts. Updates every 8 seconds.</p></>}
 {tab==='Sessions'&&<SessionBoard rows={history} now={now}/> }
 {['Live visitors','Active carts','Abandoned carts'].includes(tab)&&<Activity key={tab} rows={rows} now={now} title={tab}/>}
 {tab==='Coupons'&&<Coupons offers={dash.offers||[]} orders={os} refresh={refresh} fail={fail}/>}
 {tab==='Recovered orders'&&((tab==='Orders'?os:recovered).length?(tab==='Orders'?os:recovered).map(o=>order(o,true)):<p>No orders yet.</p>)}
 {tab==='Customers'&&<Customers orders={os} render={order} {...{people,history,now}}/>}
 {tab==='Inbox'&&(messages.length?[...messages].sort((a,b)=>Number(!!a.reply)-Number(!!b.reply)).map(m=><section key={m.key} className="box"><strong>{m.reply?'Answered':'Awaiting reply'}</strong> · <b>{m.email}</b><p>{m.message}</p>{when(m.ts)}{m.reply&&<blockquote>{m.reply}</blockquote>}<form onSubmit={async e=>{e.preventDefault();const f=e.currentTarget;try{await api('reply',{key:m.key,reply:f.reply.value});f.reset();refresh()}catch(e){fail(e)}}}><textarea required name="reply" placeholder="Reply to customer" maxLength={1200}/><button className="primary">Save reply</button></form></section>):<p>No messages yet.</p>)}
 {['Products','Inventory'].includes(tab)&&<Catalog key={tab} inventory={tab==='Inventory'} {...{products,Products,refresh,fail}}/>}</div></div></main>
 }
 return <div onClick={e=>{if(e.target.closest('button')&&e.target.closest('button').classList.contains('logo')){O('');scrollTo(0,0)}}}>
 {!admin&&notice&&(overlay==='Bag'||page==='Checkout')&&<div className="cartFeedback" key={notice.id}><span className="cartMark" aria-hidden="true">{notice.removed||notice.decrease?<Minus size={18}/>:<Check size={19}/>}</span><div role="status"><b>{notice.label}</b><small>{notice.name}</small></div>{notice.removed&&<button className="under" onClick={()=>add(notice.removed,notice.removed.size,notice.removed.qty)}>Undo</button>}<button aria-label="Dismiss" onClick={()=>Notice(null)}><X size={17}/></button></div>}
 {error&&<button className="toast" onClick={()=>E('')}>{error} <X size={17}/></button>}
 {auth&&<div className="authShade"><section role="alertdialog" aria-modal="true" aria-label="Store access"><h2>Store unavailable</h2><p>The private preview could not be reached. Check your site access and try again.</p><button className="primary" onClick={()=>location.reload()}>Retry</button></section></div>}
 {admin?dashboard():<>
 <header className={home?'campaignHeader':''}>
 {home&&<span key={photo} aria-hidden="true" className={'sky sky'+shown}/>}
 <button className="menuToggle"  aria-label="Menu" onClick={()=>O('Menu')}><Menu/></button>{logo}<div className="actions"><Btn aria-label="Search" to="Search"><Search/></Btn><Btn aria-label="Account" to="Account"><UserRound/></Btn><Btn aria-label="Wishlist" to="Wishlist"><Heart/>{!!saved.length&&<i>{saved.length}</i>}</Btn><button aria-label="Shopping bag" onClick={()=>O('Bag')}><ShoppingBag/>{total.qty>0&&<i key={total.qty}>{total.qty}</i>}</button></div></header>
 {home?<><section className={'hero slide'+shown+' sky'+shown+(photo!==original?' customBanner':'')} aria-label="Featured collections" aria-roledescription="carousel">
 <img key={photo} width="1942" height="809" src={photo} fetchPriority="high" alt={['EXCLSV oversized red and white tees','Washed black oversized tee','Sunset graphic tee'][shown]}/>
 <div key={title} className="copy"><h1>{title}<br/><em>{accent}</em></h1><Btn to={target} className="primary">{cta}</Btn></div>
 <div className="dots"><button className="play" aria-label={playing?'Pause slideshow':'Play slideshow'} onClick={()=>PlaySlides(!playing)}>{playing?<Pause size={16}/>:<Play size={16}/>}</button>
 {slides.map((s,i)=><button key={i} aria-label={s[0]+" "+s[1]} aria-pressed={i===shown} onClick={()=>chooseSlide(i)} className={i===shown?'on':''}/>)}</div></section>
 <Offers rates={rates}/><Campaign prefs={me?.prefs}/>
 <HomeFeed {...{me,live,grid,cart,C,O,fail,rates}}/></>:<main key={page} className="wrap pageEnter">
 {product?<><div className="crumb"><Btn to="Shop">All tees</Btn><ChevronRight size={14}/><Btn to={product.cat}>{product.cat}</Btn></div><div className="split productGrid"><Gallery key={product.id} p={product}/><TeePanel key={'details'+product.id} p={product} {...{me,fail,size,Z,qty,N,E,step,heart,saved,add,rates,cart}}/></div><h2>Complete the look</h2>{grid(live.filter(p=>p.id!==product.id).sort((a,b)=>Number(b.cat===product.cat)-Number(a.cat===product.cat)).slice(0,4))}<Feedback key={product.id} p={product} {...{live,grid,fail}}/></>:page==='Checkout'?<><h1>Checkout</h1><div className="split checkoutGrid"><section><h2>Order summary</h2>{bag}</section>{me?.preview&&<section className="box"><h2>Checkout is paused</h2><p>Your bag is saved in this browser. Ordering will open when the store is ready.</p><Btn to="Shop">Continue shopping</Btn></section>}{!!items.length&&me&&!me.preview&&<form key={me?.email} onSubmit={checkout}><DeliveryAddress me={me}/><label>Gift wrap · optional<input name="gift" maxLength={180} placeholder="Add a note to request gift wrapping"/></label><fieldset className="paymentChoices"><legend>Payment method</legend>
<label><input type="radio" name="paymentMethod" value="cash" defaultChecked required/><span><b>Cash on delivery</b><small>Pay in cash when your order arrives.</small></span></label>
<label><input type="radio" name="paymentMethod" value="upi" required/><span><b>UPI on delivery</b><small>Pay with your UPI app at delivery.</small></span></label>
</fieldset><p className="paymentNote">Test checkout only. No payments are collected.</p><button disabled={busy||me?.preview} className="primary full">{busy?'Saving…':'Place order · '+money(total.total)}</button></form>}</div></>:page==='Account'?<><Account {...{me,Me,orders,ordersReady,saved,fail}}/>{me&&<ClubAccount me={me}/>}{live.flatMap(p=>sizes.map((size,i)=>me?.watch?.[p.id+'-'+size]&&p.stock[i]>0?<Btn className="under" key={p.id+size} to={'shirt/'+p.id}>Back in stock · {p.name} · {size}</Btn>:null))}</>:page==='My orders'?<><div className="orderBook"><h1>My orders</h1><div className="orderFilters" role="group" aria-label="Filter orders">{['All','In progress','Delivered','Returns'].map(f=><button key={f} aria-pressed={filter===f} onClick={()=>Filter(f)}>{f}</button>)}</div>
 {!ordersReady?loading:orders.length?(orders.some(o=>matchesOrder(o,filter))?orders.filter(o=>matchesOrder(o,filter)).map(o=>order(o)):<p>No matching orders.</p>):<><p>No orders yet. Your purchases and tracking updates will appear here.</p><Btn to="Shop" className="primary">Shop now</Btn></>}<nav className="orderSupport" aria-label="Order help"><Btn to="Returns"><RotateCcw size={16}/>Returns</Btn><Btn to="Shipping"><Truck size={16}/>Shipping</Btn><Btn to="Contact"><MessageCircle size={16}/>Contact</Btn></nav></div></>:page.startsWith('Order/')?<><h1 className="trackingTitle">Order tracking</h1>{orderView?order(orderView):ordersReady?<p>Order unavailable.</p>:loading}<Btn to="My orders" className="primary"/></>:['Contact','Returns','Shipping'].includes(page)?(page==='Returns'&&!ordersReady?loading:<Support key={page} page={page} orders={orders} me={me} fail={fail}/>):articles[page]?<Reading page={page}/>:<>
 {page==='Search'?<section className="teeSearch" role="search">
 <h1>Search tees</h1>
 <form onSubmit={e=>{e.preventDefault();e.currentTarget.querySelector('input').blur()}}>
 <Search aria-hidden="true"/><input type="search" autoFocus autoComplete="off" enterKeyHint="search" aria-label="Search tees" placeholder="Name, colour or style" value={query} onChange={e=>Q(e.target.value)}/>
 {query&&<button type="button" aria-label="Clear search" onClick={e=>{Q('');e.currentTarget.form.querySelector('input').focus()}}><X size={19}/></button>}
 </form></section>:<><div className="shopArt"><h1>{page==='Shop'?'All tees':page}</h1><span aria-hidden="true"/></div><nav className="collectionTabs" aria-label="T-shirt collections">{links}</nav></>}{page==='Shop'&&<Combo {...{live,cart,C,O,fail,rates}}/>}<div className="row tools"><span role="status">{list.length} {list.length===1?"tee":"tees"}</span><div className="desktop"><button onClick={()=>G(4)}>4 columns</button> / <button onClick={()=>G(6)}>6 columns</button></div><button className="filterOpen" onClick={()=>O('Filter & Sort')}><SlidersHorizontal size={18}/> Filter & Sort {!!chips.length&&<b>{chips.length}</b>}</button></div>
 {!!chips.length&&<div className="applied">{chips.map(([text,remove])=><button key={text} onClick={remove}>{text}<X size={14}/></button>)}<button className="under" onClick={clearFilters}>Clear all</button></div>}
 {page==='Wishlist'&&!me&&!list.length?loading:page==='Search'&&!list.length?<div className="empty"><h3>No matching tees</h3><p>Try another colour, name or style.</p><button className="primary" onClick={()=>{clearFilters();Q('')}}>Show all tees</button></div>:!list.length&&chips.length?<div className="empty"><h3>No tees match these filters</h3><button className="primary" onClick={clearFilters}>Reset filters</button></div>:grid(list)}</>}
 </main>}
 <footer className="edition"><div>{logo}<p>EXCLSV Clothing · Calicut (Kozhikode), Kerala</p><p>© 2026 EXCLSV</p></div><div><b>Shop</b><Btn to="Shop">All tees</Btn>{cats.map(c=><Btn key={c} to={c}/>)}</div><div><b>Help</b>{['Contact','Shipping','Returns','My orders'].map(x=><Btn key={x} to={x}/>)}</div><div><b>EXCLSV</b>{['Our story','Privacy','Terms','Account'].map(x=><Btn key={x} to={x}/>)}</div></footer>
 {overlay&&<div className="shade" onClick={()=>O('')}><aside className={overlay==='Filter & Sort'?'filters':''} onClick={e=>{e.stopPropagation();if(e.target.closest('button')&&['Menu','Shop'].includes(overlay))O('')}}><div className="row"><h2>{overlay}</h2><button aria-label="Close" onClick={()=>O('')}><X/></button></div>{overlay==='Bag'?<>{bag}{!!items.length&&<Btn className="primary full" to="Checkout" onClick={()=>{O('');go('Checkout')}}/>}</>:overlay==='Filter & Sort'?<>
 <fieldset><legend>Sort by</legend>{['Featured','Newest','Most popular','Price low to high','Price high to low'].map(x=><button className="sortChoice" aria-pressed={sort===x} key={x} onClick={()=>T(x)}>{x}{sort===x?<Check size={18}/>:<i/>}</button>)}</fieldset>
 <fieldset><legend>Size</legend><div className="filterOptions">{sizes.map((x,i)=><button key={x} aria-pressed={selected.includes(i)} onClick={()=>toggleSize(i)}>{x}</button>)}</div><small>Choose one or more sizes. Only available sizes match.</small></fieldset>
 <fieldset><legend>Price per tee</legend><div className="filterOptions prices">{budgets.map((x,i)=><button key={x} aria-pressed={price===i} onClick={()=>Price(price===i?-1:i)}>{x}</button>)}</div></fieldset>
 <button className="stockSwitch" role="switch" disabled={!!selected.length} aria-checked={stock||!!selected.length} onClick={()=>{F(!stock)}}>In stock only<i/></button>
 <div className="filterFoot"><button disabled={!chips.length} onClick={clearFilters}>Clear all</button><button className="primary" onClick={()=>O('')}>Show {list.length} {list.length===1?'tee':'tees'}</button></div></>:<div className="drawerMenu"><Btn to="Account"><UserRound/>My account<ChevronRight/></Btn><div className="quickLinks"><Btn to="My orders"><ShoppingBag/>My orders</Btn><Btn to="Wishlist"><Heart/>Wishlist</Btn></div><h3>Shop</h3><div className="shopLinks">{links}</div><h3>Customer care</h3><div className="shopLinks">{['Shipping','Returns','Contact','Our story','Privacy','Terms'].map(x=><Btn key={x} to={x}/>)}</div></div>}</aside></div>}
 </>}</div>
}
