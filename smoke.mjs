import assert from 'node:assert/strict'
const host='http://127.0.0.1:3792'
for(const [path,status,phrase] of [['/',200,'EXCLSV'],['/source',404,'No available code'],['/robots.txt',200,'GPTBot'],['/x-9cb900e4a5',200,'Admin access is locked'],['/app/page.jsx',404,'No available code'],['/exclsv.webp',200,'']]){
 const r=await fetch(host+path)
 assert.equal(r.status,status,path)
 if(phrase)assert.ok((await r.text()).includes(phrase),path)
 if(path==='/')assert.match(r.headers.get('content-security-policy'),/frame-ancestors 'none'/)
 console.log(path,status)
}
for(const [action,status] of [['load',200],['dashboard',403],['buy',503],['stock',503]]){
 const r=await fetch(host+'/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action})})
 assert.equal(r.status,status,action)
 if(action==='load'){const data=await r.json();assert.ok(data.products.length&&!data.admin&&data.preview)}
 console.log(action,status)
}
