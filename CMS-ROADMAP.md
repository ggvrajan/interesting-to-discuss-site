# CMS migration roadmap

Production remains `main` → GitHub Pages `/docs`. Development is on `development/cms`. Preserve the custom domain, CNAME, HTTPS, current security policy and all existing URLs.

- A/B: catalogue, taxonomy, schema and public-content contract.
- C: deterministic generator and validation (including schema and link checks).
- D: migrate three legacy essays, 24 sections and 26 figures; verify output equivalence and all 47 topic-section associations.
- E/F: tests, reproducible build, automated listings, sitemap and RSS; keep build output checked before merging; no privileged execution of untrusted contributions.
- G/H: editorial standards and supervised research agent.
- I: pilot new publication, review, then merge via a pull request.

No change to production is made by this initial catalogue. New source files outside docs are public because the repository is public. Keep private drafts out of GitHub, even on development branches.
