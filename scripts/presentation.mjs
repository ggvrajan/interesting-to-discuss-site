/* Shared imported-essay rendering, using escaped historical presentation metadata. */
export function legacyPresentation(record,site,taxonomy,info,template,pageTemplate,body){
 const check=(ok,m)=>{if(!ok)throw Error("Imported presentation "+record.id+": "+m)};
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const fill=(t,v)=>t.replace(/\{\{([A-Z_]+)\}\}/g,(_,k)=>{check(Object.hasOwn(v,k),"unknown placeholder "+k);return v[k]});
 const fields=["seo_title","seo_description","display_title","eyebrow","lead"];
 check(info&&typeof info==="object"&&!Array.isArray(info)&&Object.keys(info).sort().join(",")===fields.sort().join(",")&&fields.every(k=>typeof info[k]==="string"&&info[k].trim().length>0&&info[k].length<2000),"invalid presentation metadata");
 const labels=new Map(taxonomy.map(t=>[t.id,t.label.replace(" & Mathematics"," & mathematics").replace(" & Finance"," & finance")]));
 const links=record.topics.map(t=>`<a href="topics.html#${t}">${esc(labels.get(t))}</a>`).join("");
 const nav=record.sections.map((s,i)=>`<a href="#${s.id}"><span>${String(i+1).padStart(2,"0")}</span>${esc(s.title)}</a>`).join("");
 const content=fill(template,{EYEBROW:esc(info.eyebrow),DISPLAY_TITLE:esc(info.display_title),LEAD:esc(info.lead),TOPIC_LINKS:links,CHAPTER_NAV:nav,MIGRATED_SECTIONS:body});
 return fill(pageTemplate,{PAGE_TITLE:esc(info.seo_title),SUMMARY:esc(info.seo_description),CANONICAL:esc(site.base_url+record.slug+".html"),ARTICLE_BODY:content});
}
