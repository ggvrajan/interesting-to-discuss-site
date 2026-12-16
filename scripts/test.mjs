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
