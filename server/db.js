import {Pool} from 'pg'
let pool
export function connection(){
 if(!pool){
  const url=new URL(process.env.DATABASE_URL)
  for(const key of ['ssl','sslmode','sslrootcert','sslcert','sslkey'])url.searchParams.delete(key)
  pool=new Pool({connectionString:url.href,max:3,connectionTimeoutMillis:8000,idleTimeoutMillis:10000,ssl:{rejectUnauthorized:true}})
 }
 return pool
}
export function adapter(client){
 function prepare(text){
  let pos=0
  const query=text.replaceAll('?',()=>'$'+(++pos))
  return {bind(...args){
   async function read(){
    const {rows}=await client.query(query,args)
    for(const row of rows)for(const k of ['ts','latest','checks','browsers','outside','checkout','n'])if(row[k]!=null)row[k]=Number(row[k])
    return rows
   }
   return {first:async()=> (await read())[0],all:async()=>({results:await read()}),run:async()=>({meta:{changes:(await client.query(query,args)).rowCount}})}
  }}
 }
 return {prepare,async batch(steps){
  const results=[]
  for(const step of steps){
   const result=await step.run()
   results.push(result)
   if(!result.meta.changes)break
  }
  return results
 }}
}
export async function transaction(fn){
 const client=await connection().connect()
 try{
  await client.query('BEGIN ISOLATION LEVEL SERIALIZABLE')
  await client.query('SET LOCAL search_path = pg_catalog, exclsv')
  const response=await fn(adapter(client))
  await client.query(response.ok?'COMMIT':'ROLLBACK')
  return response
 }catch(error){
  await client.query('ROLLBACK')
  throw error
 }finally{client.release()}
}
