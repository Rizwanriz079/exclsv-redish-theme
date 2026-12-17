const policy="default-src 'self'; base-uri 'none'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data: https://tile.openstreetmap.org; frame-src https://maps.google.com https://www.google.com; connect-src 'self' https://pincodez.info https://router.project-osrm.org"
export default {
 poweredByHeader:false,productionBrowserSourceMaps:false,
 async rewrites(){return ["/app/:path*","/src/:path*","/server/:path*","/package.json"].map(source=>({source,destination:"/source"}))},
 async headers(){
  const headers={'Content-Security-Policy':policy,'X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Permissions-Policy':'camera=(), microphone=(), payment=()'}
  return [{source:'/:path*',headers:Object.entries(headers).map(([key,value])=>({key,value}))}]
 }
}
