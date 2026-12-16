// Browser font shaping keeps local-script names and landmarks readable.
export function orderPDF(o,confirmed,date){
 const canvas=document.createElement('canvas')
 canvas.width=1240;canvas.height=1754
 const ctx=canvas.getContext('2d'),pages=[],images=[]
 const red='#be122b',ink='#2e2025',grey='#695d61',blush='#fff2f2'
 let y
 function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 function text(t,x,y,size=32,bold=false,color=ink,align='left',width=1080){
  ctx.fillStyle=color;ctx.font=(bold?'bold ':'')+size+'px sans-serif';ctx.textAlign=align
  ctx.fillText(String(t),x,y,width)
 }
 const price=n=>'₹'+Number(n||0).toLocaleString('en-IN')
 function begin(){
  rect(0,0,1240,1754,'#ffffff');rect(0,0,1240,15,red)
  ctx.save();ctx.transform(1,0,-.16,1,0,0);text('EXCLSV',98,126,69,true,red);ctx.restore()
  text('#'+o.id,1160,91,31,true,ink,'right',670)
  text(date,1160,135,26,false,grey,'right')
  rect(80,174,1080,2,'#ebdfe2')
  text(confirmed?'Invoice':'Order acknowledgement',80,263,55,true,ink,'left',710)
  rect(810,207,350,72,blush)
  text(confirmed?'CONFIRMED':'AWAITING CONFIRMATION',985,252,23,true,red,'center',318)
  y=330
 }
 function finish(){
  rect(80,1620,1080,2,'#ebdfe2')
  text('Test order · No payment collected',80,1685,26,false,grey)
  text('EXCLSV   /   '+(pages.length+1),1160,1685,25,true,red,'right')
  const url=canvas.toDataURL('image/jpeg',.94)
  images.push(url);pages.push(atob(url.split(',')[1]))
 }
 function room(height){
  if(y+height>1584){finish();begin();return true}
  return false
 }
 function heading(){
  rect(80,y,1080,72,red)
  for(const [name,x] of [['Item',106],['Size',698],['Qty',835],['Amount',1134]])text(name,x,y+47,28,true,'white',x===1134?'right':'left')
  y+=72
 }
 begin()
 const a=o.address
 text('DELIVER TO',80,y+24,24,true,red)
 text('PAYMENT',1160,y+24,24,true,red,'right')
 text(a.name,80,y+80,36,true,ink,'left',635)
 text(o.paymentMethod==='upi'?'UPI on delivery':'Cash on delivery',1160,y+80,30,true,ink,'right')
 text(a.phone,80,y+126,29,false,grey)
 text(o.status,1160,y+126,29,false,grey,'right')
 y+=180
 for(const t of [a.street,a.landmark,a.city,a.state,a.pin,a.country].filter(Boolean).join(', ').match(/.{1,58}(?:\s|$)|.{1,58}/gu)||[]){
  room(45);text(t,80,y,29,false,grey);y+=41
 }
 y+=24;room(170);heading()
 for(const i of o.items){
  if(room(92))heading()
  text(i.name,106,y+55,32,true,ink,'left',550)
  text(i.size,698,y+55,30);text(i.qty,835,y+55,30)
  text(price(i.qty*i.price),1134,y+55,32,true,ink,'right',205)
  y+=92;rect(80,y,1080,2,'#eee5e6')
 }
 const costs=Object.entries({Subtotal:o.subtotal,'Bundle savings':-o.discount,'Coupon savings':-o.saving,'Club credit':-o.points,Shipping:o.shipping}).filter(([k,v])=>v||k==='Shipping')
 room(costs.length*57+180);y+=66
 for(const [label,value] of costs){
  text(label,555,y,30,false,grey)
  text(value===0?'Free':price(value),1134,y,31,true,value<0?red:ink,'right');y+=57
 }
 rect(80,y,1080,105,blush)
 text('Order total',106,y+67,36,true);text(price(o.total),1134,y+69,45,true,red,'right')
 finish()
 return {images,blob:pdfPages(pages)}
}
export function pdfPages(pages){
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(i*3+3)+' 0 R').join(' ')+'] >>']
 pages.forEach((image,i)=>{
  const n=3+i*3,draw='q 595 0 0 842 0 0 cm /I Do Q'
  objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /I '+(n+1)+' 0 R >> >> /Contents '+(n+2)+' 0 R >>','<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+image.length+' >>\nstream\n'+image+'\nendstream','<< /Length '+draw.length+' >>\nstream\n'+draw+'\nendstream')
 })
 let pdf='%PDF-1.4\n',xref='0000000000 65535 f \n'
 objects.forEach((obj,i)=>{xref+=String(pdf.length).padStart(10,'0')+' 00000 n \n';pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n'})
 const count=objects.length+1
 pdf+='xref\n0 '+count+'\n'+xref+'trailer\n<< /Size '+count+' /Root 1 0 R >>\nstartxref\n'+pdf.length+'\n%%EOF'
 const bytes=new Uint8Array(pdf.length)
 for(let i=0;i<pdf.length;i++)bytes[i]=pdf.charCodeAt(i)
 return new Blob([bytes],{type:'application/pdf'})
}
