# Stage C: preview generator

Requires Node.js 22 or newer. Use `npm ci --ignore-scripts` after the lock is committed; until then use `npm install --ignore-scripts`. Run `node scripts/test.mjs` and `node scripts/build.mjs` from the repository root. The latter creates a new ignored build-preview/ directory and refuses to overwrite it. Preview with `python3 -m http.server 8000 --directory build-preview`. No change to docs/ or deployment settings is made. The preview uses production canonical URLs and must not be published on an unrelated host.

The generator reads the content catalogue, derives homepage cards, topic collections, sitemap and robots.txt, preserves legacy essay HTML unchanged, and generates new published Markdown articles using a shared article template. Only records marked published are emitted. Approved records still reside in a public repository: never store confidential drafts here. Metadata checks in this stage cover key invariants, not full JSON Schema conformance; full schema validation and CI are later stages. No automated deployment or scheduled agent has been enabled.

Markdown dialect: exact level-two section headings in metadata order; paragraphs, level-three headings, simple lists, bold/italic, inline code, HTTPS and local article links, and images under docs/assets/ with alt text. Raw HTML is escaped. Fenced code, ordinary Markdown pipe tables are not supported yet. Structured scientific tables, bar charts and flow diagrams are now supported through a standalone :::figure block containing JSON and terminated by :::. Preserve existing analytical figures by keeping legacy source pages byte-identical until migration. New article assets must be published-ready and placed in docs/assets/. Topic summaries now come from the taxonomy, so the generated topic page uses shorter descriptions than production. Existing pages are not replaced at this stage.

The synthetic test is in-memory only; it is not real research, is not deployed, and does not imply actual editorial approval. The current published Markdown records require verified-source and approval metadata; those fields are not independent fact checks. Stage E will add stronger checks. Stage F will add automated build/publication and RSS.

## D1/D2 scientific figures

See migration/README.md and editorial/scientific-figures.md. Figures are rendered from a restricted data model with escaped text and validated bar widths. Existing article content is staged in migration/ but not yet used by the live renderer. The tests check exact main-content reconstruction modulo apostrophe entity spelling. No browser scripts were added.

## D3a mathematics and early CI

Static KaTeX MathML is generated at build time. See editorial/mathematics.md. The workflow uses read-only permissions, pinned action commits, installation without lifecycle scripts, regression tests, preview generation and a dependency audit. It does not deploy. The first run bootstraps a lockfile if absent; commit it separately. Full schema and browser checks remain later milestones.
