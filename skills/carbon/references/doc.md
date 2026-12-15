# doc — reports, proposals, meeting minutes and internal guides

`--type doc` builds a reading layout on Carbon's 2x Grid. Body text is set at 16px / 24px (`body-02`).

## Skeleton

```html
<main class="cj-doc">
  <header class="cj-doc__header">
    <h1>FY2026 first-half sales report</h1>
    <p class="cj-doc__lead">State the conclusion in 2–3 sentences. Start with what the reader wants to know first.</p>
    <dl class="cj-doc__meta">
      <div><dt>Prepared by</dt><dd>Sales Planning</dd></div>
      <div><dt>Issued</dt><dd>Oct 15, 2026</dd></div>
    </dl>
  </header>

  <section class="cj-section">
    <h2>Summary</h2>
    <p>…</p>
  </section>

  <footer class="cj-doc__footer"><p>Contact and planned revisions</p></footer>
</main>
```

- Use exactly one `h1`. Write chapters as `section.cj-section > h2` and sections as `h3`.
- With two or more `section.cj-section`, the bundler builds a table of contents: a fixed contents column on the left at 66rem and wider, and a collapsible contents list (Accordion) under the heading on narrower screens. Do not write the contents by hand.
- Plain `<ul>` and `<ol>` in the body become Carbon lists (`cds--list--unordered` / `cds--list--ordered`) as they are.
- If you leave out `<main class="cj-doc">`, the bundler wraps the whole body.

## By document type

| Document | Put first | Common components |
|---|---|---|
| Report | Conclusion lead, period covered | Charts, tables (totals in `tfoot`), Tile |
| Proposal | What you are asking for (the decision) in the first chapter | Cost table, impact chart, a cautionary Inline notification |
| Meeting minutes | Decisions in the first chapter; date, time and attendees in `dl.cj-doc__meta` | Action item table (status as a Tag), correction contact in `cj-doc__footer` |
| Internal guide | Who does what, from when, in the lead | Steps as `<ol>`, contact table, FAQ Accordion |

## Tables

Write a plain `<table>` and the bundler turns it into a Carbon Data table.

```html
<table>
  <caption>Revenue by division</caption>
  <thead><tr><th>Division</th><th>Revenue (¥M)</th><th>vs. plan</th></tr></thead>
  <tbody>
    <tr><td>Enterprise Solutions</td><td>540</td><td>106%</td></tr>
  </tbody>
  <tfoot><tr><td>Total</td><td>1,241</td><td>104%</td></tr></tfoot>
</table>
```

- Always write `<thead>` and `<th>`. Put units in the header and only numbers in the cells.
- Columns of numbers only are right-aligned automatically (`cj-num`).
- A table with a single header row and three or more columns turns into one card per row at 600px and narrower. Each cell gets its header as `data-label`. Tables that use `colspan` or `rowspan` are not rearranged; they scroll sideways.
- `<caption>` shows as the table title in Carbon's table-title style. To show a title and a description, use the Table container in [components.md](components.md).

## Cautions and asides

- Put a caution the reader must stop at in an Inline notification (`--warning` or `--error`), at most one per chapter. Do not rely on color; say it in words in the title ("Do not …").
- Put asides in a `div.cds--tile`. Do not add a color stripe or a thick one-sided line to a Tile.
- Write FAQs as an Accordion ([components.md](components.md)).

## Bundle

```sh
node scripts/bundle.mjs --type doc --title "FY2026 first-half sales report" --lang en --input body.html --output report.html
```
