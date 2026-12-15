# slides — meeting slides (16:9)

Fluent 2 has no rules for slides. This skill uses only Fluent tokens (type ramp, spacing, color, shadow, themes) to build 16:9 slides that look like PowerPoint's normal view: white slides (`colorNeutralBackground1` and `shadow4`) on a gray work area (`colorNeutralBackground3`). What it adds is listed at the end.

## Skeleton

Write each slide as a `section.fj-slide`. Give the cover `fj-slide--cover`; it can be a dark theme zone with `data-fluent-theme="dark"`.

```html
<section class="fj-slide fj-slide--cover" data-fluent-theme="dark">
  <p class="fj-slide__meta">Executive meeting, December 2026</p>
  <h1>Second-half sales plan and a request for additional investment</h1>
  <p class="fj-slide__lead">Raise the new-business conversion rate and secure ¥3.0B in revenue next year</p>
  <p class="fj-slide__meta">Sales Division, Planning Group</p>
</section>

<section class="fj-slide">
  <h2>Add ¥24M to new-business development to secure ¥3.0B in revenue next year</h2>
  <div class="fj-slide__body fj-cols fj-cols--3">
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
| `fj-cols fj-cols--2` | Two equal columns (a table beside a chart) |
| `fj-cols fj-cols--3` | Three equal columns (three points, three numbers, three actions) |
| `fj-cols fj-cols--wide-left` | Left 2 : right 1 (chart on the left, takeaways on the right) |

Columns become one column at 768px and narrower.

## Big numbers

```html
<div class="fj-slide__body fj-cols fj-cols--3">
  <div class="fui-Card fui-Card--large"><h3>Revenue</h3><p class="fj-stat__value">1.24<span class="fj-stat__unit">¥B</span></p><p class="fj-stat__label">4.2% above the ¥1.19B plan</p></div>
  …
</div>
<p class="fj-slide__note">Figures from the sales management system as of Oct 1.</p>
```

- On a numbers slide, put each number in its own Card (`fui-Card fui-Card--large`). Cards stretch to the bottom of the slide area; the heading (`h3`, what the number is) aligns to the top and the number to the bottom.
- Separate the number from its unit, and put the unit (億円, 件, %, ¥B, deals) in `fj-stat__unit`. The number in a Card takes Fluent's largest type step (`display`, 68px) and the unit `title2`.
- Always add what the number is compared with, and how, in `fj-stat__label`.
- Put sources and the as-of date in `fj-slide__note` (a small note). `fj-slide__lead` is for the slide's conclusion, not for sources.

## Charts, tables and timelines

- Write charts with the same JSON as in [charts.md](charts.md). On slides they are drawn 320px tall, with 14px axis and legend text.
- Write tables as plain `<table>` (as in [doc.md](doc.md)). On slides they are set at 16px. Keep them to 6 rows.
- Write a timeline (steps in date order) as `ol.fj-steps`. Fluent 2 has no stepper component, so this skill's CSS builds it with Fluent tokens. Put `aria-current="step"` on the current `li` and add words with a Badge, such as "Today".

```html
<ol class="fj-steps" aria-label="Timeline">
  <li class="fj-steps__item" aria-current="step"><span class="fj-steps__title">Budget approval<span class="fui-Badge fui-Badge--tint">Today</span></span><span class="fj-steps__when">December executive meeting</span></li>
  <li class="fj-steps__item"><span class="fj-steps__title">Assign dedicated staff and choose a contractor</span><span class="fj-steps__when">During January</span></li>
</ol>
```

- Do not put charts on the cover (the dark zone). Chart colors follow the deck's `--theme`.

## Presenting

- Wider than 768px, slides show one at a time, scaling 1280×720 to the screen. Move with ← → ↑ ↓, PageUp / PageDown, Space, Home, End and the buttons at the bottom. `#3` in the URL opens slide 3.
- At 768px and narrower (phones), all slides stack vertically and scroll.
- When printed, each slide is one page (1280×720). To make a PDF, use the browser's print.

## What this skill adds where Fluent has no rule

- The 1280×720 slide area, the presentation on a gray work area, and the switch between one-at-a-time display and the vertical stack at 768px (48rem).
- Type sizes chosen from Fluent's type ramp: cover `h1` is `display` (68px), each slide's `h2` is `title1` (32px), column headings `h3` are `title3` (24px), body text and the lead are `subtitle1` size (20px), notes are `body1` (14px), and big numbers in Cards are `display`.
- Use of the slide area: body text continues right under the heading, with the lead and notes after it. Only columns of Cards stretch to the bottom of the area.
- Spacing inside a column is 16px between blocks (heading, paragraph, list) and 12px between list items (12px and 8px on phones). Items are closer than blocks, so a paragraph after a list does not read as another item.
- Table captions (`caption`) are `subtitle1` (20px), the same as the title of a chart placed beside them.
- The `fj-steps` timeline (number circles outlined in `colorNeutralStroke1`, connecting lines in `colorNeutralStroke2`, the current step in the brand color).
- The page-turning controls at the bottom are built from Fluent's ProgressBar (square) and subtle icon-only Buttons.
