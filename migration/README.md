# D1/D2 migration staging

Each legacy article has content.json with extracted main-content layout and section HTML fragments, and figures.json with separately editable structured visuals. The original SHA is recorded. Existing metadata source paths and docs/ remain unchanged. Section HTML is an intermediate lossless representation, not raw HTML support for newly authored articles.

Figure and main-content reconstruction matches the original except for equivalent apostrophe entity spelling. Text, references, captions, display values, proportions and anchor order are preserved. This is not independent scientific verification. Original display values and bar widths are retained separately; future original figures require scientifically reviewed scaling and source context.

Inventory: 24 chapters, 26 figures (8 bar charts, 6 tables, 12 flow diagrams), 19 reference blocks. Mathematical typesetting and individual migration activation remain subsequent stages.

D4: JEE is activated in the preview generator using content/articles/jee/article.md, figures.json and references.json. A per-article legacy presentation shell preserves the original introduction and design; it contains no chapter prose. The entire generated page matches the original modulo equivalent apostrophe and ampersand entity encoding. The original docs/ remains unchanged. Later migration stages will reuse this mechanism and consider shared shell consolidation.

D5/D6: gold and middle-class migrated using the same format as JEE. The full-page comparison (equivalent apostrophe and ampersand encoding only) covers all three articles. No new source checking or publication has occurred. Production remains unchanged.

## D7/D8 final migration review

Three historical article shells consolidated into one common page template and one imported-essay body template; individual display and SEO text now lives in presentation.json. Regression tests compare all three full generated pages with original Git blob hashes, 24 anchors, 75 paragraphs, 26 visuals, 19 reference sections, 49 reference entries (43 linked), all 47 original topic-chapter mappings, and six canonical sitemap URLs. Synthetic additions must leave migrated pages unchanged. Existing sources are retained, not freshly verified or tested for external availability. No deployment takes place. Browser visual checks, full schema validation and publication controls remain Stage E/F tasks.
