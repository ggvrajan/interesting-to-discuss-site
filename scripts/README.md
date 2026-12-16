# Stage C: preview generator

Requires Node.js 22 or newer. Install locked dependencies using `npm ci --ignore-scripts`. Run `node scripts/test.mjs` and `node scripts/build.mjs` from the repository root. The latter creates a new ignored build-preview/ directory and refuses to overwrite it. Preview with `python3 -m http.server 8000 --directory build-preview`. No change to docs/ or deployment settings is made. The preview uses production canonical URLs and must not be published on an unrelated host.

The generator reads the content catalogue, derives homepage cards, topic collections, sitemap and robots.txt, preserves legacy essay HTML unchanged, and generates new published Markdown articles using a shared article template. Only records marked published are emitted. Approved records still reside in a public repository: never store confidential drafts here. Metadata checks in this stage cover key invariants, not full JSON Schema conformance; full schema validation and CI are later stages. No automated deployment or scheduled agent has been enabled.

Markdown dialect: exact level-two section headings in metadata order; paragraphs, level-three headings, simple lists, bold/italic, inline code, HTTPS and local article links, and images under docs/assets/ with alt text. Raw HTML is escaped. Fenced code, ordinary Markdown pipe tables are not supported yet. Structured scientific tables, bar charts and flow diagrams are now supported through a standalone :::figure block containing JSON and terminated by :::. Preserve existing analytical figures by keeping legacy source pages byte-identical until migration. New article assets must be published-ready and placed in docs/assets/. Topic summaries now come from the taxonomy, so the generated topic page uses shorter descriptions than production. Existing pages are not replaced at this stage.

The synthetic test is in-memory only; it is not real research, is not deployed, and does not imply actual editorial approval. The current published Markdown records require verified-source and approval metadata; those fields are not independent fact checks. Stage E will add stronger checks. Stage F will add automated build/publication and RSS.

## D1/D2 scientific figures

See migration/README.md and editorial/scientific-figures.md. Figures are rendered from a restricted data model with escaped text and validated bar widths. Existing article content is staged in migration/ but not yet used by the live renderer. The tests check exact main-content reconstruction modulo apostrophe entity spelling. No browser scripts were added.

## D3a mathematics and early CI

Static KaTeX MathML is generated at build time. See editorial/mathematics.md. The workflow uses read-only permissions, pinned action commits, installation without lifecycle scripts, regression tests, preview generation and a dependency audit. It does not deploy. The first validation run passed and generated the committed lockfile; subsequent runs use npm ci only. Full schema and browser checks remain later milestones.

## D7/D8 migration completion

The shared presentation renderer now generates all migrated article shells from presentation.json and metadata. Tests check historical source blob hashes, full-page equivalence, exact chapter and topic mapping, references, sitemap and isolation from newly added articles. Current original docs/ files are migration baselines; preserve these fixtures independently before allowing revisions in production. GitHub Actions validates the entire suite; external source availability and browser visual tests are not part of this migration comparison.

## Stage E1 / historical baselines

Ajv 2020-12 and format validation run for every current article record before generation. Existing cross-record and editorial checks remain active. Historical migration regression inputs are frozen under migration/baseline/ so normal content edits no longer require modifying historical fixtures. Intentional design changes may require reviewed adjustments to the comparison policy. All normal catalogue records remain subject to schema and link checks. No publication is triggered by tests.

## Stage E2/E3 browser validation

After npm ci, run `npx --no-install playwright install chromium firefox webkit`, `npm run build`, and `npm run test:browser`. Linux runners may need `--with-deps`. The suite serves the preview locally and tests Chromium, Firefox and WebKit at 1440x900, 768x1024 and 390x844. It checks real DOM, images, layout overflow, keyboard skip navigation, browser errors and selected axe accessibility rules. Other axe findings are recorded for review, not treated as a WCAG certification. A synthetic math/figure page is served only from memory and never appears in build output. Chromium viewport screenshots and JSON results are archived for 14 days. External sites are blocked; historical external link availability is not tested. No deployment. The lockfile is committed and CI uses npm ci. Ubuntu 24.04 is pinned for browser compatibility; the initial Ubuntu 26.04 runner could not install the pinned Playwright browsers.

