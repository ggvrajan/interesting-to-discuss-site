import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {execFileSync} from "node:child_process";
import {manifest} from "./release.mjs";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const base="cd40d6aca3ef76a4b47a07d3bd2607a8656f2911";
const git=(...args)=>execFileSync("git",args,{cwd:root,encoding:"utf8"}).trim();
const run=(script,...args)=>execFileSync(process.execPath,["scripts/"+script,...args],{cwd:root,encoding:"utf8"});
const review=path.join(root,"release-review"),recovery=path.join(root,"rollback-preview");
assert.ok(!fs.existsSync(review)&&!fs.existsSync(recovery),"Rehearsal requires unused output directories");
assert.equal(git("status","--porcelain"),"");
const original=manifest(path.join(root,"docs"));
try{
 console.log(run("release-plan.mjs","propose",base).trim());
 const proposal=JSON.parse(fs.readFileSync(path.join(review,"proposal.json"),"utf8"));
 assert.equal(proposal.baseCommit,base);
 assert.equal(proposal.sourceCommit,git("rev-parse","HEAD"));
 assert.equal(proposal.before.files.length,15);
 assert.deepEqual(proposal.changes.removed,[]);
 // Test-only digest, expressly not owner approval.
 console.log(run("release-plan.mjs","verify",base,proposal.proposalSha256).trim());
 assert.throws(()=>run("release-plan.mjs","verify",base,"0".repeat(64)),/proposal digest mismatch/);
 const previewFile=path.join(root,"build-preview","index.html"),bytes=fs.readFileSync(previewFile);
 try{
  fs.appendFileSync(previewFile,"\n<!-- rehearsal tampering -->\n");
  assert.throws(()=>run("release-plan.mjs","verify",base,proposal.proposalSha256),/file contents changed/);
 }finally{fs.writeFileSync(previewFile,bytes);}
 console.log(run("rollback-preview.mjs",base,"rollback-preview").trim());
 const restored=manifest(recovery);
 assert.deepEqual(restored,proposal.before);
 const entries=git("ls-tree","-r",base,"--","docs").split("\n");
 assert.equal(entries.length,15);
 for(const line of entries){
  const m=line.match(/^100644 blob ([a-f0-9]{40})\t(docs\/.+)$/);
  assert.ok(m,"Unexpected historical file mode");
  assert.equal(git("hash-object",path.join(recovery,m[2].slice(5))),m[1],"Restored Git blob differs");
 }
 assert.throws(()=>run("rollback-preview.mjs",base,"rollback-preview"),/already exists/);
 assert.deepEqual(manifest(path.join(root,"docs")),original);
 assert.equal(git("status","--porcelain"),"");
 console.log("E5/E6 real-history rehearsal passed: 15/15 exact historical blobs; review digest, tamper rejection, recovery and clean tree verified");
}finally{
 fs.rmSync(review,{recursive:true,force:true});
 fs.rmSync(recovery,{recursive:true,force:true});
}
