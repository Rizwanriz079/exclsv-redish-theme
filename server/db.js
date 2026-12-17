import supabaseRoots from './supabase-roots.js'
import {rootCertificates} from 'node:tls'
import {Pool} from 'pg'
let pool
export function connection(){
 if(!pool){
  const raw=process.env.DATABASE_URL.trim().replace(/^(['"])(.*)\1$/, '$2')
  const url=new URL(raw)
  if(!['postgresql:','postgres:'].includes(url.protocol)||!url.username||!url.password||/\[YOUR-DATABASE-PASSWORD\]/i.test(decodeURIComponent(url.password)))throw Object.assign(new Error('Invalid database configuration'),{code:'ERR_INVALID_URL'})
  const customCa=process.env.DATABASE_CA_CERT?.trim().replaceAll('\\n','\n')
  const hosted=url.hostname.endsWith(".pooler.supabase.com") || /^db[.][a-z0-9-]+[.]supabase[.]co$/.test(url.hostname)
  const ca=customCa || (hosted ? [...rootCertificates,...supabaseRoots] : undefined)
  for(const key of ['ssl','sslmode','sslrootcert','sslcert','sslkey'])url.searchParams.delete(key)
  pool=new Pool({connectionString:url.href,max:3,connectionTimeoutMillis:8000,idleTimeoutMillis:10000,ssl:{rejectUnauthorized:true,...(ca?{ca}:{})}})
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

export function storeFailure(err){
 const code=String(err?.code||'')
 const message=String(err?.message||'')
 if(code==='ERR_INVALID_URL'||err instanceof URIError)return ['DB_URL','Check the full DATABASE_URL and URL-encode the password.']
 if(/tenant or user not found/i.test(message)||code==='3D000')return ['DB_PROJECT','Copy the shared transaction pooler host, username and database from Supabase Connect.']
 if(['28P01','28000'].includes(code)||/password authentication failed|SASL/i.test(message))return ['DB_LOGIN','Check the database password in DATABASE_URL and encode special characters.']
 if(/CERT|SELF_SIGNED|UNABLE_TO_VERIFY|UNABLE_TO_GET_ISSUER/.test(code))return ['DB_TLS','Verify the database host and its certificate chain. Use DATABASE_CA_CERT only for a trusted provider CA.']
 if(['42P01','3F000','42703'].includes(code))return ['DB_SCHEMA','Check that the connected project has the exclsv tables and columns from supabase.sql.']
 if(code==='42501')return ['DB_ACCESS','Check schema and table access for the database role.']
 if(['ENOTFOUND','EAI_AGAIN','ECONNREFUSED','ENETUNREACH','ETIMEDOUT','ECONNRESET','53300'].includes(code)||/timeout|too many clients/i.test(message))return ['DB_NETWORK','Check project health, pool capacity and the transaction pooler host and port.']
 return [/^[0-9A-Z]{5}$/.test(code)?'DB_'+code:'STORE_REQUEST','Check the store request in Vercel runtime logs.']
}
