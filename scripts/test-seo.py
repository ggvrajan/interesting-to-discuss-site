"""Independent sitemap and metadata audit on the actual generated files."""
from pathlib import Path
from html.parser import HTMLParser
import xml.etree.ElementTree as ET
import json
root = Path(__file__).resolve().parents[1]
preview = root / "build-preview"
base = json.loads((root / "content/site.json").read_text())["base_url"]
records = [json.loads(p.read_text()) for p in (root / "content/articles").glob("*/metadata.json")]
pub = {r["slug"]+".html": r for r in records if r["status"] == "published"}
pages = {"index.html", "about.html", "topics.html", "articles.html", "search.html", "feeds.html", "news.html", *pub}
class Metadata(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links, self.metas, self.title, self.in_title = [], [], "", False
    def handle_starttag(self, tag, attrs):
        if tag == "link": self.links.append(dict(attrs))
        if tag == "meta": self.metas.append(dict(attrs))
        if tag == "title": self.in_title = True
    def handle_endtag(self, tag):
        if tag == "title": self.in_title = False
    def handle_data(self, data):
        if self.in_title: self.title += data
ns = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
urls = ET.parse(preview / "sitemap.xml").getroot()
assert urls.tag == ns+"urlset"
expected = {base+("" if p == "index.html" else p): p for p in pages}
seen, titles = set(), set()
for node in urls:
    loc = node.findtext(ns+"loc")
    assert loc in expected and loc not in seen
    seen.add(loc)
    p = expected[loc]
    r = pub.get(p)
    assert node.findtext(ns+"lastmod") == ((r["updated_on"] or r["published_on"]) if r else None)
    parser = Metadata()
    parser.feed((preview / p).read_text())
    assert [x.get("href") for x in parser.links if x.get("rel") == "canonical"] == [loc]
    assert parser.title.strip() and parser.title not in titles
    titles.add(parser.title)
    assert any(x.get("name") == "description" and x.get("content") for x in parser.metas)
    assert [x.get("content") for x in parser.metas if x.get("property") == "og:url"] == [loc]
    assert any(x.get("name") == "robots" and "noindex" not in x.get("content","") for x in parser.metas)
    for field, key in [("published_on","article:published_time"),("updated_on","article:modified_time")]:
        assert [x.get("content") for x in parser.metas if x.get("property") == key] == ([r[field]] if r and r[field] else [])
assert seen == set(expected)
assert {p.name for p in preview.glob("*.html")} == pages | {"404.html"}
parser = Metadata()
parser.feed((preview / "404.html").read_text())
assert any(x.get("name") == "robots" and "noindex" in x.get("content","") for x in parser.metas)
assert "Sitemap: "+base+"sitemap.xml" in (preview/"robots.txt").read_text()
print(f"F5 independent SEO audit passed: {len(pages)} canonical pages, no invented lastmod dates")
