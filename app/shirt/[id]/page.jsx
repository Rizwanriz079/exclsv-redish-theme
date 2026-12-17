import Store from '../../Storefront'
import {initial} from '../../store'
import {metadataFor,site} from '../../seo'
import {notFound} from 'next/navigation'
export function generateStaticParams(){return initial.map(p=>({id:String(p.id)}))}
export const dynamicParams=false
async function getTee(params){
 const {id}=await params
 return initial.find(p=>String(p.id)===id)||notFound()
}
export async function generateMetadata({params}){
 const p=await getTee(params)
 return metadataFor('/shirt/'+p.id,p.name+' | EXCLSV Clothing, Calicut','Explore the '+p.name+' from EXCLSV Clothing in Calicut, Kerala. See photos, size measurements and delivery coverage.',p.img)
}
export default async function Tee({params}){
 const p=await getTee(params)
 const product={'@context':'https://schema.org','@type':'Product',name:p.name,brand:{'@type':'Brand',name:'EXCLSV'},image:site+p.img,url:site+'/shirt/'+p.id}
 return <>{site&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(product).replace(/</g,'\\u003c')}}/>}<Store startPage={'shirt/'+p.id}/></>
}
