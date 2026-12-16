/* Deterministic RSS 2.0; published metadata only. */
const xml=s=>{
 s=String(s);
 if(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u.test(s))throw Error("Invalid XML character in RSS");
 return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
};
const date=d=>new Date(d+"T00:00:00Z").toUTCString();
export function makeFeeds(site,taxonomy,records){
 const published=records.filter(r=>r.status==="published");
 const groups=[
  {file:"rss.xml",name:"All publications",page:"articles.html",description:"All published articles and discussions.",items:published},
  {file:"rss-news.xml",name:"News and research updates",page:"articles.html",description:"Published news and research updates.",items:published.filter(r=>["news","research-update"].includes(r.format))},
  {file:"rss-examinations.xml",name:"Examination updates",page:"topics.html#education",description:"Published examination updates.",items:published.filter(r=>r.format==="examination-update")},
  ...taxonomy.map(t=>({file:"rss-"+t.id+".xml",name:t.label,page:"topics.html#"+t.id,description:t.description,items:published.filter(r=>r.topics.includes(t.id))}))
 ];
 const files={};
 for(const g of groups){
  const dates=g.items.flatMap(r=>[r.published_on,r.updated_on]).filter(Boolean).sort();
  const channel='<title>'+xml(site.name+" — "+g.name)+'</title><link>'+xml(site.base_url+g.page)+'</link><description>'+xml(g.description)+'</description><language>en</language><atom:link href="'+xml(site.base_url+g.file)+'" rel="self" type="application/rss+xml"/>'+(dates.length?'<lastBuildDate>'+date(dates.at(-1))+'</lastBuildDate>':'');
  const items=g.items.map(r=>{
   const url=site.base_url+r.slug+".html";
   // RSS readers may interpret descriptions as HTML: encode literal text twice.
   return '<item><title>'+xml(r.title)+'</title><link>'+xml(url)+'</link><guid isPermaLink="true">'+xml(url)+'</guid><description>'+xml(xml(r.summary))+'</description>'+(r.published_on?'<pubDate>'+date(r.published_on)+'</pubDate>':'')+r.topics.map(t=>'<category>'+xml(taxonomy.find(x=>x.id===t).label)+'</category>').join("")+'</item>';
  }).join("\n");
  files[g.file]='<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>'+channel+'\n'+items+'\n</channel></rss>\n';
 }
 return {files,groups};
}
export function renderFeedDirectory(groups,esc){
 return '<section class="article-intro"><p class="eyebrow">Follow the discussion</p><h1>RSS subscriptions</h1><p class="lead">Follow new publications using an RSS reader. Copy the address of a feed below into your preferred reader. No account with Interesting to discuss is required.</p></section><section class="section"><h2>Choose a feed</h2>'+groups.map(g=>'<article class="topic-reading"><h3><a href="'+g.file+'">'+esc(g.name)+' — RSS feed</a></h3><p>'+esc(g.description)+'</p><p class="figure-unit">'+g.items.length+' published article'+(g.items.length===1?'':'s')+'</p></article>').join("")+'<p>Earlier articles without recorded publication dates are included without invented dates. Empty feeds will receive entries when relevant articles are published.</p></section>';
}
