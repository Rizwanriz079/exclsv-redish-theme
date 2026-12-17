export const metadata={robots:{index:false,follow:false}}
import {ready,owner} from '../../server/auth'
import Store from '../Storefront'
export const dynamic='force-dynamic'
export default async function Admin({searchParams}){
 const user=await owner()
 if(user)return <><form action="/owner-session" method="post" className="wrap"><button className="under" name="logout">Sign out</button></form><Store startAdmin/></>
 return <main className="wrap admin"><section className="box extras" style={{maxWidth:'26rem',margin:'10vh auto'}}>
 <strong>EXCLSV</strong><h1>Store owner</h1>
 {ready?<form method="post" action="/owner-session">
 <label>Email<input name="email" type="email" autoComplete="username" required/></label>
 <label>Password<input name="password" type="password" autoComplete="current-password" required/></label>
 {(await searchParams).failed&&<p role="alert">Unable to verify store owner.</p>}
 <button className="primary">Sign in</button></form>:<p>Admin access is locked until account setup is complete.</p>}
 <a href="/">Return to store</a></section></main>
}
