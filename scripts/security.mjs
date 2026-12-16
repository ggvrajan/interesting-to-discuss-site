/* Defense in depth for generated static HTML, not a general-purpose sanitizer. */
export const CSP="default-src 'none'; img-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; script-src 'none'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; media-src 'none'; worker-src 'none'";
const fail=(ok,msg)=>{if(!ok)throw Error("Static security policy: "+msg)};
const active=/<(?:script|iframe|frame|frameset|object|embed|applet|form|input|button|textarea|select|base|portal|audio|video|source|track|canvas|svg|foreignobject|template|noscript|style)\b/i;
export function validatePageSource(html,file){
 const metas=[...html.matchAll(/<meta\b[^>]*>/gi)].map(m=>m[0]);
 const policies=metas.filter(m=>/http-equiv\s*=\s*["']content-security-policy["']/i.test(m));
 fail(policies.length===1&&policies[0]==='<meta http-equiv="Content-Security-Policy" content="'+CSP+'">',file+": missing or changed CSP");
 fail(html.indexOf(policies[0])<html.search(/<\/head>/i),file+": CSP must be in head");
 fail(!active.test(html),file+": forbidden active element");
 for(const m of html.matchAll(/<[a-z][a-z0-9:-]*(?:\s[^<>]*?)?\/?>/gi)){
  const tag=m[0];
  fail(!/\s(?:on[a-z0-9_-]+|srcdoc|srcset|ping|formaction|action|background|xlink:href)\s*=/i.test(tag),file+": forbidden attribute");
  fail(!/\s(?:href|src)\s*=\s*["']\s*(?:javascript|data|vbscript|file|blob):/i.test(tag),file+": forbidden URL scheme");
  fail(!/\sstyle\s*=\s*["'][^"']*(?:url\s*\(|@import|expression\s*\()/i.test(tag),file+": unsafe inline CSS");
 }
 fail(!metas.some(m=>/http-equiv\s*=\s*["']refresh["']/i.test(m)),file+": meta refresh");
 return true;
}
// This function is serialized by Playwright, inspecting the parsed DOM before axe is injected.
export function inspectSecurity({origin,policy}){
 const errors=[],check=(ok,msg)=>{if(!ok)errors.push(msg)};
 const metas=[...document.querySelectorAll("meta[http-equiv]")],csp=metas.filter(m=>m.httpEquiv.toLowerCase()==="content-security-policy");
 check(csp.length===1&&csp[0].content===policy&&csp[0].parentElement===document.head,"CSP missing/changed");
 check(!metas.some(m=>m.httpEquiv.toLowerCase()==="refresh"),"Meta refresh");
 check(document.querySelector('meta[name="referrer"]')?.content==="strict-origin-when-cross-origin","Referrer policy missing/changed");
 const blocked=new Set(["script","iframe","frame","frameset","object","embed","applet","form","input","button","textarea","select","base","portal","audio","video","source","track","canvas","svg","foreignobject","template","noscript","style"]);
 const attrs=new Set(["srcdoc","srcset","ping","formaction","action","background","xlink:href"]);
 for(const el of document.querySelectorAll("*")){
  const tag=el.localName.toLowerCase();
  check(!blocked.has(tag),"Forbidden element "+tag);
  for(const a of el.attributes){
   const n=a.name.toLowerCase();
   check(!n.startsWith("on")&&!attrs.has(n),"Forbidden attribute "+tag+"."+n);
   if(n==="style")check(!/(?:url\s*\(|@import|expression\s*\()/i.test(a.value),"Unsafe inline CSS");
   if(n==="href"||n==="src"){
    let u;try{u=new URL(a.value,document.URL)}catch{errors.push("Malformed URL "+tag);continue}
    check(u.protocol==="https:"&&!u.username&&!u.password,"Unsafe URL "+tag);
    if(tag==="a"&&n==="href")continue;
    if(tag==="link"&&n==="href"&&el.rel==="canonical"){check(u.origin===origin,"Wrong canonical origin");continue}
    if(tag==="link"&&n==="href"&&el.rel==="alternate"){check(el.type==="application/rss+xml"&&u.origin===origin&&u.pathname==="/rss.xml"&&!u.search&&!u.hash,"Unexpected alternate feed");continue}
    check(u.origin===origin&&u.pathname.startsWith("/assets/"),"Unexpected resource URL "+tag+" "+u.pathname);
    check((tag==="link"&&n==="href"&&["stylesheet","icon"].includes(el.rel))||(tag==="img"&&n==="src"),"Unexpected resource element "+tag);
   }
  }
  if(tag==="a"&&el.target==="_blank")check(el.relList.contains("noopener"),"External tab without noopener");
 }
 return errors;
}
