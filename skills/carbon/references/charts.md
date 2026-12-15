# charts — charts and meters

Write charts as JSON; the bundler draws them as static SVG. It does not use the Carbon Charts (@carbon/charts) JavaScript; it uses the Carbon Charts CSS and palettes as they are. Nothing moves after the page loads, and there are no tooltips. Each chart's values can be read as a table with its data table button.

```html
<div data-chart="bar"><script type="application/json">
{"title": "Monthly revenue (¥M)", "labels": ["Apr", "May", "Jun"], "series": [{"name": "Revenue", "values": [190, 196, 202]}], "categoryTitle": "Month"}
</script></div>
```

There are 7 `data-chart` kinds: `bar`, `line`, `area`, `combo`, `donut`, `meter` and `sparkline`.

## Choosing a chart

| What you want to show | Chart | How to write it |
|---|---|---|
| Compare sizes across items | Bar (vertical) | `bar` |
| Long item names, many items, a ranking | Bar (horizontal) | `bar` + `"horizontal": true` |
| Compare 2–3 series side by side, such as plan and actual | Grouped bar | `bar` with two or more series |
| A total and how its breakdown changes | Stacked bar | `bar` + `"stacked": true` |
| Change over time | Line | `line` |
| Emphasize how one series' volume changes | Area | `area` |
| Two measures in different units, such as amount and rate | Bar and line | `combo` |
| Share of a whole (up to 5 items) | Donut | `donut` |
| Progress toward a target | Meter | `meter` + `value` |
| A breakdown against a limit | Proportional meter | `meter` + `items` |
| A small trend inside a KPI Tile | Sparkline | `sparkline` |

Even for comparing shares, use a horizontal bar instead of a donut when there are 6 or more items.

## Carbon data visualization rules to keep

- **The number of series sets the colors.** Do not set colors. With 1–5 series, the Carbon Charts palette for that count is used; with 6 or more, the 14-color palette in order. You can choose only the palette option number, as in `"option": 2` (4 options for 1 series, 5 for 2 or 3 series, 3 for 4 series, 2 for 5 series). With theme `g90` / `g100`, the palettes for dark backgrounds are used.
- **Status colors (red, yellow, green) are for status only.** Do not use them for series. Only the meter's `status` takes a status color, and it always comes with an icon and words.
- **Bars start at 0.** Bars, areas and stacks always use 0 as the baseline. Only lines can leave out 0, with `"includeZero": false`.
- **Bars are at most 16px wide, as in Carbon Charts.** Do not make them wider even with few items.
- **The legend appears only with two or more series.** It goes at the bottom in doc and at the top in dashboard and slides. Change it with `"legend": "top" | "bottom" | "none"`.
- **Grid and axes use Carbon token colors.** The bundler shortens long axis numbers (万 and 億 in Japanese documents, K, M and B in English ones).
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
| `height` | Drawing height (px). Defaults: doc 240, dashboard 200, slides 320 |
| `legend` | `"top"`, `"bottom"`, `"none"` |
| `option` | Palette option number |
| `note` | A note such as the source. Shown under the chart |
| `ariaLabel` | Name read out when there is no `title` |

## Fields by kind

**combo** (bar and line)

```json
{"title": "Revenue and gross margin", "labels": ["Jun", "Jul"], "bars": [{"name": "Revenue (¥M)", "values": [202, 208]}], "lines": [{"name": "Gross margin (%)", "values": [39.6, 40.4]}], "yTitle": "¥M", "y2Title": "%", "unit2": "%", "includeZero": false}
```

With `y2Title` or `unit2`, the line is read on the right axis.

**donut**

```json
{"title": "Stages of 96 open deals", "items": [{"label": "First meeting", "value": 42}, {"label": "Proposal", "value": 28}], "unit": "deals", "centerLabel": "deals", "categoryTitle": "Stage"}
```

The center shows the total (override with `total`) and `centerLabel`. Items under 4% get no percentage label.

**meter** (meter)

```json
{"title": "Progress toward the annual revenue target", "label": "Achieved", "value": 62, "max": 100, "unit": "%", "peak": 67, "peakLabel": "Plan for end of Nov", "status": "warning", "statusLabel": "5 pt behind plan"}
```

`status` is `success`, `warning` or `danger`. Write `"ranges": [{"upTo": 50, "status": "danger"}, {"upTo": 80, "status": "warning"}, {"upTo": 100, "status": "success"}]` to derive it from the value.

**meter** (proportional meter)

```json
{"title": "Sales rep working hours (November)", "label": "Working hours", "items": [{"label": "Meetings", "value": 420}, {"label": "Travel", "value": 160}], "total": 880, "unit": "hours"}
```

**sparkline**

```json
{"values": [202, 208, 214, 231, 226, 238], "ariaLabel": "Revenue Jun to Nov: 202, 208, 214, 231, 226, 238 (¥M)"}
```

It has no axes or title, so write the period and the values in `ariaLabel`.

## What this skill adds where Carbon has no rule

- The y-axis title sits horizontally above the axis so that Japanese text is not turned on its side (English titles sit the same way).
- Long titles wrap instead of being truncated.
- The target line (`target`) takes the shape of Carbon Charts' threshold line (a red dashed line), with only the color changed to the neutral `--cds-text-primary`, and gets a label. Red means status, so it is not used for target lines.
- Value labels get an outline in the background color, so they stay readable over grid lines.
- Horizontal bar value labels get their own column to the right of the bars and never overflow.
- On narrow screens, every other item label is hidden and bars get thinner.
