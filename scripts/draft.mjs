/* Private draft validation. This never returns publication approval or writes public content. */
export function checkDraft(packet,{site,taxonomy,records,templates,read,assetExists,validateArticle,generate}){
 const check=(ok,msg)=>{if(!ok)throw Error("Draft check: "+msg)};
 const keys=(o,k)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).sort().join(",")===k.split(",").sort().join(",");
 const text=(s,max)=>typeof s==="string"&&s.trim().length>0&&s.length<=max;
 check(keys(packet,"version,prepared_on,article,body,verification,rights_note"),"unexpected or missing packet fields");
 check(packet.version===1,"unsupported packet version");
 check(text(packet.body,150000)&&text(packet.rights_note,2000),"body and rights note required");
 check(keys(packet.article,"id,title,summary,format,primary_topic,topics,tags,sections,video_url,references"),"article must not carry approval or publication fields");
 const a=packet.article,v=packet.verification;
 check(keys(v,"method,source_review,calculation_checked,notes,limitations"),"verification fields missing");
 check(text(v.notes,10000)&&typeof v.limitations==="string"&&v.limitations.length<=5000,"verification notes and limitations required");
 check(typeof v.calculation_checked==="boolean","calculation flag must be boolean");
 check(["sources","calculation","both","established-knowledge"].includes(v.method),"unknown verification method");
 check(["verified","not-required"].includes(v.source_review),"draft has unresolved source review");
 check(!records.some(r=>r.id===a.id||r.slug===a.id),"draft slug already exists; corrections use separate owner-reviewed process");
 // The following record is an IN-MEMORY test projection only, required to exercise
 // the existing public renderer. Its dates/status are never returned or persisted.
 const r={schema_version:1,id:a.id,slug:a.id,title:a.title,summary:a.summary,format:a.format,language:"en",status:"published",published_on:packet.prepared_on,updated_on:null,primary_topic:a.primary_topic,topics:a.topics,tags:a.tags,url_path:"/"+a.id+".html",source:{format:"markdown",path:"content/articles/"+a.id+"/article.md"},sections:a.sections,media:{channel_url:site.channel_url,video_url:a.video_url},editorial:{review_status:"approved",approval_date:packet.prepared_on,source_note:"IN-MEMORY VALIDATION ONLY: "+v.notes,source_review:v.source_review,verification_method:v.method,calculation_checked:v.calculation_checked},migration:null,references:a.references,corrections:[]};
 // The source_note has a schema length limit; keep the synthetic field short.
 r.editorial.source_note="IN-MEMORY VALIDATION ONLY; not owner approval.";
 validateArticle(r);
 const result=generate(site,taxonomy,[...records,r],templates,p=>p===r.source.path?packet.body:read(p),assetExists);
 check(Object.hasOwn(result.files,a.id+".html"),"draft renderer did not produce article");
 return {status:"technically-valid-draft",id:a.id,sections:a.sections.length,references:a.references.length,method:v.method,approval:"not-requested-or-granted",publication:"not-published"};
}
