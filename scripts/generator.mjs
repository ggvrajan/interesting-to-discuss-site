import {renderNews} from "./news.mjs";
import {articleDateMetadata,makeSitemap} from "./seo.mjs";
import {makeFeeds,renderFeedDirectory} from "./feeds.mjs";
import {renderSearch} from "./search.mjs";
import {renderLibrary} from "./library.mjs";
import {accessiblePage} from "./accessibility.mjs";
import {legacyPresentation} from "./presentation.mjs";
import {renderMigrationReferences} from "./migration.mjs";
import {renderMath} from "./math.mjs";
import {validateEditorial} from "./editorial.mjs";
import {renderFigure} from "./figures.mjs";
/* Pure deterministic CMS renderer. No dependencies. */
export function generate(site,taxonomy,records,templates,read,assetExists) {
 const fail=m=>{throw Error(m)},check=(x,m)=>{if(!x)fail(m)};
 const esc=x=>String(x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
 const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
 const unique=x=>Array.isArray(x)&&new Set(x).size===x.length;
 const date=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x+"T00:00:00Z"))&&new Date(x+"T00:00:00Z").toISOString().slice(0,10)===x;
 const names=new Map(taxonomy.map(t=>[t.id,t.label]));
 const knownFormats=["research-essay","analytical-article","interesting-question","research-update","video-companion","news","explainer","examination-update","examination-analysis","solved-problem","data-analysis","historical-discussion"];
 const reserved=new Set(["index","topics","about","404","articles","news","search","feeds"]);
 check(site.base_url==="https://interestingtodiscuss.com/"&&site.output_directory==="docs","Unexpected site configuration");
 check(unique(taxonomy.map(t=>t.id))&&taxonomy.every(t=>slug.test(t.id)&&typeof t.label==="string"&&typeof t.description==="string"),"Invalid taxonomy");
 const seen=new Set();
 for(const r of records){
  check(r.schema_version===1&&slug.test(r.id)&&r.id===r.slug&&!reserved.has(r.id)&&!seen.has(r.id)&&r.url_path===`/${r.slug}.html`,"Invalid or duplicate article ID: "+r.id);seen.add(r.id);
  check(typeof r.title==="string"&&r.title.trim()&&typeof r.summary==="string"&&r.summary.trim()&&knownFormats.includes(r.format)&&r.language==="en","Invalid metadata: "+r.id);
  check(["approved","published"].includes(r.status)&&unique(r.topics)&&r.topics.includes(r.primary_topic)&&r.topics.every(t=>names.has(t)),"Invalid topics/status: "+r.id);
  check(unique(r.tags)&&r.tags.every(t=>slug.test(t)),"Invalid tags: "+r.id);
  check(Array.isArray(r.sections)&&r.sections.length>0&&unique(r.sections.map(s=>s.id)),"Invalid section IDs: "+r.id);
  const all=new Set();
  for(const s of r.sections){check(slug.test(s.id)&&typeof s.title==="string"&&s.title.trim()&&unique(s.topics)&&s.topics.length&&s.topics.every(t=>r.topics.includes(t)),`Invalid section: ${r.id}#${s.id}`);s.topics.forEach(t=>all.add(t));}
  check(r.topics.every(t=>all.has(t)),"Unused article topic: "+r.id);
  check([r.published_on,r.updated_on,r.editorial.approval_date].every(d=>d===null||date(d)),"Invalid date: "+r.id);
  check(!r.updated_on||!r.published_on||r.updated_on>=r.published_on,"Update precedes publication: "+r.id);
  check(r.media.channel_url===site.channel_url,"Unexpected channel: "+r.id);
  check(r.media.video_url===null||/^https:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)\//.test(r.media.video_url),"Invalid video URL: "+r.id);
  if(r.source.format==="legacy-html"){
   check(r.status==="published"&&r.source.path===`docs/${r.id}.html`&&r.editorial.review_status==="legacy-import"&&r.migration,"Invalid legacy record: "+r.id);
   const html=read(r.source.path);const anchors=[...html.matchAll(/<section id="([^"]+)" class="essay-section">/g)].map(m=>m[1]);
   check(JSON.stringify(anchors)===JSON.stringify(r.sections.map(s=>s.id)),"Legacy anchors changed: "+r.id);
   check((html.match(/<figure\b/g)||[]).length===r.migration.figure_count,"Legacy figures changed: "+r.id);
  }else if(r.source.format==="migrated-markdown"){
   check(r.status==="published"&&r.source.path===`content/articles/${r.id}/article.md`&&r.editorial.review_status==="legacy-import"&&r.migration,"Invalid migrated record: "+r.id);
  }else{
   check(r.source.format==="markdown"&&r.source.path===`content/articles/${r.id}/article.md`&&r.migration===null,"Invalid source: "+r.id);
   check(r.editorial.review_status==="approved"&&["verified","not-required"].includes(r.editorial.source_review)&&date(r.editorial.approval_date)&&date(r.published_on)&&r.editorial.approval_date<=r.published_on,"Editorial approval/date missing: "+r.id);
  }
 }
 for(const r of records)validateEditorial(r);
 const url=r=>r.slug+".html";
 const formatName=r=>r.format.split("-").map((w,i)=>i===0?w[0].toUpperCase()+w.slice(1):w).join(" ");
 const published=records.filter(r=>r.status==="published").sort((a,b)=>(b.published_on||"").localeCompare(a.published_on||"")||(["jee","gold","middle-class"].indexOf(a.id)<0?99:["jee","gold","middle-class"].indexOf(a.id))-(["jee","gold","middle-class"].indexOf(b.id)<0?99:["jee","gold","middle-class"].indexOf(b.id))||a.id.localeCompare(b.id));
 const groups=t=>published.filter(r=>r.topics.includes(t.id)).map(r=>({r,sections:r.sections.filter(s=>s.topics.includes(t.id))}));
 const num=i=>String(i+1).padStart(2,"0");
 const fill=(t,v)=>{const out=t.replace(/\{\{([A-Z_]+)\}\}/g,(_,k)=>{check(Object.prototype.hasOwnProperty.call(v,k),"Unknown placeholder: "+k);return v[k]});return out;};
 const card=(r,i)=>`<article class="card"><div class="card-top"><span>${esc(names.get(r.primary_topic))}</span><span>${num(i)}</span></div><h3><a href="${url(r)}">${esc(r.title)}</a></h3><p>${esc(r.summary)}</p>${r.published_on?`<p class="figure-unit"><time datetime="${r.published_on}">${r.published_on}</time> · ${esc(formatName(r))}</p>`:""}<a class="more" href="${url(r)}" aria-label="Read ${esc(r.title)}">Read the article →</a></article>`;
 const topicCards=taxonomy.map((t,i)=>{const g=groups(t),count=g.reduce((n,x)=>n+x.sections.length,0);return `<article class="topic-card"><span class="topic-index">${num(i)}</span><h3><a href="topics.html#${t.id}">${esc(t.label)} <span aria-hidden="true">↗</span></a></h3><p>${esc(t.description)}</p><div class="topic-count">${g.length} related article${g.length===1?"":"s"} · ${count} linked chapter${count===1?"":"s"}</div><ul class="topic-preview">${g.slice(0,3).map(({r})=>`<li><a href="${url(r)}">${esc(r.title)}</a></li>`).join("")}</ul><a class="more topic-open" href="topics.html#${t.id}">Explore topic →</a></article>`;}).join("");
 const toc=(ss,prefix="")=>ss.map((s,i)=>`<a href="#${s.id}"><span>${num(i)}</span>${esc(s.title||s.label)}</a>`).join("");
 const collections=taxonomy.map((t,i)=>`<section id="${t.id}" class="essay-section topic-collection"><p class="eyebrow">Collection ${num(i)}</p><h2>${esc(t.label)}</h2><p>${esc(t.description)}</p>${groups(t).map(({r,sections})=>`<article class="topic-reading"><h3><a href="${url(r)}">${esc(r.title)} →</a></h3><p class="figure-unit">${sections.length} related chapter${sections.length===1?"":"s"}</p><ul>${sections.map(s=>`<li><a href="${url(r)}#${s.id}">${esc(s.title)}</a></li>`).join("")}</ul></article>`).join("")||'<p>No published articles yet.</p>'}</section>`).join("");
 const out={"index.html":fill(templates.home,{ARTICLE_CARDS:published.slice(0,6).map(card).join(""),TOPIC_CARDS:topicCards}),"topics.html":fill(templates.topics,{TOPIC_NAV:toc(taxonomy),TOPIC_COLLECTIONS:collections})};
 // Deliberately limited, escaped Markdown dialect; no raw HTML or arbitrary URL schemes.
 const safeAsset=p=>/^assets\/[a-zA-Z0-9][a-zA-Z0-9._/-]*$/.test(p)&&!p.split("/").includes("..")&&!p.split("/").includes(".")&&assetExists(p);
 const inline=(text)=>{let result="",last=0;const re=/\\\((.+?)\\\)|(!?)\[([^\]\n]+)\]\(([^)\s]+)\)|`([^`\n]+)`|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*/g;for(const m of text.matchAll(re)){const plain=text.slice(last,m.index);check(!/\\[()[\]]/.test(plain),"Unmatched math delimiter");result+=esc(plain);if(m[1]!==undefined)result+=renderMath(m[1],false);else if(m[5]!==undefined)result+=`<code>${esc(m[5])}</code>`;else if(m[6]!==undefined)result+=`<strong>${esc(m[6])}</strong>`;else if(m[7]!==undefined)result+=`<em>${esc(m[7])}</em>`;else if(m[2]){check(safeAsset(m[4]),"Missing or unsafe image: "+m[4]);result+=`<img src="${esc(m[4])}" alt="${esc(m[3])}" loading="lazy" style="max-width:100%;height:auto">`;}else{check(/^https:\/\/[^\s]+$/.test(m[4])||/^(?:[a-z0-9-]+\.html)?#[a-z0-9-]+$/.test(m[4])||/^[a-z0-9-]+\.html$/.test(m[4]),"Unsafe link: "+m[4]);result+=`<a href="${esc(m[4])}">${esc(m[3])}</a>`;}last=m.index+m[0].length;}const tail=text.slice(last);check(!/\\[()[\]]/.test(tail),"Unmatched math delimiter");return result+esc(tail);};
 const markdown=(r,body)=>{const migrated=r.source.format==="migrated-markdown";const dir="content/articles/"+r.id+"/";const figs=migrated?JSON.parse(read(dir+"figures.json")):{};const refs=migrated?JSON.parse(read(dir+"references.json")):{};const usedFigures=new Set(),usedRefs=new Set();const ss=[];let current=null,para=[],list=[],kind=null;const emit=x=>{check(current,"Content before first section in "+r.id);current.parts.push(x)};const flush=()=>{if(para.length){emit(`<p>${inline(para.join(" "))}</p>`);para=[];}if(list.length){emit(`<${kind}>${list.map(x=>`<li>${inline(x)}</li>`).join("")}</${kind}>`);list=[];kind=null;}};const lines=body.replace(/\r\n/g,"\n").split("\n");for(let i=0;i<lines.length;i++){const line=lines[i];const ref=line.match(/^:::(figure-ref|references) ([a-z0-9-]+)$/);if(ref){flush();check(migrated,"Migration directive is only permitted for imported essays");const [_,kind,key]=ref;if(kind==="figure-ref"){check(Object.hasOwn(figs,key)&&!usedFigures.has(key),"Missing or repeated migrated figure: "+key);usedFigures.add(key);emit(renderFigure(figs[key]));}else{check(Object.hasOwn(refs,key)&&!usedRefs.has(key)&&r.sections[ss.length-1]?.id===key,"Missing, repeated or misplaced migrated references: "+key);usedRefs.add(key);emit(renderMigrationReferences(refs[key]));}continue;}check(!line.startsWith(":::figure-ref")&&!line.startsWith(":::references"),"Malformed migration directive");if(line.trim()==="\\["){flush();const eq=[];while(++i<lines.length&&lines[i].trim()!=="\\]")eq.push(lines[i]);check(i<lines.length,"Unclosed display equation in "+r.id);emit(renderMath(eq.join("\n"),true));continue;}if(line.trim().startsWith("\\[")&&line.trim().endsWith("\\]")){flush();emit(renderMath(line.trim().slice(2,-2),true));continue;}check(!line.trim().startsWith("\\[")&&line.trim()!=="\\]","Malformed display equation in "+r.id);if(line===":::figure"){flush();const block=[];while(++i<lines.length&&lines[i]!==":::")block.push(lines[i]);check(i<lines.length,"Unclosed figure block in "+r.id);emit(renderFigure(JSON.parse(block.join("\n"))));continue;}check(line!==":::"&&!line.startsWith(":::figure"),"Malformed figure delimiter in "+r.id);const h=line.match(/^## (.+)$/),sub=line.match(/^### (.+)$/),li=line.match(/^(- |\d+\. )(.+)$/);if(h){flush();current={title:h[1],parts:[]};ss.push(current);}else if(sub){flush();emit(`<h3>${inline(sub[1])}</h3>`);}else if(!line.trim()){flush();}else if(li){if(para.length)flush();const k=li[1]==="- "?"ul":"ol";if(kind&&kind!==k)flush();kind=k;list.push(li[2]);}else{check(!/^#{1,6}\s|^```|^\s*\|/.test(line),"Unsupported Markdown block in "+r.id+": "+line);if(list.length)flush();para.push(line.trim());}}flush();check(ss.length===r.sections.length&&ss.every((s,i)=>s.title===r.sections[i].title&&s.parts.length),"Markdown headings must match metadata: "+r.id);if(migrated)check(usedFigures.size===Object.keys(figs).length&&usedRefs.size===Object.keys(refs).length&&usedFigures.size===r.migration.figure_count,"Incomplete migrated content: "+r.id);return ss.map((s,i)=>`<section id="${r.sections[i].id}" class="essay-section"><p class="eyebrow">Chapter ${num(i)}</p><h2>${esc(s.title)}</h2>${s.parts.join("")}</section>`).join("");};
 for(const r of published){
  if(r.source.format==="legacy-html"){out[url(r)]=read(r.source.path);continue;}
  const body=markdown(r,read(r.source.path));
  if(r.source.format==="migrated-markdown"){
   const info=JSON.parse(read("content/articles/"+r.id+"/presentation.json"));
   out[url(r)]=legacyPresentation(r,site,taxonomy,info,read("templates/imported-essay-body.html"),templates.article,body);
   continue;
  }
  const sourceList=(r.references||[]).length?`<aside class="references"><h3>Sources &amp; further reading</h3><ul>${r.references.map(s=>`<li><a href="${esc(s.url)}">${esc(s.title)}</a> — ${esc(s.publisher)}${s.published_on?" ("+s.published_on+")":""}; checked ${s.checked_on}</li>`).join("")}</ul></aside>`:"";
  const correctionList=(r.corrections||[]).length?`<aside class="references"><h3>Corrections &amp; updates</h3><ul>${r.corrections.map(c=>`<li><time datetime="${c.date}">${c.date}</time> — ${esc(c.note)}</li>`).join("")}</ul></aside>`:"";
  const related=published.filter(a=>a.id!==r.id&&a.topics.some(t=>r.topics.includes(t))).slice(0,3);
  const content=`<section class="article-intro editorial-intro"><a class="more" href="index.html#series">← All articles</a><p class="eyebrow">${esc(formatName(r))} · <time datetime="${r.published_on}">${r.published_on}</time></p><h1>${esc(r.title)}</h1><p class="lead">${esc(r.summary)}</p><a class="primary watch-link" href="${esc(r.media.video_url||r.media.channel_url)}">▶ ${r.media.video_url?"Watch the video":"Watch the channel on YouTube"} ↗</a><div class="related-topics"><span>Filed under</span>${r.topics.map(t=>`<a href="topics.html#${t}">${esc(names.get(t))}</a>`).join("")}</div></section><div class="reading-layout"><nav class="contents" aria-label="Article contents"><h2>In this article</h2>${toc(r.sections)}</nav><article class="essay">${body}${sourceList}${correctionList}${related.length?`<aside class="references"><h3>Related articles</h3><ul>${related.map(a=>`<li><a href="${url(a)}">${esc(a.title)}</a></li>`).join("")}</ul></aside>`:""}</article></div>`;
  out[url(r)]=fill(templates.article,{PAGE_TITLE:esc(r.title+" | "+site.name),SUMMARY:esc(r.summary),CANONICAL:esc(site.base_url+url(r)),ARTICLE_BODY:content});
 }
 out["articles.html"]=fill(read("templates/library.html"),{LIBRARY_BODY:renderLibrary(published,taxonomy,esc)});
 out["search.html"]=fill(read("templates/search.html"),{SEARCH_BODY:renderSearch(published,taxonomy,knownFormats,esc)});
 const feeds=makeFeeds(site,taxonomy,published);
 Object.assign(out,feeds.files);
 out["feeds.html"]=fill(read("templates/feeds.html"),{FEEDS_BODY:renderFeedDirectory(feeds.groups,esc)});
 out["news.html"]=fill(read("templates/news.html"),{NEWS_BODY:renderNews(published,taxonomy,esc)});
 out["about.html"]=read("docs/about.html");out["404.html"]=read("docs/404.html");
 out["sitemap.xml"]=makeSitemap(site,["","about.html","topics.html","articles.html","search.html","feeds.html","news.html"],published,esc);
 out["robots.txt"]=`User-agent: *\nAllow: /\n\nSitemap: ${site.base_url}sitemap.xml\n`;
 for(const p of Object.keys(out))if(p.endsWith(".html")){
  if(p!=="404.html")out[p]=out[p].replace('<nav aria-label="Main navigation">','<nav aria-label="Main navigation"><a href="articles.html"'+(p==="articles.html"?' aria-current="page"':'')+'>Articles</a><a href="search.html"'+(p==="search.html"?' aria-current="page"':'')+'>Find</a><a href="news.html"'+(p==="news.html"?' aria-current="page"':'')+'>News</a>');
  if(p!=="404.html"){
   out[p]=out[p].replace("</head>",'<link rel="alternate" type="application/rss+xml" title="Interesting to discuss — All publications" href="https://interestingtodiscuss.com/rss.xml"></head>');
   out[p]=out[p].replace('<footer class="shell footer">','<footer class="shell footer"><a href="feeds.html">RSS subscriptions</a>');
  }
  const article=published.find(r=>url(r)===p);
  if(article)out[p]=out[p].replace("</head>",articleDateMetadata(article)+"</head>");
  out[p]=accessiblePage(out[p]);
 }
 // Validate internal links in generated HTML, including existing legacy anchors.
 const anchors={};for(const [p,h] of Object.entries(out))if(p.endsWith(".html")){const ids=[...h.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);anchors[p]=new Set(ids);check(anchors[p].size===ids.length,"Duplicate HTML anchor: "+p);}
 let links=0;
 for(const [p,h] of Object.entries(out))if(p.endsWith(".html"))for(const m of h.matchAll(/\b(?:href|src)="([^"]+)"/g)){let l=m[1];if(l.startsWith(site.base_url))l=l.slice(site.base_url.length)||"index.html";else if(/^https?:\/\//.test(l))continue;if(l.startsWith("assets/")){check(safeAsset(l),"Missing asset: "+p+" "+l);continue;}const [target,anchor]=l.split("#");const dest=target||p;check(Object.prototype.hasOwnProperty.call(out,dest),"Broken internal link: "+p+" "+l);if(anchor)check(anchors[dest]?.has(anchor),"Broken anchor: "+p+" "+l);links++;}
 return {files:out,stats:{published:published.length,chapters:published.reduce((n,r)=>n+r.sections.length,0),associations:published.reduce((n,r)=>n+r.sections.reduce((k,s)=>k+s.topics.length,0),0),links,legacyFigures:published.reduce((n,r)=>n+(r.migration?.figure_count||0),0)}};
}
