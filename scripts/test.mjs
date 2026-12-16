import {createHash} from "node:crypto";
import {renderMath} from "./math.mjs";
import {renderFigure} from "./figures.mjs";
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {generate} from './generator.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');const json=p=>JSON.parse(read(p));
const site=json('content/site.json'),tax=json('content/topics.json').topics;
const records=fs.readdirSync(path.join(root,'content/articles'),{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>json('content/articles/'+x.name+'/metadata.json'));
const templates={home:read('templates/home.html'),topics:read('templates/topics.html'),article:read('templates/article.html')};
const exists=p=>fs.existsSync(path.join(root,'docs',p));
const run=()=>generate(site,tax,records,templates,read,exists);const a=run();assert.deepEqual(a,run());
for(const r of records.filter(r=>r.source.format==='legacy-html'))assert.equal(a.files[r.slug+'.html'],read(r.source.path));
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
const add=(r,b=body)=>generate(site,tax,[...records,r],templates,rd(b),exists);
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
const canon=s=>s.replace(/&#39;|&#x27;|&apos;/g,"'");
for(const id of ["jee","gold","middle-class"]){
 const pack=json("migration/"+id+"/content.json"),figs=json("migration/"+id+"/figures.json");
 const restored=pack.main_layout.replace(/\{\{SECTION:([a-z0-9-]+)\}\}/g,(_,s)=>pack.sections.find(x=>x.id===s).fragment.replace(/\{\{FIGURE:([a-z0-9-]+)\}\}/g,(_,f)=>renderFigure(figs[f])));
 const original=read("docs/"+id+".html").match(/<main id="main" class="shell">([\s\S]*?)<\/main>/)[1];
 assert.equal(canon(restored),canon(original),id+" main content roundtrip");
}
console.log("D1/D2 scientific figure and extraction tests passed");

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

for(const r of records.filter(r=>r.source.format==="migrated-markdown")){
 const original=read("docs/"+r.slug+".html");
 assert.equal(canon(a.files[r.slug+".html"]).replace(/&amp;/g,"&"),canon(original).replace(/&amp;/g,"&"),r.id+" complete migrated page");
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
 assert.equal(canonicalPage(generated),canonicalPage(original),r.id+" full-page equivalence");
 assert.equal(p.files[file],generated,r.id+" unaffected by adding an article");
 const sections=[...generated.matchAll(/<section id="([^"]+)" class="essay-section">([\s\S]*?)<\/section>/g)];
 assert.deepEqual(sections.map(m=>m[1]),r.sections.map(s=>s.id));
 const refs=json("content/articles/"+r.id+"/references.json");
 stats.articles++;stats.chapters+=sections.length;
 for(const m of sections){
  stats.paragraphs+=(m[2].match(/<p>/g)||[]).length;
  stats.figures+=(m[2].match(/<figure\b/g)||[]).length;
  const list=m[2].match(/<aside class="references"><h3>Sources &amp; further reading<\/h3><ul>([\s\S]*?)<\/ul><\/aside>/);
  const items=list?[...list[1].matchAll(/<li>([\s\S]*?)<\/li>/g)].map(x=>{const a=x[1].match(/^<a href="([^"]+)">([\s\S]*?)<\/a>$/);return {label:decodeEntities(a?a[2]:x[1]),url:a?decodeEntities(a[1]):null}}):[];
  assert.deepEqual(items,refs[m[1]]||[],r.id+"#"+m[1]+" references");
  stats.references+=items.length;stats.linkedReferences+=items.filter(x=>x.url).length;stats.referenceSections+=list?1:0;
 }
 const info=json("content/articles/"+r.id+"/presentation.json");
 assert.ok(generated.includes('<link rel="canonical" href="'+site.base_url+file+'">'));
 assert.ok(generated.includes("script-src 'none'"));
 assert.ok(!generated.includes("{{MIGRATED_SECTIONS}}"));
 const altered=q=>generate(site,tax,records,templates,x=>x==="content/articles/"+r.id+"/presentation.json"?JSON.stringify(q):read(x),exists);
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
assert.deepEqual(canonicalUrls,["","about.html","topics.html",...imported.map(r=>r.slug+".html")].map(x=>site.base_url+x).sort());
console.log("D7/D8 migration integrity passed",JSON.stringify({...stats,topicAssociations:expected.length,canonicalUrls:canonicalUrls.length}));
