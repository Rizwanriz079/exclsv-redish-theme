import {pdfPages} from '../document'
// One request, no stored files or public document URLs.
export async function POST(req){
 const reject=()=>new Response('Unable to download. Use the invoice preview.',{status:400})
 if(req.headers.get('origin')!==new URL(req.url).origin||!req.headers.get('content-type')?.startsWith('multipart/form-data')||Number(req.headers.get('content-length'))>12000000)return reject()
 try{
 const data=await req.formData(),name=data.get('filename'),pages=data.getAll('page')
 if(!/^EXCLSV-[A-Za-z0-9_-]{1,32}-(invoice|acknowledgement)\.pdf$/.test(name)||!pages.length||pages.length>40)return reject()
 const decoded=pages.map(p=>atob(p))
 if(decoded.some(p=>!p.startsWith('\xff\xd8\xff')||!p.endsWith('\xff\xd9')||p.includes('endstream')))return reject()
 return new Response(pdfPages(decoded),{headers:{'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="'+name+'"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
 }catch{return reject()}
}
