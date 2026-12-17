import {site} from './seo'
export default function robots(){
 return {rules:[{userAgent:['GPTBot','Google-Extended','ClaudeBot','CCBot','OAI-SearchBot','Claude-SearchBot'],disallow:'/'},{userAgent:'*',disallow:['/api','/owner-session']}],...(site?{sitemap:site+'/sitemap.xml'}:{})}
}
