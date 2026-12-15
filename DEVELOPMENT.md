# Website foundation

The public website is served from `docs/`. This is a dependency-free static site with relative internal links, so it works on a GitHub Pages project URL or custom domain.

## Deployment

In repository Settings → Pages, select Deploy from a branch → main → /docs → Save. Verify the Pages URL and HTTPS before adding a custom domain. Do not configure a custom domain until ownership and exact spelling are verified. No custom domain, DNS, analytics or external embeds have been configured in this initial commit.

## Publication policy

This repository is public, including history and non-deployed files. Never commit drafts containing confidential information, unpublished proprietary research, credentials, or private datasets anywhere in this repository. Keep such materials in separate private storage. The `docs/` directory contains only publication-ready material. Add verified citations and specific episode links when detailed articles are ready.

## Local preview

Run `python3 -m http.server 8000 --directory docs` and visit http://localhost:8000. Check mobile navigation, keyboard focus, internal links, and HTML metadata when adding pages.
