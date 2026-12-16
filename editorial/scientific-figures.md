# Scientific figure authoring

Use a standalone block inside a Markdown section. Begin with `:::figure`, put a JSON object on the following lines, and finish with `:::` on its own line. The entire block is rendered during the static build. All displayed values are strings; bar widths are numbers between 0 and 100. Include a caption stating units, sources, assumptions and whether values are illustrative. Never invent evidence or scale.

## Bar chart

```text
:::figure
{"type":"bar","title":"Illustrative measurements","unit":"Units","caption":"Synthetic demonstration; not measured data.","rows":[{"label":"A","value":"2","width_percent":50},{"label":"B","value":"4","width_percent":100}]}
:::
```

## Table

```text
:::figure
{"type":"table","caption":"Synthetic demonstration.","columns":["Item","Value"],"rows":[["A","2"],["B","4"]]}
:::
```

The first column serves as row headings. Every row must have the same number of cells as columns.

## Flow diagram

```text
:::figure
{"type":"flow","title":"Illustrative process","caption":"Conceptual, not a causal proof.","steps":[{"label":"Input","detail":"Data"},{"label":"Output","detail":"Result"}]}
:::
```

Only these fields and types are accepted. No raw HTML, script, arbitrary style or external image URL is accepted by the scientific figure renderer. The author must verify values and chart proportions; structural validation is not scientific validation. Mathematical typesetting is a subsequent stage.
