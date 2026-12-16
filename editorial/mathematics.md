# Mathematical notation

Use LaTeX in articles, rendered into static MathML at build time. No browser scripts or external fonts are loaded. Inline mathematics uses \(x^2+\frac{1}{2}\). Display mathematics uses \[...\] on a standalone line or opening and closing delimiters on separate lines.

Example:

```latex
\[
\begin{aligned}
dU &= T\,dS-P\,dV\\
dH &= T\,dS+V\,dP
\end{aligned}
\]
```

Matrices, fractions, integrals, Greek letters, superscripts and subscripts are supported within KaTeX's syntax subset. Dollar signs remain ordinary prose. Keep math outside Markdown emphasis and links. Unsupported or unclosed equations fail the build. URL commands, HTML extensions and macro definitions are rejected. Rendering validates notation, not correctness: check calculations according to editorial/policy.md.

KaTeX is a build dependency pinned to an exact version. MathML uses native browser rendering; visual and compatibility checks remain necessary before production. Automatic equation cross-references are not implemented. The initial CI run bootstraps the npm lockfile if missing; commit that lock before considering dependency locking complete.
