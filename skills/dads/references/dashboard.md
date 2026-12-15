# dashboard — KPI and analytics dashboard guide

## Purpose

Generate a zero-dependency single HTML dashboard that follows the 7 color themes defined in the Digital Agency's practical dashboard design guidebook (ダッシュボードデザインの実践ガイドブック): a white `#FFFFFF` background, borderless `#F8F8FB` panels with `12px` corners, a `#F1F1F4` control area, and per-palette KPI Good/Bad colors.

## Design principles

1. **Choose one of the 7 palettes (`--palette`)**:
   - `blue` (standard, company-wide KPIs), `light-blue` (light, service metrics), `cyan` (technology, product analytics), `green` (growth, health), `orange` (sales, campaigns), `red` (incidents, alerts), `solid-gray` (neutral comparison)
2. **Do not rely on color alone**:
   - Besides `.dads-kpi-delta--up` / `--down`, always write the symbol and the number, as in `+14.2% ▲` / `-3.1% ▼`.
   - Always label charts with actual values, and order bars meaningfully (descending or chronological).
3. **Guide the eye**: most important KPIs at the top left (`.dads-kpi-grid`) → charts in the middle (`.dads-panel-grid`: horizontal bars `.dads-bars`, stacked bars `.dads-stacked-bar`, zero-based SVG line charts `.dads-svg-chart`) → detail table at the bottom (`.dads-dash-table`).
4. State the **source, period covered and update time** in the header and in `.dads-footnote`.

## Layout notes

- Do not add a thick top border (`border-top: 4px`) to KPI cards. For emphasis, use the highlight background (`.dads-kpi-card--highlight`).
- Do not swap the page and card backgrounds (borderless `#F8F8FB` panels on a white `#FFFFFF` page).
- Avoid many pie charts; use horizontal or stacked bars for comparisons.
- The root element is `<main class="dads-dash">...</main>`.

## Bundle example

```sh
node scripts/bundle.mjs \
  --type dashboard \
  --palette cyan \
  --title "KPI dashboard" \
  --lang en \
  --input body.html \
  --output output.html \
  [--script filter.js]
```
