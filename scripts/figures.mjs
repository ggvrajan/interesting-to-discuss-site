/* Scientific visuals: strict data model, escaped labels, no arbitrary HTML. */
export function renderFigure(f){
 const check=(b,m)=>{if(!b)throw Error("Invalid scientific figure: "+m)};
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const txt=(s,k)=>{check(typeof s==="string"&&s.trim().length>0&&s.length<=10000,k);return esc(s)};
 const keys=(o,ks)=>check(o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).sort().join(",")===ks.split(",").sort().join(","),"unexpected or missing fields");
 const arr=(a,n,k)=>{check(Array.isArray(a)&&a.length>=n&&a.length<=200,k);return a};
 let body;check(f&&typeof f==="object","object required");
 if(f.type==="bar"){
  keys(f,"type,title,unit,caption,rows");
  body=`<h3>${txt(f.title,"title")}</h3><p class="figure-unit">${txt(f.unit,"unit")}</p><div class="bar-list">`+arr(f.rows,1,"rows").map(r=>{keys(r,"label,value,width_percent");check(typeof r.width_percent==="number"&&Number.isFinite(r.width_percent)&&r.width_percent>=0&&r.width_percent<=100,"bar width must be between 0 and 100");return `<div class="bar-row"><span>${txt(r.label,"label")}</span><div class="track"><div class="fill" style="width:${r.width_percent}%"></div></div><strong>${txt(r.value,"display value")}</strong></div>`}).join("")+`</div><figcaption>${txt(f.caption,"caption")}</figcaption>`;
 }else if(f.type==="flow"){
  keys(f,"type,title,caption,steps");
  body=`<h3>${txt(f.title,"title")}</h3><div class="flow">`+arr(f.steps,2,"steps").map(s=>{keys(s,"label,detail");return `<div><strong>${txt(s.label,"label")}</strong><span>${txt(s.detail,"detail")}</span></div>`}).join('<span class="flow-arrow" aria-hidden="true">→</span>')+`</div><figcaption>${txt(f.caption,"caption")}</figcaption>`;
 }else if(f.type==="table"){
  keys(f,"type,caption,columns,rows");
  const cols=arr(f.columns,2,"columns");check(cols.length<=20,"too many columns");
  body=`<div class="table-wrap"><table><caption>${txt(f.caption,"caption")}</caption><thead><tr>${cols.map(c=>`<th scope="col">${txt(c,"column")}</th>`).join("")}</tr></thead><tbody>${arr(f.rows,1,"rows").map(r=>{check(Array.isArray(r)&&r.length===cols.length,"row width mismatch");return `<tr><th scope="row">${txt(r[0],"row label")}</th>${r.slice(1).map(c=>`<td>${txt(c,"cell")}</td>`).join("")}</tr>`}).join("")}</tbody></table></div>`;
 }else throw Error("Invalid scientific figure: unsupported type");
 return `<figure class="data-figure">${body}</figure>`;
}
