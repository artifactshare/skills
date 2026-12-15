# charts — charts and meters

Write charts as JSON; the bundler draws them as static SVG. It does not use the Fluent UI React Charts (`@fluentui/react-charts` 9.3) JavaScript; it copies its shapes (bar width, corner radius, line weight, legend, axes) and colors (DataVizPalette) as they are. Nothing moves after the page loads, and there are no tooltips. Each chart's values can be read as a table with its data table button.

```html
<div data-chart="bar"><script type="application/json">
{"title": "Monthly revenue (¥M)", "labels": ["Apr", "May", "Jun"], "series": [{"name": "Revenue", "values": [190, 196, 202]}], "categoryTitle": "Month"}
</script></div>
```

There are 7 `data-chart` kinds: `bar`, `line`, `area`, `combo`, `donut`, `meter` and `sparkline`.

## Choosing a chart

| What you want to show | Chart | How to write it | Fluent UI React Charts component |
|---|---|---|---|
| Compare sizes across items | Bar (vertical) | `bar` | VerticalBarChart |
| Long item names, many items, a ranking | Bar (horizontal) | `bar` + `"horizontal": true` | HorizontalBarChartWithAxis |
| Compare 2–3 series side by side, such as plan and actual | Grouped bar | `bar` with two or more series | GroupedVerticalBarChart |
| A total and how its breakdown changes | Stacked bar | `bar` + `"stacked": true` | VerticalStackedBarChart |
| Change over time | Line | `line` | LineChart |
| Emphasize how volume changes, or how a breakdown's volume changes | Area | `area` (stacked with two or more series) | AreaChart |
| Two measures in different units, such as amount and rate | Bar and line | `combo` | VerticalBarChart + line (secondary axis) |
| Share of a whole (up to 5 items) | Donut | `donut` | DonutChart |
| Progress toward a target | Meter | `meter` + `value` | HorizontalBarChart (one bar, benchmark triangle) |
| A breakdown against a limit | Proportional meter | `meter` + `items` | HorizontalBarChart (stacked) |
| A small trend inside a KPI Card | Sparkline | `sparkline` | Sparkline |

Even for comparing shares, use a horizontal bar instead of a donut when there are 6 or more items.

## Fluent data visualization rules to keep

- **Colors follow the DataVizPalette order.** Do not set colors. The first series is `color1`, the second `color2`, and so on, through 40 colors in the same order as Fluent UI React Charts' `getNextColor`. With `--theme dark`, the dark-theme values of the same order are used.
- **Status colors (success, warning, error) are for status only.** Do not use them for series. Only the meter's `status` takes the DataVizPalette status colors, and it always comes with an icon and words.
- **Bars start at 0.** Bars, areas and stacks always use 0 as the baseline. Only lines can leave out 0, with `"includeZero": false`.
- **Bars are 16px wide with a 3px corner radius.** Do not make them wider even with few items. Stack segments have a 2px gap.
- **Lines are 4px with round caps.** Areas are filled at 70% opacity with a 3px edge line.
- **The legend appears below the chart only with two or more series.** It is a 12px color square and the name; for donuts it is centered. Remove it with `"legend": "none"`.
- **Axis text is `colorNeutralForeground1`; ticks and grid lines are the same color at 20%.** No axis lines are drawn. The bundler rounds ticks to round numbers and shortens long numbers (万 and 億 in Japanese documents, K, M and B in English ones).
- **Every chart has a data table.** Every chart except the sparkline carries a hidden table of the same values, opened with its data table button. Screen readers read this table.
- **Numbers have thousands separators.** Negative numbers use "−". Align decimals with `decimals`.

## Common fields

| Field | Meaning |
|---|---|
| `title` | Chart title. Read out as a heading. State the takeaway (for example "New orders missed plan in all three divisions") |
| `level` | Heading level of the title. Default 3 in doc, slides and mockup, 2 in dashboard |
| `labels` | Array of item (x-axis) names |
| `series` | `[{"name": "Existing customers", "values": [166, 170]}]`. Use `null` for a missing value |
| `categoryTitle` | Header of the data table's first column (for example "Month") |
| `valueTitle` | Header of the data table's value column (for example "Count"), used when there is no series name. If omitted, it is derived from the unit (Japanese: 件→件数, 円→金額, %→割合; English: % → Percent, ¥ or yen → Amount, hours → Hours, and so on) |
| `unit` | Unit appended to values (for example `"%"`, `"deals"`, `"件"`). Shown on value labels and in the data table |
| `decimals` | Number of decimal places |
| `yTitle` | Y-axis title (the unit). Shown horizontally above the axis |
| `xTitle` | X-axis title of a horizontal bar |
| `values` | Whether to show values on bars. Works only for single-series bars and stacked bars (shows the total). Default: shown with one series |
| `target` | `{"value": 25, "label": "H2 target 25%"}`. Draws a horizontal target line |
| `includeZero` | `false` leaves 0 out of a line chart or a combo's right axis |
| `height` | Drawing height (px). Defaults: doc 240, dashboard 220, slides 320, mockup 200 |
| `legend` | `"none"` removes the legend |
| `note` | A note such as the source. Shown under the chart |
| `ariaLabel` | Name read out when there is no `title` |

