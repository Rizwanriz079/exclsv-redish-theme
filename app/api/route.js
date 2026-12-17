import {transaction,storeFailure} from '../../server/db'
import {handleOrders} from '../../server/orders'
import {owner} from '../../server/auth'
import {initial,homeRows,defaultRates} from '../store'
const layout={rows:homeRows,rates:defaultRates},prefs={},club={earn:1,spend:100,bonus:100,discount:100,minimum:500}
export async function POST(req){
 const send=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
 if(req.headers.get('sec-fetch-site')==='cross-site'||req.headers.get('content-type')!=='application/json')return send({error:'Access denied'},403)
 if(process.env.DATABASE_URL){
  let user
  try{
   user=await owner()
   const body=await req.text()
   for(let i=0;i<3;i++){
    try{
     const copy=new Request(req.url,{method:'POST',headers:req.headers,body})
     return await transaction(db=>handleOrders(copy,db,user))
    }catch(e){
     if(i===2||!['40001','40P01'].includes(e.code))throw e
    }
   }
  }catch(err){
   if(['40001','40P01','23505'].includes(err.code))return send({error:'Store data changed. Please refresh and retry.'},503)
   const [code,hint]=storeFailure(err)
   console.error('EXCLSV store request failed',code)
   return send({error:user?.isOwner?code+' · '+hint:'Store connection unavailable.'},503)
  }
 }
 const data=await req.json().catch(()=>null)
 switch(data?.action){
 case 'load':{
  const user=await owner()
  return send({preview:true,guest:!user,admin:!!user,email:user?.email||'',name:user?.displayName||'Guest',products:initial,layout,prefs,club,points:0,profile:{},watch:{},saved:[],cart:[]})
 }
 case 'visit':case 'pinCheck':return send({})
 case 'detail':return send({reviews:[],recent:[],eligible:false})
 case 'discover':return send({ratings:[],recent:[],counts:{},layout,prefs})
 case 'orders':return send({orders:[],points:0,club})
 case 'tickets':return send({tickets:[]})
 case 'dashboard':
  if(!await owner())return send({error:'Access denied'},403)
  return send({now:Date.now(),products:initial,orders:[],visits:[],past:[],people:[],expenses:[],offers:[],messages:[],pendingRefs:[],inviters:[],team:[],viewCounts:{},layout,prefs,club,demand:{days:data.days,checks:[],recent:[],unique:0}})
 default:return send({error:'Store preview. Changes are paused until the database is connected.'},503)
 }
}
