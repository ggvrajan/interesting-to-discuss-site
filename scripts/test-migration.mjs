import {createHash} from "node:crypto";
import {renderFigure} from "./figures.mjs";
import {generate} from "./generator.mjs";
import {createArticleValidator} from "./schema.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const baseline=path.join(root,"migration","baseline");
const read=p=>fs.readFileSync(path.join(baseline,p),"utf8");
const json=p=>JSON.parse(read(p));
const site=json("content/site.json"),tax=json("content/topics.json").topics;
const records=["jee","gold","middle-class"].map(id=>json("content/articles/"+id+"/metadata.json"));
const validate=createArticleValidator(JSON.parse(fs.readFileSync(path.join(root,"schemas/article-v1.json"),"utf8")));
records.forEach(validate);
// Test current templates against frozen historical input. Design revisions may explicitly update
// the comparison policy; they must not silently overwrite the baseline.
const templateRead=p=>fs.readFileSync(path.join(root,p),"utf8");
const templates={home:templateRead("templates/home.html"),topics:templateRead("templates/topics.html"),article:templateRead("templates/article.html")};
const rd=p=>p.startsWith("templates/")?templateRead(p):read(p);
const exists=p=>fs.existsSync(path.join(root,"docs",p));
const a=generate(site,tax,records,templates,rd,exists);
const sample={
  "schema_version": 1,
  "id": "test-article",
  "slug": "test-article",
  "title": "Test <article>",
  "summary": "Example & test",
  "format": "analytical-article",
  "language": "en",
  "status": "published",
  "published_on": "2026-12-16",
  "updated_on": null,
  "primary_topic": "science-mathematics",
  "topics": [
    "science-mathematics"
  ],
  "tags": [],
  "url_path": "/test-article.html",
  "source": {
    "format": "markdown",
    "path": "content/articles/test-article/article.md"
  },
  "sections": [
    {
      "id": "example",
      "title": "Example",
      "topics": [
        "science-mathematics"
      ]
    }
  ],
  "media": {
    "channel_url": "https://www.youtube.com/channel/UChSpPN6dk5lMiqGN-5-twIA",
    "video_url": null
  },
  "editorial": {
    "review_status": "approved",
    "source_note": "Synthetic test only",
    "source_review": "verified",
    "approval_date": "2026-12-16"
  },
  "migration": null
};
const p=generate(site,tax,[...records,sample],templates,x=>x===sample.source.path?"## Example\n\nHistorical regression test.":rd(x),exists);
const undoAccessibility=s=>s
 .replace('<link rel="alternate" type="application/rss+xml" title="Interesting to discuss — All publications" href="https://interestingtodiscuss.com/rss.xml">','')
 .replace('<footer class="shell footer"><a href="feeds.html">RSS subscriptions</a>','<footer class="shell footer">')
 .replace('<nav aria-label="Main navigation"><a href="articles.html">Articles</a><a href="search.html">Find</a><a href="news.html">News</a>','<nav aria-label="Main navigation">')
 .replace(/(<header\b[^>]*>)(\s*)(<a class="skip" href="#main">Skip to content<\/a>)/g,(_,header,space,skip)=>skip+space+header)
 .replace(/<div class="references">([\s\S]*?)<\/div>/g,'<aside class="references">$1</aside>')
 .replace(/<div class="table-wrap" role="region" tabindex="0" aria-label="[^"]*">/g,'<div class="table-wrap">');
