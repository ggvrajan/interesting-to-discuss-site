/* Structural checks only; source truth and calculation accuracy are editorial responsibilities. */
export function validateEditorial(r){
 const check=(x,m)=>{if(!x)throw Error("Editorial metadata "+r.id+": "+m)};
 const iso=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d+"T00:00:00Z"))&&new Date(d+"T00:00:00Z").toISOString().slice(0,10)===d;
 const text=s=>typeof s==="string"&&s.trim().length>0;
 const keys=(o,k)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).sort().join(",")===k.split(",").sort().join(",");
 const refs=r.references??[], corrections=r.corrections??[];
 check(Array.isArray(refs)&&refs.length<=100,"invalid references");
 const seen=new Set();
 for(const s of refs){
  check(keys(s,"title,publisher,url,published_on,checked_on")&&text(s.title)&&text(s.publisher)&&typeof s.url==="string"&&/^https:\/\/[^\s<>"']+$/.test(s.url)&&!seen.has(s.url),"invalid or duplicate source");seen.add(s.url);
  check((s.published_on===null||iso(s.published_on))&&iso(s.checked_on)&&(!s.published_on||s.published_on<=s.checked_on),"invalid source date");
  check(!r.published_on||s.checked_on<=(r.updated_on||r.published_on),"source check after article version date");
 }
 check(Array.isArray(corrections)&&corrections.length<=100,"invalid corrections");
 let last="";
 for(const c of corrections){check(keys(c,"date,note")&&iso(c.date)&&text(c.note)&&r.published_on&&r.updated_on&&c.date>=r.published_on&&c.date<=r.updated_on&&c.date>=last,"invalid correction record");last=c.date;}
 if(["legacy-html","migrated-markdown"].includes(r.source.format))return;
 const method=r.editorial.verification_method;
 check(method===undefined||["sources","calculation","both","established-knowledge"].includes(method),"unknown verification method");
 if(["news","examination-update","research-update","historical-discussion"].includes(r.format)){
  check(["sources","both"].includes(method)&&refs.length>0&&r.editorial.source_review==="verified","source-backed update requires checked references");
 }
 if(["solved-problem","data-analysis"].includes(r.format))check(["calculation","both"].includes(method)&&r.editorial.calculation_checked===true,"calculation check required");
 if(method==="sources"||method==="both")check(refs.length>0&&r.editorial.source_review==="verified","checked references required");
 if(method==="calculation"||method==="both")check(r.editorial.calculation_checked===true,"calculation check required");
 if(r.editorial.calculation_checked!==undefined)check(typeof r.editorial.calculation_checked==="boolean","calculation check must be boolean");
 if(r.editorial.source_review==="not-required")check(["calculation","established-knowledge"].includes(method)&&refs.length===0,"source review may be not-required only for self-contained calculation or established-knowledge explanation");
}
