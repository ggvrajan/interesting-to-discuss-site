import {checkDraft} from "./draft.mjs";
import {CSP,validatePageSource} from "./security.mjs";
import {validateAssets} from "./asset-security.mjs";
import os from "node:os";
import {accessiblePage} from "./accessibility.mjs";
import {renderMath} from "./math.mjs";
import {renderFigure} from "./figures.mjs";
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createArticleValidator} from './schema.mjs';
import {generate} from './generator.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');const json=p=>JSON.parse(read(p));
const site=json('content/site.json'),tax=json('content/topics.json').topics;
const records=fs.readdirSync(path.join(root,'content/articles'),{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>json('content/articles/'+x.name+'/metadata.json'));
const validateArticle=createArticleValidator(json("schemas/article-v1.json"));
for(const r of records)validateArticle(r);
const templates={home:read('templates/home.html'),topics:read('templates/topics.html'),article:read('templates/article.html')};
const exists=p=>fs.existsSync(path.join(root,'docs',p));
const run=()=>generate(site,tax,records,templates,read,exists);const a=run();assert.deepEqual(a,run());
for(const r of records.filter(r=>r.source.format==='legacy-html'))assert.equal(a.files[r.slug+'.html'],accessiblePage(read(r.source.path).replace('<nav aria-label="Main navigation">','<nav aria-label="Main navigation"><a href="articles.html">Articles</a><a href="search.html">Find</a><a href="news.html">News</a>').replace("</head>",'<link rel="alternate" type="application/rss+xml" title="Interesting to discuss — All publications" href="https://interestingtodiscuss.com/rss.xml"></head>').replace('<footer class="shell footer">','<footer class="shell footer"><a href="feeds.html">RSS subscriptions</a>')));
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
const body="## Example\n\nA **bold** sentence with <script>alert(1)</script> and [source](https://example.com).\n\n- One\n- Two";const rd=b=>p=>p===sample.source.path?b:read(p);
const add=(r,b=body)=>{validateArticle(r);return generate(site,tax,[...records,r],templates,rd(b),exists);};
const p=add(sample);assert.ok(p.files['test-article.html'].includes('&lt;script&gt;'));assert.ok(p.files['topics.html'].includes('test-article.html#example'));assert.ok(p.files['sitemap.xml'].includes('test-article.html'));
const approved=add({...sample,status:'approved'});assert.ok(!approved.files['test-article.html']);assert.ok(!approved.files['sitemap.xml'].includes('test-article'));
assert.throws(()=>add(sample,'## Example\n\n[bad](javascript:evil)'));
assert.throws(()=>add(sample,'## Other\n\nContent'));
assert.throws(()=>add({...sample,editorial:{...sample.editorial,source_review:'pending'}}));
assert.throws(()=>add({...sample,id:'jee',slug:'jee',url_path:'/jee.html'}));
assert.throws(()=>add(sample,'## Example\n\n![x](assets/missing.png)'));
assert.throws(()=>add(sample,'## Example\n\n[bad](jee.html#not-real)'));
console.log('Stage C tests passed',a.stats);

const figureTests = [
 {type:"bar",title:"Example",unit:"Units",caption:"Illustrative",rows:[{label:"A",value:"2",width_percent:50},{label:"B",value:"4",width_percent:100}]},
 {type:"flow",title:"Example",caption:"Illustrative",steps:[{label:"Input",detail:"Data"},{label:"Output",detail:"Result"}]},
 {type:"table",caption:"Illustrative",columns:["Item","Value"],rows:[["A","2"],["B","4"]]}
];
const scientificBody="## Example\n\nIllustrative scientific data.\n\n"+figureTests.map(f=>":::figure\n"+JSON.stringify(f)+"\n:::").join("\n\n");
const sci=add(sample,scientificBody).files['test-article.html'];
assert.equal((sci.match(/<figure class="data-figure">/g)||[]).length,3);
assert.ok(sci.includes('<th scope="col">Value</th>'));
assert.ok(sci.includes('style="width:50%"'));
assert.ok(sci.includes('class="flow-arrow"'));
assert.throws(()=>add(sample,"## Example\n\n:::figure\n{}"));
assert.throws(()=>add(sample,"## Example\n\n:::figure\n"+JSON.stringify({...figureTests[0],rows:[{label:"A",value:"2",width_percent:101}]})+"\n:::"));
assert.throws(()=>add(sample,"## Example\n\n:::figure\n"+JSON.stringify({...figureTests[2],rows:[["A"]]})+"\n:::"));
assert.throws(()=>add(sample,"## Example\n\n:::figure\n"+JSON.stringify({...figureTests[1],html:"<script>bad</script>"})+"\n:::"));
const newsRef={title:"Synthetic notice",publisher:"Example institution",url:"https://example.com/notice",published_on:"2026-12-15",checked_on:"2026-12-16"};
const news={...sample,format:"news",references:[newsRef],editorial:{...sample.editorial,verification_method:"sources"}};
assert.ok(add(news).files['test-article.html'].includes('Synthetic notice'));
assert.throws(()=>add({...news,references:[]}));
assert.throws(()=>add({...news,references:[{...newsRef,url:"javascript:bad"}]}));
assert.throws(()=>add({...news,format:"examination-update",references:[]}));
const solved={...sample,format:"solved-problem",references:[],editorial:{...sample.editorial,verification_method:"calculation",source_review:"not-required",calculation_checked:true}};
assert.ok(add(solved).files['test-article.html']);
assert.throws(()=>add({...solved,editorial:{...solved.editorial,calculation_checked:false}}));
assert.throws(()=>add({...news,editorial:{...news.editorial,source_review:"not-required"}}));
const corrected={...news,updated_on:"2026-12-17",corrections:[{date:"2026-12-17",note:"Synthetic correction"}]};
assert.ok(add(corrected).files['test-article.html'].includes('Synthetic correction'));
assert.throws(()=>add({...corrected,corrections:[{date:"2026-12-18",note:"Future correction"}]}));
console.log("Content format, source and correction tests passed");

const mathBody="## Example\n\nThe expression \\(x^2+\\frac{1}{2}\\) is inline. A price of $50 stays ordinary text.\n\n\\[\n\\begin{aligned}\ndU&=T\\,dS-P\\,dV\\\\\ndH&=T\\,dS+V\\,dP\n\\end{aligned}\n\\]\n\n\\[\\begin{pmatrix}1&0\\\\0&1\\end{pmatrix}\\]";
const mathPage=add(sample,mathBody).files["test-article.html"];
assert.equal((mathPage.match(/<math(?:\s|>)/g)||[]).length,3);
assert.ok(mathPage.includes("<mfrac"));
assert.ok(mathPage.includes("<mtable"));
assert.ok(mathPage.includes("$50"));
assert.ok(!mathPage.includes("<script"));
for(const invalid of ["## Example\n\\(x^","## Example\n\\[\nx^2","## Example\n\\(\\frac{1}\\)","## Example\n\\(\\href{https://example.com}{x}\\)","## Example\n\\(\\gdef\\x{bad}\\x\\)"])assert.throws(()=>add(sample,invalid));
assert.equal(renderMath("x^2"),renderMath("x^2"));
console.log("D3a math rendering tests passed");

validateArticle(sample);
for(const invalid of [{...sample,title:1},{...sample,extra:true},{...sample,published_on:"2026-02-30"},{...sample,sections:[]},{...sample,media:{...sample.media,video_url:"not-a-uri"}},{...sample,editorial:{...sample.editorial,review_status:"pending"}},{...sample,topics:["science-mathematics","science-mathematics"]}]){
 assert.throws(()=>validateArticle(invalid),/Article schema validation failed/);
}
console.log("E1 complete article schema validation passed");

for(const r of records.filter(r=>r.source.format==="migrated-markdown")){
 const file=r.slug+".html";
 assert.equal(p.files[file],a.files[file],r.id+" unaffected by synthetic addition");
}
console.log("Current catalogue isolation passed");

assert.ok(mathPage.includes('class="math-display" role="region" tabindex="0" aria-label="Displayed equation 1"'));
assert.ok(sci.includes('class="table-wrap" role="region" tabindex="0" aria-label="Scientific table 1: Illustrative"'));
assert.ok(!news || !add(news).files["test-article.html"].includes('<aside class="references">'));

assert.ok(mathPage.includes('aria-label="Displayed equation 2"'));
const repeated='<div class="table-wrap"><table><caption>Same &amp; caption</caption></table></div>'.repeat(2)+'<div class="math-display" style="overflow-x:auto"></div>'.repeat(2);
const named=accessiblePage(repeated);
assert.deepEqual([...named.matchAll(/aria-label="([^"]+)"/g)].map(m=>m[1]),["Scientific table 1: Same &amp; caption","Scientific table 2: Same &amp; caption","Displayed equation 1","Displayed equation 2"]);
assert.equal(accessiblePage(repeated),named);
assert.equal(accessiblePage(named),named);
console.log("Unique scientific landmark names verified");

for(const [file,html] of Object.entries(a.files))if(file.endsWith(".html"))validatePageSource(html,file);
validatePageSource(mathPage,"math fixture");validatePageSource(sci,"figure fixture");
const safe='<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="'+CSP+'"></head><body><p>Safe &lt;script&gt;</p></body></html>';
assert.ok(validatePageSource(safe,"safe fixture"));
for(const bad of [
 safe.replace("script-src 'none'","script-src 'self'"),
 safe.replace("</head>",'<meta http-equiv="refresh" content="1;url=https://example.com"></head>'),
 safe.replace("</body>",'<script>bad</script></body>'),
 safe.replace("</body>",'<iframe src="https://example.com"></iframe></body>'),
 safe.replace("</body>",'<img src="assets/a.png" onerror="bad"></body>'),
 safe.replace("</body>",'<a href="javascript:bad">Bad</a></body>'),
 safe.replace("</body>",'<form action="/bad"></form></body>'),
 safe.replace("</body>",'<p style="background:url(https://example.com)">Bad</p></body>')
])assert.throws(()=>validatePageSource(bad,"unsafe fixture"),/Static security policy/);
assert.ok(validateAssets(path.join(root,"docs/assets"))>=4);
const temp=fs.mkdtempSync(path.join(os.tmpdir(),"cms-assets-"));
try{
 for(const [name,bytes] of [["bad.js","bad"],["bad.webp","not a webp"],["bad.svg","<svg/>"],["site.css","@import 'https://example.com';"]]){
  const p=path.join(temp,name);fs.writeFileSync(p,bytes);assert.throws(()=>validateAssets(temp),/Asset security policy/);fs.unlinkSync(p);
 }
 fs.symlinkSync(path.join(root,"docs/assets/channel-logo.webp"),path.join(temp,"link.webp"));
 assert.throws(()=>validateAssets(temp),/Asset security policy/);
}finally{fs.rmSync(temp,{recursive:true,force:true});}
console.log("E4 static security and unsafe asset regression tests passed");

const libraryPage=a.files["articles.html"],newLibrary=p.files["articles.html"];
assert.ok(libraryPage.includes("<h1>All articles</h1>"));
assert.ok(libraryPage.includes('rel="canonical" href="'+site.base_url+'articles.html"'));
assert.ok(libraryPage.includes("Publication date not recorded"));
assert.ok(newLibrary.includes("Test &lt;article&gt;"));
assert.ok(newLibrary.includes('<time datetime="2026-12-16">2026-12-16</time>'));
assert.ok(newLibrary.indexOf("test-article.html")<newLibrary.indexOf("jee.html"));
assert.ok(!approved.files["articles.html"].includes("test-article.html"));
for(const r of records.filter(r=>r.status==="published"))assert.equal([...libraryPage.matchAll(new RegExp('<h3><a href="'+r.slug+'\\.html"','g'))].length,1);
for(const id of ["articles","news","search","feeds"])assert.throws(()=>add({...sample,id,slug:id,url_path:"/"+id+".html",source:{format:"markdown",path:"content/articles/"+id+"/article.md"}}),/Invalid or duplicate article ID/);
assert.ok(a.files["sitemap.xml"].includes(site.base_url+"articles.html"));
assert.ok(a.files["index.html"].includes('href="articles.html"'));
assert.ok(a.files["about.html"].includes('href="articles.html"'));
validatePageSource(newLibrary,"synthetic library");
console.log("F1 article catalogue tests passed: published-only, deterministic ordering, date integrity, escaping and navigation");

const discovery=a.files["search.html"],newDiscovery=p.files["search.html"];
assert.ok(discovery.includes("<h1>Find articles</h1>"));
assert.ok(discovery.includes("not the full text"));
assert.ok(discovery.includes('href="#subject-science-mathematics"'));
assert.equal((discovery.match(/id="subject-[a-z-]+"/g)||[]).length,tax.length);
assert.equal((discovery.match(/id="format-[a-z-]+"/g)||[]).length,12);
for(const r of records.filter(r=>r.status==="published")){
 assert.ok(discovery.includes('id="entry-'+r.id+'"'));
 for(const s of r.sections)assert.ok(discovery.includes('href="'+r.slug+'.html#'+s.id+'"'));
}
assert.ok(newDiscovery.includes('id="entry-test-article"'));
assert.ok(newDiscovery.includes("Test &lt;article&gt;"));
assert.ok(newDiscovery.includes('href="test-article.html#example"'));
assert.ok(!approved.files["search.html"].includes("test-article.html"));
const tagged=add({...sample,tags:["linear-algebra","quantum-mechanics"]}).files["search.html"];
assert.ok(tagged.includes("linear algebra · quantum mechanics"));
assert.ok(a.files["sitemap.xml"].includes(site.base_url+"search.html"));
assert.ok(a.files["articles.html"].includes('href="search.html"'));
validatePageSource(discovery,"discovery index");validatePageSource(tagged,"tagged discovery fixture");
console.log("F2 static discovery tests passed: subject and format groupings, chapter links, keywords and published-only index");

const rssNames=Object.keys(a.files).filter(x=>/^rss(?:-.*)?\.xml$/.test(x));
assert.equal(rssNames.length,8);
assert.equal((a.files["rss.xml"].match(/<item>/g)||[]).length,records.filter(r=>r.status==="published").length);
assert.ok(p.files["rss.xml"].includes("<title>Test &lt;article&gt;</title>"));
assert.ok(p.files["rss.xml"].includes("<description>Example &amp;amp; test</description>"));
assert.ok(p.files["rss.xml"].includes("<pubDate>Wed, 16 Dec 2026 00:00:00 GMT</pubDate>"));
assert.ok(p.files["rss-science-mathematics.xml"].includes("test-article.html"));
assert.ok(!p.files["rss-education.xml"].includes("test-article.html"));
assert.ok(!approved.files["rss.xml"].includes("test-article.html"));
assert.ok(add(news).files["rss-news.xml"].includes("test-article.html"));
assert.ok(add({...news,format:"examination-update"}).files["rss-examinations.xml"].includes("test-article.html"));
assert.ok(a.files["feeds.html"].includes('href="rss.xml"'));
assert.ok(a.files["index.html"].includes('type="application/rss+xml"'));
assert.ok(a.files["sitemap.xml"].includes(site.base_url+"feeds.html"));
assert.ok(!a.files["sitemap.xml"].includes("rss.xml"));
assert.throws(()=>add({...sample,title:"Bad\u0001XML"}),/Invalid XML character/);
console.log("F3 RSS tests passed: eight feeds, published-only routing, real dates, stable GUIDs and safe escaping");

const updates=a.files["news.html"];
assert.ok(updates.includes("<h1>News and updates</h1>"));
assert.equal((updates.match(/No published updates in this category yet\./g)||[]).length,3);
assert.ok(!updates.includes("jee.html"));
assert.ok(!p.files["news.html"].includes("test-article.html"));
for(const format of ["news","research-update","examination-update"]){
 const x=add({...news,format});
 assert.ok(x.files["news.html"].includes("test-article.html"));
 assert.ok(!add({...news,format,status:"approved"}).files["news.html"].includes("test-article.html"));
}
assert.ok(p.files["test-article.html"].includes('<meta property="article:published_time" content="2026-12-16">'));
assert.ok(add(corrected).files["test-article.html"].includes('<meta property="article:modified_time" content="2026-12-17">'));
assert.ok(p.files["sitemap.xml"].includes('<loc>'+site.base_url+'test-article.html</loc><lastmod>2026-12-16</lastmod>'));
assert.ok(add(corrected).files["sitemap.xml"].includes('<loc>'+site.base_url+'test-article.html</loc><lastmod>2026-12-17</lastmod>'));
assert.ok(!a.files["sitemap.xml"].includes("<lastmod>"));
assert.ok(a.files["sitemap.xml"].includes(site.base_url+"news.html"));
assert.ok(a.files["index.html"].includes('href="news.html"'));
assert.ok(!a.files["jee.html"].includes("article:published_time"));
validatePageSource(updates,"updates page");
console.log("F4/F5 news and SEO tests passed: verified-format routing, unpublished exclusion, canonical sitemap and genuine metadata dates");

const candidate={version:1,prepared_on:"2026-12-16",article:{id:sample.id,title:sample.title,summary:sample.summary,format:sample.format,primary_topic:sample.primary_topic,topics:sample.topics,tags:sample.tags,sections:sample.sections,video_url:null,references:[]},body:"## Example\n\nA self-contained explanation.",verification:{method:"established-knowledge",source_review:"not-required",calculation_checked:false,notes:"Synthetic validation fixture.",limitations:"Not a real article."},rights_note:"Synthetic original test text."};
const draftEnv={site,taxonomy:tax,records,templates,read,assetExists:exists,validateArticle,generate};
const result=checkDraft(candidate,draftEnv);
assert.equal(result.status,"technically-valid-draft");
assert.equal(result.publication,"not-published");
assert.ok(!Object.hasOwn(result,"metadata"));
assert.throws(()=>checkDraft({...candidate,article:{...candidate.article,status:"published"}},draftEnv),/must not carry approval/);
assert.throws(()=>checkDraft({...candidate,article:{...candidate.article,id:"jee"}},draftEnv),/already exists/);
assert.throws(()=>checkDraft({...candidate,article:{...candidate.article,format:"news"}},draftEnv),/Article schema validation failed|source-backed update/);
assert.throws(()=>checkDraft({...candidate,body:"## Incorrect heading\n\nText."},draftEnv),/headings/);
assert.throws(()=>checkDraft({...candidate,verification:{...candidate.verification,source_review:"pending"}},draftEnv),/unresolved/);
assert.ok(!a.files["test-article.html"]);
console.log("G/H private draft checks passed: no approval fields, no public write, valid renderer projection, duplicate and unresolved evidence rejection");