Browser origin fidelity: the first full run passed 69/72 tests. Chromium blocked the absolute 404 stylesheet under localhost CSP. The test harness now intercepts the production HTTPS origin and serves all requests from the local preview; service workers and external requests are blocked. The production CSP and files are untouched. The artifact action is pinned to a Node 24-based release. Accessibility findings by rule are also summarized in logs; non-gated findings remain visible for review.

## E2 accessibility remediation

Run #10 passed 72/72 browser cases but reported 110 axe occurrences across three rule categories. The generator now puts the skip link inside the header landmark, treats article references as ordinary grouped content, and names and makes scientific scroll regions keyboard-focusable. All axe violations from the configured WCAG and best-practice tags now fail CI. Historical comparison removes only the explicitly approved semantic changes; baseline files and original source hashes remain untouched. Production files remain unchanged. A passing audit is not accessibility certification.

Run #11 eliminated all three previous axe rule categories; all 63 existing-page cases passed, but the nine synthetic math cases exposed repeated region names (`landmark-unique`). Scientific tables and displayed equations now receive separate sequential accessible labels, including repeated table captions. Unit and browser tests check uniqueness. The full axe gate remains enabled. Await CI confirmation.

## E4 static-site security

Build-time source and asset validation and parsed DOM checks enforce the script-free policy. Allowed assets: WebP, PNG, JPEG, the reviewed favicon and existing site.css (no resource-loading CSS). Dependency audit runs before tests; weekly dependency monitoring and Dependabot are configured for the default branch after merge. No production changes.

## E5/E6 release safeguards

See editorial/PUBLICATION-AND-RECOVERY.md. Run `node scripts/test-release.mjs`. The release-plan commands prepare and verify an exact review proposal against a fixed production commit; they do not grant approval, copy to docs or deploy. rollback-preview reconstructs a known-good production tree into a new ignored directory. CI exercises the integrity tests; a full Git recovery rehearsal is still required.

Real-history rehearsal: after a clean build, run `node scripts/test-release-rehearsal.mjs` with full Git history. This compares the fixed original production commit, tests stale preview bytes and a wrong digest, checks every recovered blob and removes only its own ignored rehearsal directories. The test digest is not publication approval.

## F1 article library

The generator emits articles.html, a chronological library of published records only, with earlier undated imports separately listed, format, summary, chapter count and topic links. The homepage shows up to six recent/earlier records and links to the full library. Existing Series anchors and article URLs remain. The new page is included in sitemap, browser and release checks. Reserved slugs prevent collisions with library, future news and search pages. No client-side script, new dependency or production change.

## F2 static discovery

search.html is a public metadata/chapter index with five subject groups, twelve format groups and an alphabetical directory. Native browser Find searches the visible titles, summaries, tags, subject names and chapter headings, not all article bodies. Navigation links act as pre-generated browse filters, not interactive multi-filter controls. All output is derived from published records only, with no script, form, external search or tracking. Full-text interactive search would require a separately reviewed change to the runtime policy. Historical content comparisons allow only the additional navigation link. New canonical page and links are validated by existing tests.

## F3 RSS subscriptions

Eight deterministic RSS 2.0 feeds: all publications, news/research updates, examination updates and five subjects. Undated historical entries omit pubDate; no fabricated dates. Published-only metadata, stable canonical GUIDs, escaped descriptions, and empty feeds allowed. feeds.html is the human-readable directory; normal pages advertise the all-publications feed through an alternate link. Python standard-library XML validation checks actual preview files against catalogue metadata. Release and rollback allowlists recognize only the eight named feeds. No new npm dependencies or runtime scripts. Feeds become available after reviewed deployment.

## F4–F6 consolidated publishing infrastructure

News, research and examination updates have separate sections, with published-only routing and honest empty states. Article date meta tags and sitemap lastmod use recorded dates only. Independent Python SEO audit checks canonical URL, Open Graph URL, unique titles, descriptions, indexability, dates and sitemap membership. Successful pushes to development/cms prepare a review-only release artifact against the fetched main commit, including complete preview files and SHA-256 proposal. No copy into docs, approval, merge or deployment is performed. Review artifacts expire after 14 days.

## G/H private research intake

`node scripts/check-draft.mjs /private/path/draft.json` accepts the draft packet in editorial/draft-template.json, rejects files inside the public repo, validates evidence fields and renders in memory using a synthetic approval projection that is never persisted. Tests cover rejection of real approval fields, duplicate slugs, unresolved evidence, invalid Markdown, and unpublished draft isolation. This is not factual verification or approval. See editorial/AGENT-WORKFLOW.md.