const canon=s=>s.replace(/&#39;|&#x27;|&apos;/g,"'");
for(const id of ["jee","gold","middle-class"]){
 const pack=json("migration/"+id+"/content.json"),figs=json("migration/"+id+"/figures.json");
 const restored=pack.main_layout.replace(/\{\{SECTION:([a-z0-9-]+)\}\}/g,(_,s)=>pack.sections.find(x=>x.id===s).fragment.replace(/\{\{FIGURE:([a-z0-9-]+)\}\}/g,(_,f)=>renderFigure(figs[f])));
 const original=read("docs/"+id+".html").match(/<main id="main" class="shell">([\s\S]*?)<\/main>/)[1];
 assert.equal(canon(restored),canon(original),id+" main content roundtrip");
}
console.log("D1/D2 scientific figure and extraction tests passed");

for(const r of records.filter(r=>r.source.format==="migrated-markdown")){
 const original=read("docs/"+r.slug+".html");
 assert.equal(canon(undoAccessibility(a.files[r.slug+".html"])).replace(/&amp;/g,"&"),canon(original).replace(/&amp;/g,"&"),r.id+" complete migrated page");
 assert.equal((a.files[r.slug+".html"].match(/<figure\b/g)||[]).length,r.migration.figure_count);
}
console.log("Migrated full-page comparison passed");

const decodeEntities=s=>s.replace(/&(?:amp|lt|gt|quot|#39|#x27|apos);/g,e=>({"&amp;":"&","&lt;":"<","&gt;":">","&quot;":"\"","&#39;":"'","&#x27;":"'","&apos;":"'"}[e]));
// Normalize only the historical raw ampersands in URL attributes and equivalent apostrophe entities.
const canonicalPage=s=>s.replace(/&#39;|&#x27;|&apos;/g,"'").replace(/href="([^"]*)"/g,(_,u)=>'href="'+u.replace(/&amp;/g,"&")+'"');
const imported=records.filter(r=>r.source.format==="migrated-markdown");
assert.equal(imported.length,3);
const stats={articles:0,chapters:0,paragraphs:0,figures:0,references:0,linkedReferences:0,referenceSections:0};
for(const r of imported){
 const file=r.slug+".html",original=read("docs/"+file),generated=a.files[file];
 const hash=createHash("sha1").update("blob "+Buffer.byteLength(original)+"\0").update(original).digest("hex");
 assert.equal(hash,r.migration.source_blob_sha,r.id+" historical baseline blob");
 assert.equal(canonicalPage(undoAccessibility(generated)),canonicalPage(original),r.id+" full-page equivalence");
 assert.equal(p.files[file],generated,r.id+" unaffected by adding an article");
 const sections=[...generated.matchAll(/<section id="([^"]+)" class="essay-section">([\s\S]*?)<\/section>/g)];
 assert.deepEqual(sections.map(m=>m[1]),r.sections.map(s=>s.id));
 const refs=json("content/articles/"+r.id+"/references.json");
 stats.articles++;stats.chapters+=sections.length;
 for(const m of sections){
  stats.paragraphs+=(m[2].match(/<p>/g)||[]).length;
  stats.figures+=(m[2].match(/<figure\b/g)||[]).length;
  const list=m[2].match(/<div class="references"><h3>Sources &amp; further reading<\/h3><ul>([\s\S]*?)<\/ul><\/div>/);
  const items=list?[...list[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map(x=>{const a=x[1].match(/^<a href="([^"]+)">([\s\S]*?)<\/a>$/);return {label:decodeEntities(a?a[2]:x[1]),url:a?decodeEntities(a[1]):null}}):[];
  assert.deepEqual(items,refs[m[1]]||[],r.id+"#"+m[1]+" references");
  stats.references+=items.length;stats.linkedReferences+=items.filter(x=>x.url).length;stats.referenceSections+=list?1:0;
 }
 const info=json("content/articles/"+r.id+"/presentation.json");
 assert.ok(generated.includes('<link rel="canonical" href="'+site.base_url+file+'">'));
 assert.ok(generated.includes("script-src 'none'"));
 assert.ok(!generated.includes("{{MIGRATED_SECTIONS}}"));
 const altered=q=>generate(site,tax,records,templates,x=>x==="content/articles/"+r.id+"/presentation.json"?JSON.stringify(q):rd(x),exists);
 assert.throws(()=>altered({...info,raw_html:"<script>bad</script>"}));
 const escaped=altered({...info,display_title:"<script>not executable</script>"}).files[file];
 assert.ok(escaped.includes("&lt;script&gt;not executable&lt;/script&gt;"));
 assert.ok(!escaped.includes("<script>not executable"));
}
assert.deepEqual(stats,{articles:3,chapters:24,paragraphs:75,figures:26,references:49,linkedReferences:43,referenceSections:19});
const assoc=html=>[...html.matchAll(/<section id="([^"]+)" class="essay-section topic-collection">([\s\S]*?)<\/section>/g)].flatMap(m=>[...m[2].matchAll(/href="([a-z0-9-]+\.html#[a-z0-9-]+)"/g)].map(n=>m[1]+":"+n[1])).sort();
const expected=imported.flatMap(r=>r.sections.flatMap(s=>s.topics.map(t=>t+":"+r.slug+".html#"+s.id))).sort();
assert.equal(expected.length,47);
assert.deepEqual(assoc(read("docs/topics.html")),expected);
assert.deepEqual(assoc(a.files["topics.html"]),expected);
assert.deepEqual(assoc(p.files["topics.html"]),[...expected,"science-mathematics:test-article.html#example"].sort());
const canonicalUrls=[...a.files["sitemap.xml"].matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]).sort();
assert.deepEqual(canonicalUrls,["","about.html","topics.html","articles.html","search.html","feeds.html","news.html",...imported.map(r=>r.slug+".html")].map(x=>site.base_url+x).sort());
console.log("D7/D8 migration integrity passed",JSON.stringify({...stats,topicAssociations:expected.length,canonicalUrls:canonicalUrls.length}));


for(const r of imported){const html=a.files[r.slug+".html"];assert.ok(/<header\b[^>]*>\s*<a class="skip"/.test(html));assert.ok(!html.includes('<aside class="references">'));for(const m of html.matchAll(/<div class="table-wrap"([^>]*)>/g))assert.ok(m[1].includes('tabindex="0"')&&m[1].includes('aria-label="'));}
console.log("Historical accessibility changes preserve content");
