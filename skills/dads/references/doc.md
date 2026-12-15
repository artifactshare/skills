# doc — business document guide

## Purpose

Generate a single HTML document that can go straight to a meeting or review, using the DADS tokens and 43 components. Japanese documents also get Japanese typography (`palt` / `line-break: strict` / `word-break: auto-phrase` / `text-autospace: normal`).

## Information design principles

- **Conclusion first**: the opening (`.dads-doc-header` + `.dads-callout`) tells the conclusion, what you need decided and who the document is for in 30 seconds.
- **One theme per section**: with two or more `.dads-section > h2`, `scripts/bundle.mjs` generates a scroll-linked table of contents fixed on desktop and a collapsible one on mobile.
- **Recommended structures by use**:
  - **Technical evaluation and comparison**: conclusion (`.dads-callout`) → comparison table (`.dads-doc-table`, `.is-recommended` on the recommended column) → risks and migration steps (`.dads-steps`)
  - **PR explainer**: 30-second summary → Before/After table of terms and behavior → changed files by category and review priority → how to verify
  - **Internal guide or procedure**: audience and goal → steps (`.dads-steps`) → cautions (`.dads-callout--warning`) → FAQ (`.dads-accordion`)
  - **Meeting minutes and decisions**: decisions (`.dads-callout--success`) → open issues → action table with owners and due dates

## Layout notes

- Callouts use a uniform `3px` border on a white background (`.dads-callout`).
- For diagrams (process flows, Before/After, impact maps, sequences, mini diffs) or charts in a PR explainer or design document, use the shared parts and declarative SVG charts in [diagrams-and-charts.md](diagrams-and-charts.md).
- The root element is `<main class="dads-doc">...</main>`.
- Always give status or category chips (`.dads-chip-label`) both `data-style` and `data-color`. Without them a chip is plain text with no border or color. See Chip Label in [component-snippets.md](component-snippets.md). Do not put chips above headings.

## Tables

Wrap tables in `.dads-table-wrap` with `role="region"`, `aria-label` and `tabindex="0"`, so they can also be scrolled with the keyboard. `scripts/bundle.mjs` wraps any table you forget.

A table with three or more columns, a single header row in `<thead>`, and no `colspan` or `rowspan` turns into one card per row at 600px and narrower. The first cell becomes the card heading, and the other cells show the column header on the left and the value on the right. `scripts/bundle.mjs` copies the column headers to each cell. Other tables scroll sideways inside the table only at phone widths, and the page itself never overflows.

```html
<div class="dads-table-wrap" role="region" aria-label="Comparison of options" tabindex="0">
  <table class="dads-doc-table">
    <thead>
      <tr><th scope="col">Criterion</th><th scope="col" class="is-recommended">A: extend the existing API (recommended)</th><th scope="col">B: add a new API</th></tr>
    </thead>
    <tbody>
      <tr><th scope="row">Migration cost</th><td class="is-recommended">Low</td><td>Medium</td></tr>
      <tr><th scope="row">Impact on existing users</th><td class="is-recommended">None</td><td>Migration guidance needed</td></tr>
    </tbody>
  </table>
</div>
```

## Bundle example

```sh
node scripts/bundle.mjs \
  --type doc \
  --palette blue \
  --title "Document title" \
  --lang en \
  --input body.html \
  --output output.html
```