## Fields by kind

**combo** (bar and line)

```json
{"title": "Revenue and gross margin", "labels": ["Jun", "Jul"], "bars": [{"name": "Revenue (¥M)", "values": [202, 208]}], "lines": [{"name": "Gross margin (%)", "values": [39.6, 40.4]}], "yTitle": "¥M", "y2Title": "%", "unit2": "%", "includeZero": false}
```

With `y2Title` or `unit2`, the line is read on the right axis. In the legend, the line's marker is a thin line.

**donut**

```json
{"title": "Stages of 96 open deals", "items": [{"label": "First meeting", "value": 42}, {"label": "Proposal", "value": 28}], "unit": "deals", "centerLabel": "deals", "categoryTitle": "Stage"}
```

The center shows the total (override with `total`) and `centerLabel`. Percentage labels sit outside the arcs (Fluent's `showLabelsInPercent`). Arcs under 15 degrees (about 4%) get no label.

**meter** (meter)

```json
{"title": "Progress toward the annual revenue target", "label": "Achieved", "value": 62, "max": 100, "unit": "%", "peak": 67, "peakLabel": "Plan for end of Nov", "status": "warning", "statusLabel": "5 pt behind plan"}
```

- A 12px bar; the rest of the value range is `colorBackgroundOverlay` gray (like a single bar of HorizontalBarChart). "value / max" shows at the top right.
- With `peak`, a benchmark triangle (HorizontalBarChart's benchmark) sits above the bar.
- `status` is `success`, `warning` or `danger`. The bar takes the status color, with an icon and words below it. Write `"ranges": [{"upTo": 50, "status": "danger"}, {"upTo": 80, "status": "warning"}, {"upTo": 100, "status": "success"}]` to derive it from the value.

**meter** (proportional meter)

```json
{"title": "Sales rep working hours (November)", "label": "Working hours", "items": [{"label": "Meetings", "value": 420}, {"label": "Travel", "value": 160}], "total": 880, "unit": "hours"}
```

Segments have a 3px gap. When `total` is larger than the sum, the rest is gray.

**sparkline**

```json
{"values": [202, 208, 214, 231, 226, 238], "ariaLabel": "Revenue Jun to Nov: 202, 208, 214, 231, 226, 238 (¥M)"}
```

80×20px, a 2px line and an area at 20% opacity. It has no axes or title, so write the period and the values in `ariaLabel`.

## What this skill adds where Fluent has no rule

- Axis and value labels are 12px (`caption1Strong`). Fluent UI React Charts' axis text is 10px (`caption2Strong`), but kanji at 10px are hard to read. On slides they are 14px.
- Chart titles sit on the left like a Card heading, at `subtitle2` (16px). Fluent UI React Charts' title (ChartTitle) is small centered text, too small for this skill's use of titles to state the takeaway.
- Chart titles are headings, so like `h1`–`h6` they wrap with balanced line lengths (`text-wrap: balance`) and, in Japanese, tighten brackets and other punctuation (`palt`). A trailing "(%)" never drops alone to the next line. Table `caption`s work the same way.
- The y-axis title sits horizontally above the axis so that Japanese text is not turned on its side (English titles sit the same way).
- The target line (`target`) is a dashed line in `colorNeutralForeground2` with a label. Fluent UI React Charts has no rule for target lines. Status colors are not used for target lines.
- Value labels get an outline in the background color, so they stay readable over grid lines. Horizontal bar value labels get their own column to the right of the bars.
- On narrow screens, every other item label is hidden (Fluent's `hideTickOverlap`) and bars get thinner.
- The meter's status shows as an icon and words below the bar.
- Lines and areas join points with straight lines. Fluent UI React Charts' AreaChart on its own defaults to a curve that does not pass through the points (d3's `curveBasis`), but DeclarativeChart (the path that draws from Plotly JSON) defaults to straight lines, and this skill uses straight lines so values read correctly.
