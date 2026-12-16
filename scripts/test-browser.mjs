import {CSP,inspectSecurity} from "./security.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import {fileURLToPath} from "node:url";
import {chromium,firefox,webkit} from "playwright";
import axe from "axe-core";
import {generate} from "./generator.mjs";
import {createArticleValidator} from "./schema.mjs";

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const preview=path.join(root,"build-preview");
const reportDir=path.join(root,"browser-report");
assert.ok(fs.existsSync(path.join(preview,"index.html")),"Run npm run build first");
fs.mkdirSync(reportDir,{recursive:true});
const read=p=>fs.readFileSync(path.join(root,p),"utf8"),json=p=>JSON.parse(read(p));
const site=json("content/site.json"),tax=json("content/topics.json").topics;
const records=fs.readdirSync(path.join(root,"content/articles"),{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>json("content/articles/"+d.name+"/metadata.json"));
const templates={home:read("templates/home.html"),topics:read("templates/topics.html"),article:read("templates/article.html")};
const id="browser-test-only",fixturePath="content/articles/"+id+"/article.md";
assert.ok(!records.some(r=>r.id===id),"Reserved browser test fixture ID");
const sample={schema_version:1,id,slug:id,title:"Mathematics and analytical visuals — test fixture",summary:"Synthetic browser test only, not a real publication.",format:"solved-problem",language:"en",status:"published",published_on:"2026-12-16",updated_on:null,primary_topic:"science-mathematics",topics:["science-mathematics"],tags:[],url_path:"/"+id+".html",source:{format:"markdown",path:fixturePath},sections:[{id:"example",title:"Example",topics:["science-mathematics"]}],media:{channel_url:site.channel_url,video_url:null},editorial:{review_status:"approved",source_note:"Synthetic browser test only",source_review:"not-required",approval_date:"2026-12-16",verification_method:"calculation",calculation_checked:true},migration:null};
createArticleValidator(json("schemas/article-v1.json"))(sample);
const mathText=String.raw`## Example

For a uniform solid cylinder, \(I=\frac{1}{2}MR^2\).

\[
\begin{aligned}
dU&=T\,dS-P\,dV\\
dH&=T\,dS+V\,dP
\end{aligned}
\]

\[\begin{pmatrix}1&0\\0&1\end{pmatrix}\]

\[\oint_{\partial\Omega}\mathbf F\cdot d\mathbf S=\iiint_\Omega\nabla\cdot\mathbf F\,dV\]
`;
const figs=[
 {type:"bar",title:"Example measurements",unit:"Units",caption:"Synthetic values only.",rows:[{label:"A",value:"2",width_percent:50},{label:"B",value:"4",width_percent:100}]},
 {type:"table",caption:"Synthetic wide table.",columns:["Scenario","Measured quantity","Assumptions","Illustrative result"],rows:[["Example","Two hundred units","Constant conditions","Approximately 100 units"]]},
 {type:"flow",title:"Example process",caption:"Conceptual illustration.",steps:[{label:"Input",detail:"Data"},{label:"Output",detail:"Result"}]}
];
const fixtureBody=mathText+"\n\n"+figs.map(f=>":::figure\n"+JSON.stringify(f)+"\n:::").join("\n\n");
const fixture=generate(site,tax,[...records,sample],templates,p=>p===fixturePath?fixtureBody:read(p),p=>fs.existsSync(path.join(root,"docs",p))).files[id+".html"];
assert.ok(!fs.existsSync(path.join(preview,id+".html")),"Synthetic fixture must never enter build output");
const mime={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".webp":"image/webp",".svg":"image/svg+xml",".xml":"application/xml; charset=utf-8",".txt":"text/plain; charset=utf-8",".png":"image/png",".jpg":"image/jpeg",".woff2":"font/woff2"};
const server=http.createServer((req,res)=>{
 try{
  const u=new URL(req.url,"http://127.0.0.1"),rel=decodeURIComponent(u.pathname).replace(/^\/+/,"")||"index.html";
  if(rel===id+".html"){res.writeHead(200,{"Content-Type":mime[".html"]});return res.end(fixture);}
  const p=path.resolve(preview,rel);
  if(!p.startsWith(preview+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);return res.end("Not found");}
  res.writeHead(200,{"Content-Type":mime[path.extname(p)]||"application/octet-stream"});res.end(fs.readFileSync(p));
 }catch{res.writeHead(400);res.end("Invalid request");}
});
await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,"127.0.0.1",resolve)});
const base="http://127.0.0.1:"+server.address().port;
const origin=new URL(site.base_url).origin;
const files=fs.readdirSync(preview).filter(p=>p.endsWith(".html")).sort().concat(id+".html");
const sizes=[{name:"desktop",width:1440,height:900},{name:"tablet",width:768,height:1024},{name:"mobile",width:390,height:844}];
const engines={chromium,firefox,webkit};
const report={cases:[],failures:[],accessibilityFindings:[]};
// All violations detected by the configured axe tags now fail the build.
const check=(ok,m)=>{if(!ok)throw Error(m)};
try{
 for(const [engine,browserType] of Object.entries(engines)){
  const browser=await browserType.launch({headless:true});
  try{
   for(const size of sizes){
    const context=await browser.newContext({viewport:{width:size.width,height:size.height},reducedMotion:"reduce",serviceWorkers:"block"});
    // Emulate the real HTTPS origin; fulfill every same-origin request from the local preview.
    // No request is sent to production. CSP remains enabled.
    await context.route("**/*",async route=>{
     const url=new URL(route.request().url());
     if(url.origin===origin){try{const response=await route.fetch({url:base+url.pathname+url.search,maxRedirects:0});return route.fulfill({response});}catch{return route.abort();}}
     return route.abort();
    });
    try{
     for(const file of files){
      const page=await context.newPage();
      const key=engine+"-"+size.name+"-"+file.replace(/\.html$/,"");
      const pageErrors=[],failedLocal=[],badResponses=[];
      page.on("pageerror",e=>pageErrors.push(e.message));
      page.on("requestfailed",r=>{if(r.url().startsWith(base+"/")||r.url().startsWith(origin+"/"))failedLocal.push(r.url()+": "+r.failure()?.errorText)});
      page.on("response",r=>{if(r.status()>=400&&(r.url().startsWith(base+"/")||r.url().startsWith(origin+"/")))badResponses.push(r.url()+": "+r.status())});
      try{
       const response=await page.goto(origin+"/"+file,{waitUntil:"load",timeout:20000});
       check(response?.ok(),"Page failed to load");
       const securityErrors=await page.evaluate(inspectSecurity,{origin,policy:CSP});
       check(!securityErrors.length,"Parsed DOM security policy: "+securityErrors.join("; "));
       const dom=await page.evaluate(async()=>{
        for(const im of document.images)im.loading="eager";
        await Promise.all([...document.images].map(im=>im.decode().catch(()=>{})));
        const ids=[...document.querySelectorAll("[id]")].map(el=>el.id);
        const main=document.querySelector("main");
        return {title:document.title,lang:document.documentElement.lang,h1:document.querySelectorAll("h1").length,main:document.querySelectorAll("main").length,bodyWidth:document.documentElement.scrollWidth,viewport:innerWidth,duplicates:ids.filter((x,i)=>ids.indexOf(x)!==i),brokenImages:[...document.images].filter(im=>!im.complete||!im.naturalWidth).map(im=>im.getAttribute("src")),unnamedLinks:[...document.querySelectorAll("a[href]")].filter(a=>!a.textContent.trim()&&!a.getAttribute("aria-label")&&!a.querySelector("img[alt]:not([alt=''])")).length,math:[...document.querySelectorAll("math")].map(m=>{const r=m.getBoundingClientRect();return {width:r.width,height:r.height}}),figures:document.querySelectorAll("figure.data-figure").length,links:[...document.querySelectorAll("a[href]")].map(a=>a.getAttribute("href")),ids,mainWidth:main?.getBoundingClientRect().width,hero:(()=>{const b=document.querySelector(".hero-banner"),c=document.querySelector(".hero-banner-copy");if(!b||!c)return null;const x=b.getBoundingClientRect(),y=c.getBoundingClientRect();return {contained:y.left>=x.left-2&&y.right<=x.right+2&&y.top>=x.top-2&&y.bottom<=x.bottom+2};})()};
       });
       check(dom.title.trim()&&dom.lang==="en"&&dom.h1===1&&dom.main===1,"Missing title/language or incorrect heading/main landmark");
       check(dom.duplicates.length===0,"Duplicate IDs: "+dom.duplicates.join(","));
       check(dom.brokenImages.length===0,"Broken images: "+dom.brokenImages.join(","));
       check(dom.unnamedLinks===0,"Unnamed links");
       check(dom.bodyWidth<=dom.viewport+2,"Horizontal page overflow "+dom.bodyWidth+" > "+dom.viewport);
       check(!dom.hero||dom.hero.contained,"Homepage banner text outside banner");
       check(pageErrors.length===0,"Browser errors: "+pageErrors.join(","));
       check(!failedLocal.length&&!badResponses.length,"Local resource errors: "+[...failedLocal,...badResponses].join(","));
       if(file===id+".html"){check(dom.math.length===4&&dom.math.every(m=>m.width>0&&m.height>0),"Missing or zero-size math");check(dom.figures===3,"Missing synthetic scientific visuals");}
       if(engine==="chromium"&&size.name==="desktop"){
        // The generator checks links statically; the browser confirms actual DOM destinations.
        for(const href of dom.links){
         const u=new URL(href,origin+"/"+file);if(u.origin!==base&&u.origin!==origin)continue;
         const dest=u.pathname.slice(1)||"index.html";
         if(/^(?:rss(?:-news|-examinations|-science-mathematics|-education|-economics-finance|-society|-technology-ai)?\.xml)$/.test(dest)){check(!u.hash&&fs.existsSync(path.join(preview,dest)),"Missing RSS feed "+href);continue;}
         check(files.includes(dest),"Missing local page "+href);
         if(u.hash&&dest===file)check(dom.ids.includes(decodeURIComponent(u.hash.slice(1))),"Missing local anchor "+href);
        }
       }
       if(file!=="404.html"){
        const skip=page.locator("a.skip");
        check(await skip.count()===1,"Missing skip link");
        // Verify keyboard discovery and activation; the channel link precedes the skip link.
        let reached=false;
        for(let i=0;i<8;i++){await page.keyboard.press("Tab");if(await skip.evaluate(a=>a===document.activeElement)){reached=true;break;}}
        check(reached,"Skip link not keyboard reachable");
        const focus=await skip.boundingBox();check(focus&&focus.y>=0,"Focused skip link not visible");
        await page.keyboard.press("Enter");await page.waitForFunction(()=>location.hash==="#main",{},{timeout:3000});
        check(new URL(page.url()).hash==="#main","Skip link failed");
        await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0)});
       }
       // Verify keyboard focus for scientific scroll containers, including on narrow screens.
       const scientificNames=new Set();
       for(const region of await page.locator(".table-wrap,.math-display").all()){
        check(await region.getAttribute("tabindex")==="0","Scientific scroll region missing keyboard focus");
        const name=await region.getAttribute("aria-label");
        check(name,"Scientific scroll region missing name");
        check(!scientificNames.has(name),"Duplicate scientific region name: "+name);
        scientificNames.add(name);
        await region.focus();
        check(await region.evaluate(el=>el===document.activeElement),"Scientific scroll region cannot receive focus");
       }
       await page.evaluate(()=>{document.activeElement?.blur();window.scrollTo(0,0)});
       // axe runs inside the test browser only; no script is added to production.
       await page.evaluate(axe.source);
       const audit=await page.evaluate(async()=>await window.axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa","best-practice"]}}));
       for(const v of audit.violations)report.accessibilityFindings.push({case:key,rule:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(n=>n.target)});
       const violations=audit.violations;
       check(!violations.length,"Accessibility gate failed: "+violations.map(v=>v.id).join(","));
       if(engine==="chromium")await page.screenshot({path:path.join(reportDir,key+".png"),fullPage:false,animations:"disabled"});
       report.cases.push({case:key,status:"passed",math:dom.math.length,figures:dom.figures,accessibilityViolations:audit.violations.length});
      }catch(e){
       report.failures.push({case:key,error:e.message});
       await page.screenshot({path:path.join(reportDir,key+"-failure.png"),fullPage:false,animations:"disabled"}).catch(()=>{});
       console.error(key+": "+e.message);
      }finally{await page.close();}
     }
    }finally{await context.close();}
   }
  }finally{await browser.close();}
 }
}finally{
 await new Promise(resolve=>server.close(resolve));
 fs.writeFileSync(path.join(reportDir,"results.json"),JSON.stringify(report,null,2)+"\n");
 const counts={};for(const finding of report.accessibilityFindings){const key=finding.rule+" ("+finding.impact+")";counts[key]=(counts[key]||0)+1;}
 console.log("Accessibility findings by rule: "+JSON.stringify(counts));
 console.log("Browser validation: "+report.cases.length+" passed, "+report.failures.length+" failed; "+report.accessibilityFindings.length+" reported axe findings");
}
assert.equal(report.failures.length,0,"Browser validation failures; inspect browser-report/results.json");
