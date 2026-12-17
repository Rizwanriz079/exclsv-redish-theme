import {initial} from './store'
import {site} from './seo'
export default function sitemap(){return site?[{url:site+'/'},...initial.map(p=>({url:site+'/shirt/'+p.id}))]:[]}
