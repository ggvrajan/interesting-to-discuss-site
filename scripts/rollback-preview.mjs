import fs from "node:fs";
import path from "node:path";
import {execFileSync} from "node:child_process";
import {manifest} from "./release.mjs";
const [commit,output]=process.argv.slice(2);
if(!/^[a-f0-9]{40}$/.test(commit||"")||output!=="rollback-preview")throw Error("Usage: node scripts/rollback-preview.mjs <known-good-commit> rollback-preview");
const git=args=>execFileSync("git",args,{encoding:"utf8"}).trim();
if(git(["rev-parse",commit+"^{commit}"])!==commit)throw Error("Commit unavailable");
const dest=path.resolve(output);if(fs.existsSync(dest))throw Error("Rollback preview already exists");
const entries=git(["ls-tree","-r",commit,"--","docs"]).split("\n").map(line=>{const m=line.match(/^(100644|100755) blob ([a-f0-9]{40})\t(docs\/.+)$/);if(!m)throw Error("Unexpected tree entry");return {sha:m[2],name:m[3]};});
for(const {name} of entries)if(!/^docs\/(?:[a-z0-9-]+\.html|sitemap\.xml|rss(?:-news|-examinations|-science-mathematics|-education|-economics-finance|-society|-technology-ai)?\.xml|robots\.txt|CNAME|\.nojekyll|assets\/[a-zA-Z0-9][a-zA-Z0-9._/-]*)$/.test(name)||name.split("/").some(x=>x===".."||x==="."))throw Error("Unexpected path "+name);
fs.mkdirSync(dest);
try{
 for(const {sha,name} of entries){const p=path.join(dest,name.slice(5));fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,execFileSync("git",["cat-file","blob",sha],{maxBuffer:25*1024*1024}));}
 const m=manifest(dest);console.log("Recovery preview only. Commit: "+commit+"; files: "+m.files.length+"; SHA-256: "+m.sha256);
}catch(e){fs.rmSync(dest,{recursive:true,force:true});throw e;}
