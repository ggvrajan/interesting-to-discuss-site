# Sources and corrections

Optional article metadata `references` is an array of objects with title, publisher, HTTPS url, published_on (ISO date or null when unknown), and checked_on (actual date checked). For news, examination updates, research updates and historical discussions, a checked reference and verified source status are mandatory for new Markdown articles. The editor must actually consult the source. The build checks metadata structure, not whether the source supports the claim.

Use editorial.verification_method = sources, calculation, both, or established-knowledge. Use calculation_checked=true for checked calculations. Solved problems and data analysis require a calculation check. When there is no external claim to verify, use source_review=not-required with calculation or established-knowledge; if external evidence is used, record it. New source-based publications require source_review=verified. Existing legacy records are preserved without claiming a new verification.

Optional `corrections` contains objects {date,note}; dates must fall between publication and the updated_on date. The generated article includes a visible source list and correction history. Avoid duplicate inline references and reference-list entries where possible.

Sources and corrections can be edited in metadata without editing HTML. References are not a substitute for accurate writing. For exam updates link to the official notice when available, not an unofficial repost.
