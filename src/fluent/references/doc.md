# doc — reports, proposals, meeting minutes and internal guides

`--type doc` builds a single-column reading page like a Word or Loop page. Body text is 16px with a 28px line height; headings use Fluent's type ramp (`h1` is `title1`, `h2` is `title3`, `h3` is `subtitle1`).

## Skeleton

```html
<main class="fj-doc">
  <header class="fj-doc__header">
    <h1>FY2026 first-half sales report</h1>
    <p class="fj-doc__lead">State the conclusion in 2–3 sentences. Start with what the reader wants to know first.</p>
    <dl class="fj-doc__meta">
      <div><dt>Prepared by</dt><dd>Sales Planning</dd></div>
      <div><dt>Issued</dt><dd>Oct 15, 2026</dd></div>
    </dl>
  </header>

  <section class="fj-section">
    <h2>Summary</h2>
    <p>…</p>
  </section>

  <footer class="fj-doc__footer"><p>Contact and planned revisions</p></footer>
</main>
```

- Use exactly one `h1`. Write chapters as `section.fj-section > h2` and sections as `h3`.
- With two or more `section.fj-section`, the bundler builds a table of contents: a fixed contents column on the left at 66rem and wider (subtle `Link`s), and a collapsible contents list (Accordion) under the heading on narrower screens. The left contents column shows the chapter being read in bold (`aria-current="location"`). Do not write the contents by hand.
- Write `<ul>` and `<ol>` in the body as they are. Fluent has no list component, so this skill's CSS sets them with Fluent tokens.
- If you leave out `<main class="fj-doc">`, the bundler wraps the whole body.

## By document type

| Document | Put first | Common components |
|---|---|---|
| Report | Conclusion lead, period covered | Charts, tables (totals in `tfoot`), Card |
| Proposal | What you are asking for (the decision) in the first chapter | Cost table, impact chart, a cautionary MessageBar (warning) |
| Meeting minutes | Decisions in the first chapter; date, time and attendees in `dl.fj-doc__meta` | Action item table (status as a Badge), correction contact in `fj-doc__footer` |
| Internal guide | Who does what, from when, in the lead | Steps as `<ol>`, contact table, a MessageBar (error) for prohibitions, FAQ Accordion |

## Tables

Write a plain `<table>` and the bundler turns it into a Fluent Table (`fui-Table`, `fui-TableRow`, `fui-TableCell` …).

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
- Rows are 44px tall, as in Fluent's Table. A table with many rows can use `<table data-size="small">` (34px).
- Columns of numbers only are right-aligned automatically (`fj-num`).
- A table with a single header row and three or more columns turns into one card per row at 600px and narrower. Each cell gets its header as `data-label`. Tables that use `colspan` or `rowspan` are not rearranged; they scroll sideways.
- `<caption>` shows above the table as its title.

## Cautions and asides

- Put a caution the reader must stop at in a MessageBar (`fui-MessageBar--warning` or `--error`), at most one per chapter. Do not rely on color; say it in words in the title (`fui-MessageBarTitle`), as in "Do not …".
- Put asides in a Card (`fui-Card`). To place several, wrap them in `<div class="fj-cards">`. Do not add a color stripe or a thick one-sided line to a Card.
- Write FAQs as an Accordion ([components.md](components.md)). In a document, `fui-AccordionHeader--large` (16px) matches the body text size.

## Bundle

```sh
node scripts/bundle.mjs --type doc --title "FY2026 first-half sales report" --lang en --input body.html --output report.html
```

## What this skill adds where Fluent has no rule

- Body size and line height (16px / 28px). Fluent's `body1` (14px / 20px) is text for UI components and too tight for long Japanese text.
- Placement of the table of contents (a left column on wide screens, an Accordion on narrow ones), and how the chapter being read is marked (bold and `colorNeutralForeground1`; no side bar like the NavItem selection mark).
- When an Accordion heading wraps to two lines, `spacingVerticalS` is added above and below. Fluent's AccordionHeader has zero vertical padding and only a 44px minimum height, so a wrapped heading touches its neighbors. One-line headings stay 44px tall.
- The table total row (`tfoot`) is bold with a rule above it. Fluent's Table has no rule for total rows.
- Fluent's Table fixes column widths and sets them from script (`table-layout: fixed`). On a static page, columns size to their content (`auto`).
