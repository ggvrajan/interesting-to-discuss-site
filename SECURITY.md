# Security policy

This is a public, static educational website. Only the docs/ directory is deployed. Do not commit private drafts, personal data, API keys or credentials anywhere in this public repository, including its history.

## Website controls

- No client-side JavaScript, account forms, databases, external embeds, or third-party runtime dependencies in the current pages.
- A meta Content Security Policy blocks scripts, forms, frames and remote resource loads. Inline styles remain permitted for the existing analytical charts. Meta CSP does not provide all HTTP-header controls (such as frame-ancestors); GitHub Pages does not expose arbitrary response-header configuration.
- HTTPS and domain verification must be confirmed in GitHub account and repository settings.
- Review changes to main and restrict write access. Enable GitHub two-factor authentication, secret scanning and push protection where available. Do not enable automatic execution of untrusted pull-request code with privileged tokens.

## Reporting

Please do not disclose exploitable security details in a public issue. Use GitHub private vulnerability reporting if the repository owner has enabled it.

## Domain migration checklist

Verify domain ownership first, configure the exact DNS records and Pages custom domain, and enable HTTPS. Update canonical URLs, Open Graph URLs/images, sitemap.xml, robots.txt and the 404 page to the confirmed permanent URL. Submit the sitemap in Google Search Console only after confirming the final domain works. A project-path robots.txt is not the host-root robots policy.
