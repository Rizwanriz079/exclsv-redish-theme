import {cookies} from 'next/headers'
const {SUPABASE_URL:url,SUPABASE_PUBLISHABLE_KEY:key,STORE_OWNER_ID:id}=process.env
export const ready=!!(url?.startsWith('https://')&&key&&id)
export const cookie='__Host-exclsv'
export async function auth(path,options={}){
 if(!ready)return null
 try{
  const r=await fetch(new URL('/auth/v1/'+path,url),{...options,headers:{apikey:key,'Content-Type':'application/json',...options.headers},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)})
  return r.ok?await r.json():null
 }catch{return null}
}
export async function owner(token){
 if(!ready)return null
 token=token||(await cookies()).get(cookie)?.value
 if(!token)return null
 const u=await auth('user',{headers:{Authorization:'Bearer '+token}})
 return u?.id===id&&u.email_confirmed_at?{isOwner:true,userId:u.id,email:u.email,displayName:'Owner'}:null
}
