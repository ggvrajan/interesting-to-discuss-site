import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
import {manifest,securePreview,proposal,verifyProposal} from "./release.mjs";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const git=(args)=>execFileSync("git",args,{cwd:root,encoding:"utf8"}).trim();
const [mode,baseCommit,reviewedDigest]=process.argv.slice(2);
if(!["propose","verify"].includes(mode)||!/^[a-f0-9]{40}$/.test(baseCommit||""))throw Error("Usage: node scripts/release-plan.mjs propose|verify <production-commit> [reviewed-proposal-sha256]");
if(git(["status","--porcelain","--untracked-files=normal"]))throw Error("Release plan requires a clean working tree");
const sourceCommit=git(["rev-parse","HEAD"]);
if(git(["rev-parse",baseCommit+"^{commit}"])!==baseCommit)throw Error("Production base unavailable");
const os=await import("node:os");
const temp=fs.mkdtempSync(path.join(os.tmpdir(),"cms-base-"));
try{
 // Read a fixed historical Git tree, not mutable working-directory files.
 // No shell, no archive extraction from an untrusted path.
 const entries=git(["ls-tree","-r",baseCommit,"--","docs"]).split("\n").map(line=>{const m=line.match(/^100644 blob ([a-f0-9]{40})\t(docs\/.+)$/);if(!m)throw Error("Unexpected production tree entry");return {sha:m[1],name:m[2]};});
 for(const {sha,name} of entries){
  if(!/^docs\/(?:[a-z0-9-]+\.html|sitemap\.xml|rss(?:-news|-examinations|-science-mathematics|-education|-economics-finance|-society|-technology-ai)?\.xml|robots\.txt|CNAME|\.nojekyll|assets\/[a-zA-Z0-9][a-zA-Z0-9._/-]*)$/.test(name)||name.split("/").some(x=>x===".."||x==="."))throw Error("Unexpected production path: "+name);
  const target=path.join(temp,name.slice(5));fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,execFileSync("git",["cat-file","blob",sha],{cwd:root,maxBuffer:25*1024*1024}));
 }
 const before=manifest(temp),after=securePreview(path.join(root,"build-preview"));
 const record=proposal({sourceCommit,baseCommit,before,after});
 const dest=path.join(root,"release-review");
 if(mode==="propose"){
  if(fs.existsSync(dest))throw Error("release-review already exists; preserve or remove it deliberately");
  fs.mkdirSync(dest);fs.writeFileSync(path.join(dest,"proposal.json"),JSON.stringify(record,null,2)+"\n");
  console.log("REVIEW ONLY — no deployment; proposal SHA-256 "+record.proposalSha256);
  console.log(JSON.stringify(record.changes,null,2));
 }else{
  const saved=JSON.parse(fs.readFileSync(path.join(dest,"proposal.json"),"utf8"));
  verifyProposal({reviewedDigest,record:saved,current:record});
  console.log("Proposal bytes verified; owner approval and protected merge are separate requirements. No deployment.");
 }
}finally{fs.rmSync(temp,{recursive:true,force:true});}
