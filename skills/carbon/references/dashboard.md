# dashboard — monthly KPI dashboard

`--type dashboard` lays out Tiles on Carbon's 2x Grid (16 columns). Tiles use the layer background (`--cds-layer`) and sit one step above the page background. For charts, read [charts.md](charts.md).

## Skeleton

```html
<header class="cj-dash__header cds--css-grid">
  <div class="cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-16 cj-dash__heading">
    <h1>Sales Division monthly KPIs</h1>
    <p class="cj-dash__meta">November 2026 · Updated Dec 3 · Amounts in ¥M</p>
  </div>
  <div class="cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-16 cj-dash__toolbar">
    <!-- Filters such as a Content switcher, Select or Date picker -->
  </div>
</header>

<main class="cds--css-grid cds--css-grid--condensed cds--css-grid--with-row-gap cj-dash__grid">
  <!-- KPI Tiles, chart Tiles, tables -->
</main>
```

- Give every Tile its column width with `cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-N`. With `md` at 8 (full width), Tiles stack in one column below 1056px.
- Make the `lg` spans in a row add up to 16. Common combinations: KPIs 4+4+4+4, charts 8+8 or 6+5+5, tables 16.
- Always state in the header what period the data covers, when it was updated, and the units.

## KPI Tile

```html
<section class="cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-4 cds--tile cj-kpi" aria-labelledby="kpi-sales">
  <h2 class="cj-kpi__label" id="kpi-sales">Revenue</h2>
  <p class="cj-kpi__value">238<span class="cj-kpi__unit">¥M</span></p>
  <p class="cj-kpi__delta"><svg data-icon="arrow--up" width="16" height="16"></svg>+5.3% vs. last month</p>
  <div class="cds--icon-indicator"><svg data-icon="checkmark--filled" width="16" height="16" class="cds--icon-indicator--succeeded"></svg>Plan of 230 met</div>
  <div data-chart="sparkline"><script type="application/json">{"values": [202, 208, 214, 231, 226, 238], "ariaLabel": "Revenue Jun to Nov: 202, 208, 214, 231, 226, 238 (¥M)"}</script></div>
</section>
```

- Write the change (`cj-kpi__delta`) with an arrow icon (`arrow--up` / `arrow--down`) and a signed number. Do not color the change: whether it is good or bad does not follow from its direction (a rising churn rate is bad).
- Show good or bad with Carbon's Icon indicator, with both an icon and words. There are 8 kinds: `succeeded` (met), `caution-minor` (caution), `caution-major` (warning), `failed` (action needed), `in-progress`, `pending`, `not-started` and `informative`. Use the icon names in the table in [components.md](components.md).
- Give a Sparkline the series of values in `ariaLabel`.

## Chart Tile

```html
<section class="cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-8 cds--tile">
  <div data-chart="bar"><script type="application/json">{ … }</script></div>
</section>
```

- Make the chart title what it shows (for example "New orders missed plan in all three divisions"). Put the unit at the end of the title, as in "(¥M)", or attach it to values with `unit`.
- To stack two charts in one Tile, add `cj-dash__stack` to the Tile (for example a Meter and a Proportional meter).
- Chart colors are set by the number of series. Do not set colors.

## Tables do not go in Tiles

Do not put a table in a Tile. Make Carbon's Table container a grid column of its own.

```html
<section class="cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-16 cds--data-table-container" aria-labelledby="table-title">
  <div class="cds--data-table-header">
    <div class="cds--data-table-header__content">
      <h2 class="cds--data-table-header__title" id="table-title">Results by rep (November)</h2>
      <p class="cds--data-table-header__description" id="table-count">Showing 8 people</p>
    </div>
  </div>
  <section role="group" aria-label="Table filters" class="cds--table-toolbar">
    <div class="cds--toolbar-content"><!-- inline Select or Search --></div>
  </section>
  <table> … </table>
</section>
```

- Show status columns with an Icon indicator or a Tag, and always include words.

## Switching between monthly and quarterly

In `aria-controls` on each Content switcher button, list the ids of the panels it switches, separated by spaces. Put `hidden` on the second and later panels. The bundled runtime script does the switching; no `--script` is needed.

A switcher in the header looks as if it switches the whole page. When it switches only some charts, say which charts in the visible `cds--label` (the KPI Tiles and the period in the header do not change).

```html
<div class="cds--form-item">
<span class="cds--label" id="unit-label">Revenue charts by</span>
<div role="tablist" aria-labelledby="unit-label" class="cds--content-switcher cds--content-switcher--sm">
  <button type="button" role="tab" aria-selected="true" tabindex="0" aria-controls="trend-month mix-month" class="cds--content-switcher-btn cds--content-switcher--selected"><span class="cds--content-switcher__label">Month</span></button>
  <button type="button" role="tab" aria-selected="false" tabindex="-1" aria-controls="trend-quarter mix-quarter" class="cds--content-switcher-btn"><span class="cds--content-switcher__label">Quarter</span></button>
</div>
</div>
…
<div id="trend-month" role="tabpanel" aria-label="Month"> chart </div>
<div id="trend-quarter" role="tabpanel" aria-label="Quarter" hidden> chart </div>
```

Each switch sends a `cj-select` event to `document` (`event.detail.tab` is the pressed button). Add any other behavior, such as table filtering, with `--script`.

## Bundle

```sh
node scripts/bundle.mjs --type dashboard --title "Sales Division monthly KPIs" --lang en --input body.html --output dashboard.html [--theme g100] [--script filter.js]
```

For a dark screen, use `--theme g100` (or `g90`). Chart colors switch to Carbon Charts' dark-theme palettes automatically.
