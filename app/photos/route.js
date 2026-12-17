import {connection} from '../../server/db'
import {owner} from '../../server/auth'
import {upload,download} from '../../server/photos'
const bucket={
 async put(id,bytes,{httpMetadata}){
  await connection().query('INSERT INTO exclsv.photos VALUES ($1,$2,$3)',[id,httpMetadata.contentType,Buffer.from(bytes)])
 },
 async get(id){
  const {rows}=await connection().query('SELECT mime,bytes FROM exclsv.photos WHERE id=$1',[id])
  if(rows[0])return {body:rows[0].bytes,httpMetadata:{contentType:rows[0].mime}}
 }
}
export async function POST(req){
 if(!process.env.DATABASE_URL)return new Response(null,{status:503})
 return upload(req,bucket,await owner())
}
export async function GET(req){
 if(!process.env.DATABASE_URL)return new Response(null,{status:404})
 return download(req,bucket)
}
