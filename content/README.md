# Content catalogue — stage A/B

This is the first step toward a file-based CMS. It does not change the live website or run a build. Existing published HTML remains the authoritative body until Stage D migration.

## Layout

- `site.json`: site-wide configuration and URL policy.
- `topics.json`: stable topic IDs and display labels.
- `articles/<id>/metadata.json`: one record per publication.
- `articles/<id>/article.md`: future source body; not yet present for legacy essays.
- `../schemas/article-v1.json`: JSON Schema for public article metadata.
- `../editorial/article-template.md`: suggested Markdown structure.
- `../editorial/metadata-template.json`: example, not part of the catalogue.

## Contract for future generator

Each ID and slug must be unique; ID is stable, and slug/URL must not change after publication without a deliberate redirect plan. For now use `id == slug` and `url_path == /<slug>.html`. Primary topic must appear in topics. Section IDs are unique within an article; each section topic must appear in the article topics, and the union of section topics must equal the article topics. Preserve legacy anchors exactly. Tags are optional, lower-case hyphenated IDs. The source path must match the article ID and format, and exist before building. Dates use ISO YYYY-MM-DD; null dates on imported legacy records mean unknown, not today. New Markdown publications require verification appropriate to the format, explicit editorial approval and publication date; the generator should only emit records marked published. An approved record is not published until a deliberate publication decision. An approved date and publication date must be checked for sensible ordering. No unpublished confidential materials are permitted on any branch of this public repository.

The existing three records reproduce the current topic assignments, chapter anchors and figure counts. Legacy-import is a migration marker, not a claim of independent editorial or source verification. A null video URL means the exact episode link has not been verified. The channel URL remains available.

Future stages: implement deterministic rendering and validation, migrate the legacy bodies while preserving all URLs and figures, generate listings, sitemap and RSS, then introduce supervised publishing. No workflow or agent is active yet.

D1/D2: migration/ holds extracted intermediate content and separately structured figures. Legacy metadata remains unchanged until individual activation. New Markdown articles can use the structured scientific figure blocks documented in editorial/scientific-figures.md.

D3b/D3c: formats now distinguish news, explainers, examination updates/analysis, solved problems, data analysis and historical discussions from subject topics. Optional structured references and corrections appear in generated Markdown article pages. See editorial/policy.md.

D4: JEE uses migrated-markdown. Its source body is article.md, figures and chapter references are structured JSON, and presentation.html preserves the historical introduction, navigation and page shell during migration. No article chapter prose is stored in that shell. The original docs/ page remains a comparison baseline. The legacy-import editorial marker and unknown dates are deliberately preserved. This is not new source verification or a new publication.

D5/D6: gold and middle-class now also use migrated-markdown with independent figure and chapter-reference JSON files. All three existing essays are rendered from separated content in the preview generator; original docs/ files are retained as baselines. Legacy dates and source review status remain unchanged.

D7/D8: all imported essays now share templates/article.html and templates/imported-essay-body.html. Each article has presentation.json for historical display title, SEO title/description, eyebrow and lead. Navigation derives from catalogue metadata. The individual presentation.html files have been removed. Current regression tests preserve original docs/ as the historical baseline; before publication automation changes docs/, retain immutable baseline fixtures or git-object comparisons and distinguish migration regressions from intentional revisions.
