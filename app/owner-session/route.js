import {auth,owner,cookie,ready} from '../../server/auth'
import {cookies} from 'next/headers'
export async function POST(req){
 const url=new URL(req.url)
 if(req.headers.get('origin')!==url.origin||!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded'))return new Response(null,{status:403})
 const form=await req.formData(),jar=await cookies()
 const back=error=>new Response(null,{status:303,headers:{Location:'/x-9cb900e4a5'+(error?'?failed=1':''),'Cache-Control':'no-store'}})
 if(form.has('logout')){jar.delete(cookie);return back(false)}
 if(!ready)return back(true)
 const login=await auth('token?grant_type=password',{method:'POST',body:JSON.stringify({email:form.get('email'),password:form.get('password')})})
 if(!login?.access_token||!await owner(login.access_token))return back(true)
 jar.set(cookie,login.access_token,{secure:true,httpOnly:true,sameSite:'strict',path:'/',maxAge:Math.min(login.expires_in||3600,3600)})
 return back(false)
}
