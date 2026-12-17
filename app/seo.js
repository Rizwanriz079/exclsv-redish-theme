const url=process.env.SITE_URL
export const site=url&&url.startsWith('https://')?new URL(url).origin:null
export function metadataFor(path,title,description,image){
 return {title,description,robots:{index:!!site,follow:!!site},...(site?{
 alternates:{canonical:site+path},
 openGraph:{title,description,url:site+path,siteName:'EXCLSV Clothing',images:[site+image]}
 }:{})}
}
