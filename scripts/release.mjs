import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import {validatePageSource} from "./security.mjs";
import {validateAssets} from "./asset-security.mjs";
const require=(ok,msg)=>{if(!ok)throw Error("Release safeguard: "+msg)};
export const digest=bytes=>createHash("sha256").update(bytes).digest("hex");
const compare=(a,b)=>a<b?-1:a>b?1:0;
export function manifest(dir){
 require(fs.lstatSync(dir).isDirectory()&&!fs.lstatSync(dir).isSymbolicLink(),"invalid directory");
 const entries=[];
 const walk=folder=>{
  for(const d of fs.readdirSync(folder,{withFileTypes:true})){
   const p=path.join(folder,d.name),rel=path.relative(dir,p).split(path.sep).join("/");
   require(!d.isSymbolicLink(),"symbolic link "+rel);
   if(d.isDirectory()){require(rel==="assets"||rel.startsWith("assets/"),"unexpected directory "+rel);walk(p);continue;}
   require(d.isFile(),"non-regular file "+rel);
   require(/^(?:[a-z0-9-]+\.html|sitemap\.xml|rss(?:-news|-examinations|-science-mathematics|-education|-economics-finance|-society|-technology-ai)?\.xml|robots\.txt|CNAME|\.nojekyll|assets\/[a-zA-Z0-9][a-zA-Z0-9._/-]*)$/.test(rel),"unexpected file "+rel);
   const bytes=fs.readFileSync(p);
   entries.push({path:rel,bytes:bytes.length,sha256:digest(bytes)});
  }
 };
 walk(dir);entries.sort((a,b)=>compare(a.path,b.path));
 for(const p of ["index.html","about.html","topics.html","404.html","sitemap.xml","robots.txt","CNAME",".nojekyll","assets/site.css"])require(entries.some(e=>e.path===p),"missing "+p);
 require(fs.readFileSync(path.join(dir,"CNAME"),"utf8").trim()==="interestingtodiscuss.com","domain changed");
 require(fs.readFileSync(path.join(dir,".nojekyll"),"utf8").trim()==="","invalid .nojekyll");
 return {files:entries,sha256:digest(JSON.stringify(entries))};
}
export function securePreview(dir){
 const m=manifest(dir);
 validateAssets(path.join(dir,"assets"));
 for(const e of m.files)if(e.path.endsWith(".html"))validatePageSource(fs.readFileSync(path.join(dir,e.path),"utf8"),e.path);
 return m;
}
export function proposal({sourceCommit,baseCommit,before,after}){
 require(/^[a-f0-9]{40}$/.test(sourceCommit)&&/^[a-f0-9]{40}$/.test(baseCommit),"invalid Git commit");
 require(sourceCommit!==baseCommit,"source and base must differ");
 const a=new Map(before.files.map(e=>[e.path,e.sha256])),b=new Map(after.files.map(e=>[e.path,e.sha256]));
 const changes={added:[],changed:[],removed:[]};
 for(const [p,h] of b)if(!a.has(p))changes.added.push(p);else if(a.get(p)!==h)changes.changed.push(p);
 for(const p of a.keys())if(!b.has(p))changes.removed.push(p);
 for(const list of Object.values(changes))list.sort(compare);
 // No deletion of previously published pages in the ordinary release process.
 require(changes.removed.length===0,"published files would be removed: "+changes.removed.join(", "));
 const data={version:1,sourceCommit,baseCommit,before,after,changes};
 return {...data,proposalSha256:digest(JSON.stringify(data))};
}
export function verifyProposal({reviewedDigest,record,current}){
 require(/^[a-f0-9]{64}$/.test(reviewedDigest),"explicit reviewed proposal digest required");
 const {proposalSha256,...data}=record;
 require(proposalSha256===reviewedDigest&&digest(JSON.stringify(data))===reviewedDigest,"proposal digest mismatch");
 require(current.sourceCommit===data.sourceCommit&&current.baseCommit===data.baseCommit,"source or production base changed");
 require(current.before.sha256===data.before.sha256&&current.after.sha256===data.after.sha256,"file contents changed");
 // Integrity verification is not identity authentication or merge permission.
 return true;
}
