export const dynamic='force-dynamic'
export async function upload(req,bucket,verifiedOwner){

 if(!verifiedOwner||req.headers.get('sec-fetch-site')==='cross-site')return new Response('Owner access required',{status:403})
 const max=5*1024*1024
 if(+req.headers.get('content-length')>max)return new Response('Choose an image under 5 MB',{status:413})
 const bytes=new Uint8Array(await req.arrayBuffer())
 const starts=(...ns)=>ns.every((v,i)=>bytes[i]===v)
 const type=starts(255,216,255)?'image/jpeg':starts(137,80,78,71,13,10,26,10)?'image/png':starts(82,73,70,70)&&String.fromCharCode(...bytes.slice(8,12))==='WEBP'?'image/webp':''
 if(!type||bytes.length>max||bytes.length<32)return new Response('Use a JPG, PNG or WebP up to 5 MB',{status:400})
 const key=crypto.randomUUID()
 await bucket.put(key,bytes,{httpMetadata:{contentType:type}})
 return Response.json({url:'/photos?id='+key})
}
export async function download(req,bucket){
 const id=new URL(req.url).searchParams.get('id')
 if(!/^[a-f0-9-]{36}$/.test(id))return new Response(null,{status:404})
 const file=await bucket.get(id)
 if(!file)return new Response(null,{status:404})
 return new Response(file.body,{headers:{'Content-Type':file.httpMetadata.contentType,'X-Content-Type-Options':'nosniff','Cache-Control':'private,max-age=86400'}})
}
