import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
const fail=(ok,msg)=>{if(!ok)throw Error("Asset security policy: "+msg)};
export function validateAssets(root){
 let count=0;
 const walk=dir=>{
  for(const item of fs.readdirSync(dir,{withFileTypes:true})){
   const p=path.join(dir,item.name),rel=path.relative(root,p).split(path.sep).join("/");
   fail(/^[a-zA-Z0-9][a-zA-Z0-9._/-]*$/.test(rel)&&!rel.split("/").some(x=>x.startsWith(".")),rel+": invalid path");
   if(item.isDirectory()){walk(p);continue;}
   fail(item.isFile()&&!item.isSymbolicLink(),rel+": only regular files");
   const b=fs.readFileSync(p),ext=path.extname(p).toLowerCase();
   fail(b.length>0&&b.length<=20*1024*1024,rel+": empty or oversized asset");
   if(ext===".css"){
    fail(rel==="site.css",rel+": unapproved stylesheet");
    fail(!/(?:@import\b|url\s*\(|expression\s*\(|-moz-binding|(?:^|[;{\s])behavior\s*:|\\)/i.test(b.toString("utf8")),rel+": resource-loading or escaped CSS not permitted");
   }else if(ext===".svg"){
    const sha=createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
    fail(rel==="favicon.svg"&&sha==="a2e6c32bdadb5048120db90d2bf4a5b0bbc3a1ef",rel+": only reviewed favicon SVG allowed");
   }else if(ext===".webp")fail(b.subarray(0,4).toString()==="RIFF"&&b.subarray(8,12).toString()==="WEBP",rel+": invalid WebP signature");
   else if(ext===".png")fail(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),rel+": invalid PNG signature");
   else if(ext===".jpg"||ext===".jpeg")fail(b[0]===255&&b[1]===216&&b[2]===255,rel+": invalid JPEG signature");
   else fail(false,rel+": unsupported asset type");
   count++;
  }
 };
 fail(fs.lstatSync(root).isDirectory()&&!fs.lstatSync(root).isSymbolicLink(),"invalid asset root");
 walk(root);
 return count;
}
