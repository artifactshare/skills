# slides — meeting slides (16:9)

Carbon has no rules for slides. This skill builds 16:9 slides with Carbon tokens only (type sizes, spacing, color, themes). What it adds is listed at the end.

## Skeleton

Write each slide as a `section.cj-slide`. Give the cover `cj-slide--cover` and make it a dark theme zone with `cds--g100`.

```html
<section class="cj-slide cj-slide--cover cds--g100">
  <p class="cj-slide__meta">Executive meeting, December 2026</p>
  <h1>Second-half sales plan and a request for additional investment</h1>
  <p class="cj-slide__lead">Raise the new-business conversion rate and secure ¥3.0B in revenue next year</p>
  <p class="cj-slide__meta">Sales Division, Planning Group</p>
</section>

<section class="cj-slide">
  <h2>Add ¥24M to new-business development to secure ¥3.0B in revenue next year</h2>
  <div class="cj-slide__body cj-cols cj-cols--3">
    <div><h3>Where we are</h3><p>…</p></div>
    <div><h3>What we will do</h3><p>…</p></div>
    <div><h3>What we ask</h3><p>…</p></div>
  </div>
</section>
```

- Write `h1` only on the cover. From the second slide on, write the slide's point as one sentence in the `h2` ("Growth came from add-on orders from existing customers", not "Revenue trend").
- A slide holds the `h2` and up to three blocks, as columns. If it does not fit, split the slide.
- Every slide except the cover gets the deck title (`--title`) and the page number at the bottom automatically.
- Aim for 8–12 slides. On the last slide, write what you need decided and the next steps.

## Columns

| Class | Layout |
|---|---|
| `cj-cols cj-cols--2` | Two equal columns (a table beside a chart) |
| `cj-cols cj-cols--3` | Three equal columns (three points, three numbers, three actions) |
| `cj-cols cj-cols--wide-left` | Left 2 : right 1 (chart on the left, takeaways on the right) |

Columns become one column at 768px and narrower.

## Big numbers

```html
<div class="cj-slide__body cj-cols cj-cols--3">
  <div class="cds--tile"><h3>Revenue</h3><p class="cj-stat__value">1.24<span class="cj-stat__unit">¥B</span></p><p class="cj-stat__label">4.2% above the ¥1.19B plan</p></div>
  …
</div>
<p class="cj-slide__note">Figures from the sales management system as of Oct 1.</p>
```

- On a numbers slide, put each number in its own `div.cds--tile`. Tiles stretch to the bottom of the slide area; the heading (`h3`, what the number is) aligns to the top and the number to the bottom. Do not line up bare numbers and leave an empty band below them.
- Separate the number from its unit, and put the unit (億円, 件, %, ¥B, deals) in `cj-stat__unit`. The number in a Tile is set large (the lg step of display-04) and the unit small.
- Always add what the number is compared with, and how, in `cj-stat__label`.
- Put sources and the as-of date in `cj-slide__note` (a small note). `cj-slide__lead` is for the slide's conclusion, not for sources.

## Charts, tables and timelines

- Write charts with the same JSON as in [charts.md](charts.md). On slides they are drawn 320px tall with the legend on top.
- Write tables as plain `<table>` (as in [doc.md](doc.md)). Keep them to 6 rows.
- Write a timeline as a vertical Carbon Progress indicator ([components.md](components.md)). On slides nothing happens when it is pressed, so write each step as a `div`, not a `button`.
- Do not put charts on the cover (the `cds--g100` zone). Chart colors follow the deck's `--theme`.

## Presenting

- Wider than 768px, slides show one at a time, scaling 1280×720 to the screen. Move with ← → ↑ ↓, PageUp / PageDown, Space, Home, End and the buttons at the bottom. `#3` in the URL opens slide 3.
- At 768px and narrower (phones), all slides stack vertically and scroll.
- When printed, each slide is one page (1280×720). To make a PDF, use the browser's print.

## What this skill adds where Carbon has no rule

- The 1280×720 slide area, and the switch between one-at-a-time display and the vertical stack at 768px (48rem). 768px is not one of Carbon's breakpoints (md 672px, lg 1056px).
- Heading sizes: cover `h1` is `heading-07`, each slide's `h2` is `heading-06`, body text `heading-03`, the lead `expressive-paragraph-01`, notes `body-compact-01`, big numbers `heading-07` (in a Tile, the lg step of `display-04`, 92px).
- Use of the slide area: body text continues right under the heading, with the lead and notes after it. Only columns of Tiles stretch to the bottom of the area.
- The page-turning controls at the bottom are built from Carbon's Progress bar (small) and ghost icon-only buttons.
