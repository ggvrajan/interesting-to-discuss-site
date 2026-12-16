"""Independently parse generated RSS using Python's standard XML library."""
import json
from pathlib import Path
import xml.etree.ElementTree as ET
from email.utils import formatdate
from datetime import datetime, timezone
import html

root = Path(__file__).resolve().parents[1]
preview = root / "build-preview"
site = json.loads((root / "content/site.json").read_text())
topics = json.loads((root / "content/topics.json").read_text())["topics"]
records = [json.loads(p.read_text()) for p in (root / "content/articles").glob("*/metadata.json")]
published = [r for r in records if r["status"] == "published"]
expected = {"rss.xml": published,
            "rss-news.xml": [r for r in published if r["format"] in ("news", "research-update")],
            "rss-examinations.xml": [r for r in published if r["format"] == "examination-update"]}
for t in topics:
    expected[f"rss-{t['id']}.xml"] = [r for r in published if t["id"] in r["topics"]]
assert {p.name for p in preview.glob("rss*.xml")} == set(expected)
def rfc_date(value):
    return formatdate(datetime.fromisoformat(value).replace(tzinfo=timezone.utc).timestamp(), usegmt=True)
for file, group in expected.items():
    xml = ET.parse(preview / file).getroot()
    assert xml.tag == "rss" and xml.attrib == {"version": "2.0"}
    channel = xml.find("channel")
    assert channel is not None
    assert all(channel.findtext(key) for key in ("title", "link", "description", "language"))
    self_link = channel.find("{http://www.w3.org/2005/Atom}link")
    assert self_link is not None and self_link.get("href") == site["base_url"] + file
    items = channel.findall("item")
    by_url = {site["base_url"] + r["slug"] + ".html": r for r in group}
    assert len(items) == len(by_url)
    seen = set()
    dates = []
    for item in items:
        url = item.findtext("link")
        assert url in by_url and url not in seen
        seen.add(url)
        r = by_url[url]
        assert item.findtext("title") == r["title"]
        assert html.unescape(item.findtext("description")) == r["summary"]
        guid = item.find("guid")
        assert guid.text == url and guid.get("isPermaLink") == "true"
        assert item.findtext("pubDate") == (rfc_date(r["published_on"]) if r["published_on"] else None)
        assert [x.text for x in item.findall("category")] == [next(t["label"] for t in topics if t["id"] == tid) for tid in r["topics"]]
        if r["published_on"]:
            dates.append(r["published_on"])
    assert dates == sorted(dates, reverse=True)
    versions = [d for r in group for d in (r["published_on"], r["updated_on"]) if d]
    assert channel.findtext("lastBuildDate") == (rfc_date(max(versions)) if versions else None)
print(f"F3 independent XML validation passed: {len(expected)} RSS feeds")
