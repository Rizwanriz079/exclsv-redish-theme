import Store from './Storefront'
import {metadataFor,site} from './seo'
export const metadata=metadataFor('/','EXCLSV Clothing | Graphic & Oversized T-Shirts in Calicut','Explore EXCLSV Clothing from Calicut (Kozhikode), Kerala. Browse graphic tees, oversized fits and everyday T-shirts.','/exclsv.webp')
export default function Home(){
 const brand={'@context':'https://schema.org','@type':'OnlineStore',name:'EXCLSV Clothing',alternateName:'EXCLSV',url:site,address:{'@type':'PostalAddress',addressLocality:'Kozhikode',addressRegion:'Kerala',addressCountry:'IN'}}
 return <>{site&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(brand)}}/>}<Store/></>
}
