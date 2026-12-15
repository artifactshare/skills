# dashboard — monthly KPI dashboard

`--type dashboard` sets the page background to `colorNeutralBackground2` and lays out Fluent Cards (`colorNeutralBackground1` and `shadow4`) on it in a 12-column grid. Card's filled appearance is meant to sit on a background one step darker. For charts, read [charts.md](charts.md).

## Skeleton

```html
<div class="fj-dash">
  <header class="fj-dash__header">
    <div class="fj-dash__heading">
      <h1>Sales Division monthly KPIs</h1>
      <p class="fj-dash__meta">November 2026 · Updated Dec 3 · Amounts in ¥M</p>
    </div>
    <div class="fj-dash__toolbar">
      <!-- Filters such as a TabList or Select (labelled with a Field) -->
    </div>
  </header>

  <main class="fj-dash__grid">
    <!-- KPI Cards, chart Cards, table Cards -->
  </main>
</div>
```

- The layout follows Fluent 2's web breakpoints. At 768px and narrower there is one column; at 769–1023px KPI Cards go two per row and other Cards are full width; at 1024px (x-large) and wider the column counts below apply.
- Set the column count at 1024px and wider with one of `fj-span-3`, `fj-span-4`, `fj-span-5`, `fj-span-6`, `fj-span-7`, `fj-span-8` or `fj-span-12` on the Card. Without one, KPI Cards (`fj-kpi`) take 3 and other Cards 6. Make each row add up to 12. Common combinations: KPIs 3+3+3+3, charts 6+6 or 4+4+4, tables 12.
- Always state in the header what period the data covers, when it was updated, and the units.

## KPI Card

```html
<section class="fui-Card fui-Card--large fj-kpi" aria-labelledby="kpi-sales">
  <h2 class="fj-kpi__label" id="kpi-sales">Revenue</h2>
  <p class="fj-kpi__value">238<span class="fj-kpi__unit">¥M</span></p>
  <p class="fj-kpi__delta"><svg data-icon="arrow_trending" width="16"></svg>+5.3% vs. last month</p>
  <span class="fui-Badge fui-Badge--tint fui-Badge--success"><span class="fui-Badge__icon"><svg data-icon="checkmark_circle_filled" width="1em"></svg></span>Plan of 230 met</span>
  <div data-chart="sparkline"><script type="application/json">{"values": [202, 208, 214, 231, 226, 238], "ariaLabel": "Revenue Jun to Nov: 202, 208, 214, 231, 226, 238 (¥M)"}</script></div>
</section>
```

- The number is `title1` (32px); the unit is smaller.
- Write the change (`fj-kpi__delta`) with an arrow icon (`arrow_trending` / `arrow_trending_down`) and a signed number. Do not color the change: whether it is good or bad does not follow from its direction (a rising churn rate is bad).
- Show good or bad with a Badge (tint), with both an icon and words.

| Status | Badge color | Icon |
|---|---|---|
| Met, healthy | `fui-Badge--success` | `checkmark_circle_filled` |
| Caution | `fui-Badge--warning` | `warning_filled` |
| Missed, action needed | `fui-Badge--danger` | `error_circle_filled` |
| Information, not started | `fui-Badge--informative` | `info_filled` |

- The Sparkline is 80×20px, the same as Fluent UI React Charts' Sparkline. Give it the series of values in `ariaLabel`.

## Chart Card

```html
<section class="fui-Card fui-Card--large fj-span-6">
  <div data-chart="bar"><script type="application/json">{"title": "Revenue by division (¥M)", "level": 2, … }</script></div>
</section>
```

- Make the Card `fui-Card--large` (16px padding, `borderRadiusLarge` corners).
- Make the chart title what it shows (for example "New orders missed plan in all three divisions"). On a dashboard the title becomes an `h2` heading.
- To stack two charts in one Card, add `fj-dash__stack` to the Card (for example a meter and a proportional meter).
- Chart colors are set by the number of series. Do not set colors.

## Table Card

```html
<section class="fui-Card fui-Card--large fj-span-12" aria-labelledby="table-title">
  <div class="fj-tile__header">
    <div>
      <h2 class="fj-tile__title" id="table-title">Results by rep (November)</h2>
      <p class="fj-tile__description" id="table-count" aria-live="polite">Showing 8 people</p>
    </div>
    <div class="fui-Field">
      <label class="fui-Label fui-Field__label" for="dept">Division</label>
      <span class="fui-Select"><select id="dept" class="fui-Select__select"> … </select><span class="fui-Select__icon"></span></span>
    </div>
  </div>
  <table> … </table>
</section>
```

- A column of people's names can use TableCellLayout and Avatar ([components.md](components.md)). As in Fluent UI, an Avatar for a name written in Japanese shows a person icon instead of initials.
- Show status columns with a Badge, and always include words.

## Switching between monthly and quarterly

In `aria-controls` on each Tab of a TabList (`fui-Tab--subtle fui-Tab--small`), list the ids of the panels it switches, separated by spaces. Put `hidden` on the second and later panels. The bundled runtime script does the switching; no `--script` is needed. Fluent 2 has no segmented control, so write view switches as a TabList.

A switcher in the header looks as if it switches the whole page. When it switches only some charts, say which charts in the Field label.

```html
<div class="fui-Field">
  <span class="fui-Label fui-Field__label" id="unit-label">Charts by</span>
  <div class="fui-TabList" role="tablist" aria-labelledby="unit-label">
    <button type="button" role="tab" class="fui-Tab fui-Tab--subtle fui-Tab--small" aria-selected="true" tabindex="0" aria-controls="trend-month mix-month"><span class="fui-Tab__content">Month</span></button>
    <button type="button" role="tab" class="fui-Tab fui-Tab--subtle fui-Tab--small" aria-selected="false" tabindex="-1" aria-controls="trend-quarter mix-quarter"><span class="fui-Tab__content">Quarter</span></button>
  </div>
</div>
…
<div id="trend-month" role="tabpanel" aria-label="Month"> chart </div>
<div id="trend-quarter" role="tabpanel" aria-label="Quarter" hidden> chart </div>
```

Each switch sends a `cj-select` event to `document` (`event.detail.tab` is the pressed Tab). Add any other behavior, such as table filtering, with `--script`.

## Bundle

```sh
node scripts/bundle.mjs --type dashboard --title "Sales Division monthly KPIs" --lang en --input body.html --output dashboard.html [--theme dark] [--script filter.js]
```

For a dark screen, use `--theme dark`. Chart colors switch to the DataVizPalette's dark-theme values automatically.

## What this skill adds where Fluent has no rule

- The dashboard page layout (background, 12-column grid, arrangement inside KPI Cards). Fluent 2 has no dashboard template.
- The sizes of KPI numbers, units and changes, all chosen from Fluent's type ramp.
