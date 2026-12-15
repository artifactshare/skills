/**
 * Static, accessible SVG charts drawn the way Fluent UI React Charts v9 (@fluentui/react-charts, MIT)
 * draws them, in the official data visualization palette.
 *
 * Anatomy taken from @fluentui/react-charts 9.3.30:
 *   - Series colors: DataVizPalette in order (getNextColor(i) = qualitative[i % 40]), light or dark.
 *     Status colors (success, warning, error) are the semantic DataVizPalette entries, for status only.
 *   - Axes (useCartesianChartStyles): text caption2Strong in colorNeutralForeground1, tick and grid
 *     lines colorNeutralForeground1 at opacity 0.2, no domain line. Four y-axis ticks (yAxisTickCount),
 *     rounded up to a nice top tick (roundedTicks, as DeclarativeChart sets it).
 *   - Bars: 16px (DEFAULT_BAR_WIDTH), corners 3px (roundCorners, as DeclarativeChart sets it), grouped
 *     bars 10% apart (X1_INNER_PADDING), stacked segments 2px apart (barGapMax, as DeclarativeChart sets
 *     it). Bar labels caption1Strong above the bar.
 *   - Lines 4px with round caps and joins (DEFAULT_LINE_STROKE_SIZE), no markers. Areas at 0.7
 *     opacity with a 3px line, several series stacked (AreaChart's default mode).
 *   - Donut: pad angle 0.02, labels in percent outside the ring for arcs of 15 degrees or more,
 *     the total inside in title2, legends centered below.
 *   - Meter: HorizontalBarChart, a 12px bar, value segment and remainder 3px apart, remainder in
 *     colorBackgroundOverlay, title caption1 on the left and the value as body1Strong "x / total" on
 *     the right, the target as the 8x7 benchmark triangle in colorPaletteBlueBorderActive.
 *   - Sparkline: 80x20, a 2px line over its area at 0.2 opacity.
 *   - Legends below the plot: a 12px square with a 1px border (a 4px bar for a line in a bar chart),
 *     8px padding, text caption1. Left-aligned under cartesian charts, centered under the donut.
 *
 * Widths are CSS pixels or percentages of the plot, never a scaled viewBox, so 12px labels stay
 * 12px from a phone to a wide dashboard.
 */

import { expandCharts as expandSharedCharts, formatNumber, formatTick, pct, num, seriesOf, segments, textWidth, tickStep, valueTitle } from './shared/chart-data.mjs';
import { escapeHtml as esc } from './shared/html.mjs';
import { words } from './shared/i18n.mjs';

export { formatNumber };

const PLOT_HEIGHT = { doc: 240, dashboard: 220, slides: 320, mockup: 200 };
const TYPICAL_PLOT = { doc: 600, dashboard: 520, slides: 880, mockup: 520 }; // px, to size bars like Fluent at a typical width
const NARROWEST_PLOT = 260; // px; the plot width of a chart in a 390px viewport
const HEADING_LEVEL = { doc: 3, dashboard: 2, slides: 3, mockup: 3 };
// Axis and value label size in px (charts.css): caption1Strong, and body1Strong on a 1280px slide.
const LABEL_PX = { doc: 12, dashboard: 12, slides: 14, mockup: 12 };
const BAR = 16;
const BAR_RADIUS = 3;
const GROUP_GAP = 2; // 16px bars in a d3 band with paddingInner 0.1
const STACK_GAP = 2;
const Y_TICKS = 4;
const PAD_TOP = 18; // room for the label above the tallest bar
const TICK = 6; // x-axis tick length (tickSize)
const TICK_PAD = 10; // x-axis tick padding
const PAD_BOTTOM = TICK + TICK_PAD + 16;
const Y_TICK_PAD = 12;

/** Series colors: DataVizPalette in order, the dark entries on a dark theme. */
export function seriesColors(count, palette) {
  return Array.from({ length: count }, (_, i) => palette.qualitative[i % palette.qualitative.length]);
}

// Zero to a nice top tick, about four ticks (roundedTicks).
function niceDomain(values, includeZero = true) {
  const finite = values.filter(Number.isFinite);
  let lo = Math.min(...finite);
  let hi = Math.max(...finite);
  if (includeZero) {
    lo = Math.min(0, lo);
    hi = Math.max(0, hi);
  }
  if (hi === lo) hi = lo + 1;
  const step = tickStep(hi - lo, Y_TICKS);
  return { lo: Math.floor(lo / step) * step, hi: Math.ceil(hi / step) * step, step };
}

function tickList(lo, hi, step) {
  const out = [];
  for (let v = lo; v <= hi + step * 1e-9; v += step) out.push(Number(v.toPrecision(12)));
  return out;
}

function swatch(color, line = false) {
  const h = line ? 6 : 14;
  return `<svg class="fj-legend__shape" width="14" height="${h}" aria-hidden="true"><rect x="0" y="0" width="14" height="${h}" fill="${color}"></rect></svg>`;
}

function legends(items, t, { centered = false } = {}) {
  if (items.length < 2) return '';
  const list = items.map(({ name, color, line }) => `<div class="fj-legend" role="listitem">${swatch(color, line)}<span class="fj-legend__text">${esc(name)}</span></div>`).join('');
  return `<div class="fj-legends${centered ? ' fj-legends--centered' : ''}" role="list" aria-label="${esc(t.legend)}">${list}</div>`;
}

function dataTable(id, caption, head, rows, t) {
  const th = head.map((h, i) => `<th${i ? ' class="fj-num"' : ''}>${esc(h)}</th>`).join('');
  const body = rows.map(([label, ...cells]) => `<tr><th scope="row">${esc(label)}</th>${cells.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('');
  return `<div class="fj-chart__table fj-visually-hidden" id="${id}-table"><table data-size="small"><caption class="fj-visually-hidden">${esc(t.dataOf(caption))}</caption><thead><tr>${th}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function seriesTable(id, spec, labels, series, unit, ctx) {
  const head = [spec.categoryTitle ?? '', ...series.map((s) => s.name || spec.title || valueTitle(spec, spec.unit ?? '', ctx.lang))];
  const rows = labels.map((label, i) => [label, ...series.map((s) => formatNumber(s.values[i], { unit: s.unit ?? unit, decimals: spec.decimals }))]);
  return dataTable(id, spec.title ?? ctx.t.chart, head, rows, ctx.t);
}

function frame({ id, spec, ctx, kind, body, legendHtml = '', table = '' }) {
  const level = Number(spec.level) || HEADING_LEVEL[ctx.type];
  const title = spec.title ? `<p class="fj-chart__title" id="${id}-title" role="heading" aria-level="${level}">${esc(spec.title)}</p>` : '';
  const toggle = table
    ? `<button type="button" class="fui-Button fui-Button--subtle fui-Button--small fj-chart__toggle" aria-expanded="false" aria-controls="${id}-table" data-table-toggle><span class="fui-Button__icon"><svg data-icon="table" width="16"></svg></span>${ctx.t.dataTable}</button>`
    : '';
  const header = title || toggle ? `<div class="fj-chart__header">${title}${toggle}</div>` : '';
  const note = spec.note ? `<figcaption class="fj-chart__note">${esc(spec.note)}</figcaption>` : '';
  const label = spec.title ? ` aria-labelledby="${id}-title"` : ` aria-label="${esc(spec.ariaLabel ?? ctx.t.chart)}"`;
  return `<figure class="fj-chart fj-chart--${kind}"${label}>${header}${body}${legendHtml}${table}${note}</figure>`;
}

// The value axis: its labels in a fixed-width SVG beside the plot, 12px from the grid.
function valueAxis({ lo, hi, step, height, side, title, font, lang }) {
  const values = tickList(lo, hi, step);
  const texts = values.map((v) => formatTick(v, Math.max(Math.abs(lo), Math.abs(hi)), lang));
  const width = Math.max(...texts.map((t) => textWidth(t, font))) + Y_TICK_PAD;
  const y = (v) => PAD_TOP + (1 - (v - lo) / (hi - lo)) * (height - PAD_TOP - PAD_BOTTOM);
  const x = side === 'left' ? width - Y_TICK_PAD : Y_TICK_PAD;
  const anchor = side === 'left' ? 'end' : 'start';
  const ticks = values.map((v, i) => `<text x="${x}" y="${num(y(v))}" dy="0.32em" text-anchor="${anchor}">${esc(texts[i])}</text>`).join('');
  const svg = `<svg class="fj-chart__axis fj-chart__axis--${side}" width="${width}" height="${height}" aria-hidden="true">${ticks}</svg>`;
  const titleHtml = title ? `<p class="fj-chart__axis-title fj-chart__axis-title--${side}">${esc(title)}</p>` : '';
  return { svg, titleHtml, y, values };
}

function gridLines(values, y) {
  return `<g class="fj-chart__grid">${values.map((v) => `<line x1="0" x2="100%" y1="${num(y(v))}" y2="${num(y(v))}"></line>`).join('')}</g>`;
}

// Category labels and their 6px ticks under the plot; every other label hides on a narrow plot
// when they would collide (hideTickOverlap).
function categoryAxis(labels, height, font) {
  const crowded = labels.length * (Math.max(...labels.map((l) => textWidth(l, font))) + 8) > NARROWEST_PLOT;
  const base = height - PAD_BOTTOM;
  return labels
    .map((label, i) => {
      const x = pct((i + 0.5) / labels.length);
      const minor = crowded && i % 2 === 1 ? ' class="fj-tick--minor"' : '';
      return `<g${minor}><line class="fj-chart__tick" x1="${x}" x2="${x}" y1="${base}" y2="${base + TICK}"></line><text x="${x}" y="${base + TICK + TICK_PAD}" dy="0.71em" text-anchor="middle">${esc(label)}</text></g>`;
    })
    .join('');
}

function targetLine(target, y) {
  if (!target || !Number.isFinite(Number(target.value))) return '';
  const ty = num(y(Number(target.value)));
  const label = target.label ? `<text class="fj-chart__target-label" x="100%" y="${ty - 6}" text-anchor="end">${esc(target.label)}</text>` : '';
  return `<g class="fj-chart__target"><line x1="0" x2="100%" y1="${ty}" y2="${ty}"></line>${label}</g>`;
}

function barLayout(bands, perBand, type) {
  const band = TYPICAL_PLOT[type] / bands;
  const width = perBand === 1 ? Math.min(BAR, Math.floor(band / 3)) : Math.max(4, Math.min(BAR, Math.floor((band * 0.6 - GROUP_GAP * (perBand - 1)) / perBand)));
  const group = perBand * width + (perBand - 1) * GROUP_GAP;
  const room = (NARROWEST_PLOT / bands) * 0.8;
  return { width, group, narrow: group > room ? Number((room / group).toFixed(3)) : null };
}

function rect(x, y, w, h, color, transform = '') {
  const r = Math.min(BAR_RADIUS, w / 2, h / 2);
  return `<rect x="${x}" y="${num(y)}" width="${w}" height="${num(Math.max(h, 1))}" rx="${num(r)}" fill="${color}"${transform ? ` transform="${transform}"` : ''}></rect>`;
}

function verticalBars({ labels, series, colors, y, stacked, showValues, unit, decimals, layout }) {
  const { width: w, group } = layout;
  const out = [];
  labels.forEach((_, i) => {
    const center = pct((i + 0.5) / labels.length);
    out.push('<g class="fj-bars">');
    let up = 0;
    let down = 0;
    let drawn = 0;
    series.forEach((s, si) => {
      const v = s.values[i];
      if (!Number.isFinite(v) || v === 0) return;
      if (stacked) {
        const base = v >= 0 ? up : down;
        const top = base + v;
        if (v >= 0) up = top;
        else down = top;
        const gap = drawn > 0 ? STACK_GAP : 0;
        const y0 = y(Math.max(base, top));
        const h = Math.abs(y(base) - y(top)) - gap;
        out.push(rect(center, v >= 0 ? y0 : y0 + gap, w, h, colors[si].hex, `translate(${num(-w / 2)},0)`));
        drawn += 1;
      } else {
        const y0 = y(Math.max(0, v));
        const h = Math.abs(y(0) - y(v));
        out.push(rect(center, y0, w, h, colors[si].hex, `translate(${num(-group / 2 + si * (w + GROUP_GAP))},0)`));
      }
    });
    out.push('</g>');
    if (showValues) {
      const v = stacked ? series.reduce((sum, s) => sum + (Number.isFinite(s.values[i]) ? s.values[i] : 0), 0) : series[0].values[i];
      if (Number.isFinite(v)) out.push(`<text class="fj-chart__value" x="${center}" y="${num(y(Math.max(0, v)) - 6)}" text-anchor="middle">${esc(formatNumber(v, { unit, decimals }))}</text>`);
    }
  });
  return out.join('');
}

function linePath(points) {
  return segments(points)
    .map((seg) => `M${seg.map(([f, py]) => `${num(f * 1000)},${num(py)}`).join('L')}`)
    .join('');
}

function renderCartesian(id, spec, ctx, kind) {
  const labels = (spec.labels ?? []).map(String);
  const bars = kind === 'combo' ? seriesOf({ series: spec.bars }) : kind === 'bar' ? seriesOf(spec) : [];
  const lines = kind === 'combo' ? seriesOf({ series: spec.lines }) : kind === 'line' || kind === 'area' ? seriesOf(spec) : [];
  const all = [...bars, ...lines];
  const colors = seriesColors(all.length, ctx.palette).map((c) => ({ hex: c }));
  const unit = spec.unit ?? '';
  const height = Number(spec.height) || PLOT_HEIGHT[ctx.type];
  const stacked = Boolean(spec.stacked) && kind === 'bar';
  const stackedArea = kind === 'area' && lines.length > 1;
  const rightAxis = kind === 'combo' && Boolean(spec.y2Title || spec.unit2);
  const stackTotals = (list) => labels.map((_, i) => list.reduce((sum, s) => sum + Math.max(0, s.values[i] || 0), 0));
  const barValues = stacked ? stackTotals(bars) : bars.flatMap((s) => s.values);
  const lineValues = stackedArea ? stackTotals(lines) : lines.flatMap((s) => s.values);
  const leftValues = rightAxis ? barValues : [...barValues, ...lineValues];
  if (spec.target) leftValues.push(Number(spec.target.value));
  const includeZero = kind !== 'line' || spec.includeZero !== false;
  const font = LABEL_PX[ctx.type];
  const leftDomain = niceDomain(leftValues, includeZero);
  const left = valueAxis({ ...leftDomain, height, side: 'left', title: spec.yTitle, font, lang: ctx.lang });
  const right = rightAxis ? valueAxis({ ...niceDomain(lineValues, spec.includeZero !== false), height, side: 'right', title: spec.y2Title, font, lang: ctx.lang }) : null;
  const showValues = (stacked || bars.length === 1) && kind !== 'combo' && (spec.values ?? (bars.length === 1 && labels.length <= 12));
  const layout = barLayout(labels.length, stacked ? 1 : bars.length, ctx.type);
  const marks = [];
  if (bars.length) marks.push(verticalBars({ labels, series: bars, colors, y: left.y, stacked, showValues, unit, decimals: spec.decimals, layout }));
  const stretched = [];
  const baseline = left.y(Math.max(leftDomain.lo, 0));
  let below = labels.map(() => 0);
  lines.forEach((s, li) => {
    const color = colors[bars.length + li].hex;
    const y = rightAxis ? right.y : left.y;
    if (kind === 'area') {
      const tops = s.values.map((v, i) => (Number.isFinite(v) ? (stackedArea ? below[i] + v : v) : Number.NaN));
      const points = tops.map((v, i) => (Number.isFinite(v) ? [(i + 0.5) / labels.length, y(v)] : null));
      const floor = below.map((v, i) => [(i + 0.5) / labels.length, stackedArea ? y(v) : baseline]);
      for (const seg of segments(points.map((p, i) => (p ? [...p, i] : null)))) {
        const top = seg.map(([f, py]) => `${num(f * 1000)},${num(py)}`).join('L');
        const bottom = seg
          .map(([, , i]) => floor[i])
          .reverse()
          .map(([f, py]) => `${num(f * 1000)},${num(py)}`)
          .join('L');
        stretched.push(`<path d="M${top}L${bottom}Z" fill="${color}" fill-opacity="0.7"></path>`);
      }
      stretched.push(`<path class="fj-chart__line fj-chart__line--area" d="${linePath(points)}" stroke="${color}"></path>`);
      if (stackedArea) below = tops.map((v, i) => (Number.isFinite(v) ? v : below[i]));
    } else {
      const points = s.values.map((v, i) => (Number.isFinite(v) ? [(i + 0.5) / labels.length, y(v)] : null));
      stretched.push(`<path class="fj-chart__line" d="${linePath(points)}" stroke="${color}"></path>`);
      // A point with no neighbor draws no line, so it gets a dot of the line's width.
      points.forEach((p, i) => {
        if (p && !points[i - 1] && !points[i + 1]) marks.push(`<circle cx="${pct(p[0])}" cy="${num(p[1])}" r="3" fill="${color}"></circle>`);
      });
    }
  });
  const lineSvg = stretched.length
    ? `<svg class="fj-chart__stretch" viewBox="0 0 1000 ${height}" preserveAspectRatio="none" width="100%" height="${height}">${stretched.join('')}</svg>`
    : '';
  const narrow = bars.length && layout.narrow ? ` style="--fj-bars-narrow:${layout.narrow}"` : '';
  const graph = `<svg class="fj-chart__graph"${narrow} width="100%" height="${height}" aria-hidden="true">${gridLines(left.values, left.y)}${lineSvg}${marks.join('')}${targetLine(spec.target, left.y)}<g class="fj-chart__xaxis">${categoryAxis(labels, height, font)}</g></svg>`;
  const titles = left.titleHtml || right?.titleHtml ? `<div class="fj-chart__axis-titles">${left.titleHtml}${right?.titleHtml ?? ''}</div>` : '';
  const body = `${titles}<div class="fj-chart__plot${right ? ' fj-chart__plot--dual' : ''}">${left.svg}${graph}${right?.svg ?? ''}</div>`;
  const legendItems = all.map((s, i) => ({ name: s.name, color: colors[i].hex, line: kind === 'combo' && i >= bars.length }));
  const tableSeries = [...bars.map((s) => ({ ...s, unit })), ...lines.map((s) => ({ ...s, unit: kind === 'combo' ? spec.unit2 ?? unit : unit }))];
  return frame({ id, spec, ctx, kind, body, legendHtml: spec.legend === 'none' ? '' : legends(legendItems, ctx.t), table: seriesTable(id, spec, labels, tableSeries, unit, ctx) });
}

function renderHorizontalBar(id, spec, ctx) {
  const labels = (spec.labels ?? []).map(String);
  const series = seriesOf(spec);
  const colors = seriesColors(series.length, ctx.palette);
  const stacked = Boolean(spec.stacked);
  const unit = spec.unit ?? '';
  const per = stacked ? 1 : series.length;
  const band = per * BAR + (per - 1) * GROUP_GAP + 16;
  const height = labels.length * band + PAD_BOTTOM;
  const totals = labels.map((_, i) => series.reduce((sum, s) => sum + Math.max(0, s.values[i] || 0), 0));
  const { hi, step } = niceDomain(stacked ? totals : series.flatMap((s) => s.values), true);
  const showValues = (stacked || series.length === 1) && (spec.values ?? true);
  const valueTexts = showValues ? labels.map((_, i) => formatNumber(stacked ? totals[i] : series[0].values[i], { unit, decimals: spec.decimals })) : [];
  const font = LABEL_PX[ctx.type];
  const valueRoom = showValues ? Math.max(...valueTexts.map((t) => textWidth(t, font))) + 10 : 0;
  const x = (v) => v / hi;
  const labelW = Math.min(168, Math.max(...labels.map((l) => textWidth(l, font))) + Y_TICK_PAD);
  const yAxis = labels.map((label, i) => `<text x="${labelW - Y_TICK_PAD}" y="${i * band + band / 2}" dy="0.32em" text-anchor="end">${esc(label)}</text>`).join('');
  const axisSvg = `<svg class="fj-chart__axis fj-chart__axis--left" width="${labelW}" height="${height}" aria-hidden="true">${yAxis}</svg>`;
  const values = tickList(0, hi, step);
  const grid = `<g class="fj-chart__grid">${values.map((v) => `<line x1="${pct(x(v))}" x2="${pct(x(v))}" y1="0" y2="${height - PAD_BOTTOM}"></line>`).join('')}</g>`;
  const base = height - PAD_BOTTOM;
  const ticks = values
    .map((v) => `<text x="${pct(x(v))}" y="${base + TICK_PAD}" dy="0.71em" text-anchor="middle">${esc(formatTick(v, hi, ctx.lang))}</text>`)
    .join('');
  const bars = labels
    .map((_, i) => {
      let cursor = 0;
      let drawn = 0;
      const rects = series
        .map((s, si) => {
          const v = Math.max(0, s.values[i] || 0);
          if (!v) return '';
          const top = i * band + 8 + (stacked ? 0 : si * (BAR + GROUP_GAP));
          const start = stacked ? cursor : 0;
          cursor += v;
          const gap = stacked && drawn > 0 ? STACK_GAP : 0;
          drawn += 1;
          const geometry = gap ? ` style="x:calc(${pct(x(start))} + ${gap}px);width:calc(${pct(x(v))} - ${gap}px)"` : ` x="${pct(x(start))}" width="${pct(x(v))}"`;
          return `<rect${geometry} y="${top}" height="${BAR}" rx="${BAR_RADIUS}" fill="${colors[si]}"></rect>`;
        })
        .join('');
      const value = showValues
        ? `<text class="fj-chart__value" x="${pct(x(stacked ? totals[i] : series[0].values[i]))}" y="${i * band + band / 2}" dx="6" dy="0.32em">${esc(valueTexts[i])}</text>`
        : '';
      return rects + value;
    })
    .join('');
  const graph = `<svg class="fj-chart__graph" width="100%" height="${height}" aria-hidden="true">${grid}${bars}<g class="fj-chart__xaxis">${ticks}</g></svg>`;
  const xTitle = spec.xTitle ? `<p class="fj-chart__axis-title fj-chart__axis-title--bottom">${esc(spec.xTitle)}</p>` : '';
  const plot = showValues ? `<div class="fj-chart__plot fj-chart__plot--values" style="--fj-value-room:${valueRoom}px">` : '<div class="fj-chart__plot">';
  const body = `${plot}${axisSvg}${graph}</div>${xTitle}`;
  const legendItems = series.map((s, i) => ({ name: s.name, color: colors[i] }));
  return frame({ id, spec, ctx, kind: 'hbar', body, legendHtml: spec.legend === 'none' ? '' : legends(legendItems, ctx.t), table: seriesTable(id, spec, labels, series, unit, ctx) });
}

function arcPath(cx, cy, r, inner, a0, a1) {
  const p = (a, rad) => [cx + rad * Math.sin(a), cy - rad * Math.cos(a)];
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const [x0, y0] = p(a0, r);
  const [x1, y1] = p(a1, r);
  const [x2, y2] = p(a1, inner);
  const [x3, y3] = p(a0, inner);
  return `M${num(x0)},${num(y0)}A${r},${r} 0 ${large} 1 ${num(x1)},${num(y1)}L${num(x2)},${num(y2)}A${inner},${inner} 0 ${large} 0 ${num(x3)},${num(y3)}Z`;
}

// d3.pie().padAngle(0.02): each arc gives up 0.01 radians on both sides, measured at the outer radius.
function renderDonut(id, spec, ctx) {
  const items = (spec.items ?? []).map((d) => ({ label: String(d.label), value: Math.max(0, Number(d.value) || 0) }));
  if (!items.length) throw new Error('needs "items": [{ "label": …, "value": … }]');
  const colors = seriesColors(items.length, ctx.palette);
  const total = items.reduce((sum, d) => sum + d.value, 0) || 1;
  const size = 260;
  const r = 96;
  const inner = 60;
  const c = size / 2;
  let angle = 0;
  const arcs = [];
  const labels = [];
  items.forEach((d, i) => {
    const share = d.value / total;
    const a0 = angle;
    const a1 = angle + share * Math.PI * 2;
    angle = a1;
    if (share >= 0.9999) arcs.push(`<path d="${arcPath(c, c, r, inner, 0, Math.PI)}${arcPath(c, c, r, inner, Math.PI, Math.PI * 2 - 1e-6)}" fill="${colors[i]}"></path>`);
    else if (share > 0) arcs.push(`<path d="${arcPath(c, c, r, inner, a0 + 0.01, a1 - 0.01)}" fill="${colors[i]}"></path>`);
    if (a1 - a0 >= Math.PI / 12) {
      const mid = (a0 + a1) / 2;
      const lx = c + (r + 6) * Math.sin(mid);
      const ly = c - (r + 6) * Math.cos(mid);
      const anchor = Math.sin(mid) > 0.1 ? 'start' : Math.sin(mid) < -0.1 ? 'end' : 'middle';
      const dy = Math.cos(mid) > 0.5 ? '0' : Math.cos(mid) < -0.5 ? '0.71em' : '0.32em';
      labels.push(`<text class="fj-chart__arc-label" x="${num(lx)}" y="${num(ly)}" dy="${dy}" text-anchor="${anchor}">${Math.round(share * 100)}%</text>`);
    }
  });
  const unit = spec.unit ?? '';
  const center = `<text class="fj-chart__donut-value" x="${c}" y="${c - 4}" text-anchor="middle">${esc(formatNumber(spec.total ?? total, { decimals: spec.decimals }))}</text><text class="fj-chart__donut-label" x="${c}" y="${c + 20}" text-anchor="middle">${esc(spec.centerLabel ?? unit)}</text>`;
  const svg = `<svg class="fj-chart__donut" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">${arcs.join('')}${labels.join('')}${center}</svg>`;
  const rows = items.map((d) => [d.label, formatNumber(d.value, { unit, decimals: spec.decimals }), `${formatNumber((d.value / total) * 100, { decimals: 1 })}%`]);
  const legendHtml = legends(items.map((d, i) => ({ name: d.label, color: colors[i] })), ctx.t, { centered: true });
  return frame({ id, spec, ctx, kind: 'donut', body: `<div class="fj-chart__donut-wrap">${svg}</div>`, legendHtml, table: dataTable(id, spec.title ?? ctx.t.chart, [spec.categoryTitle ?? '', valueTitle(spec, unit, ctx.lang), ctx.t.share], rows, ctx.t) });
}

const STATUS = {
  success: { icon: 'checkmark_circle_filled', key: 'success' },
  warning: { icon: 'warning_filled', key: 'warning' },
  danger: { icon: 'error_circle_filled', key: 'error' },
};

function meterStatus(spec, value) {
  if (spec.status) return spec.status;
  return (spec.ranges ?? []).find((r) => value <= Number(r.upTo))?.status ?? null;
}

function renderMeter(id, spec, ctx) {
  const unit = spec.unit ?? '';
  const fmt = (v) => formatNumber(v, { unit, decimals: spec.decimals });
  const title = (left, right) => `<div class="fj-meter__title"><span class="fj-meter__label">${esc(left)}</span><span class="fj-meter__value">${right}</span></div>`;
  if (Array.isArray(spec.items)) {
    const items = spec.items.map((d) => ({ label: String(d.label), value: Math.max(0, Number(d.value) || 0) }));
    const colors = seriesColors(items.length, ctx.palette);
    const used = items.reduce((sum, d) => sum + d.value, 0);
    const total = Number(spec.total) || used;
    const parts = items.map((d, i) => ({ value: d.value, color: colors[i] }));
    if (total > used) parts.push({ value: total - used, color: 'var(--colorBackgroundOverlay)', className: 'fj-meter__rest' });
    const bar = `<svg class="fj-meter__bar" width="100%" height="12" aria-hidden="true">${meterSegments(parts, total)}</svg>`;
    const right = `<b>${esc(fmt(used))}</b><span> / ${esc(fmt(total))}</span>`;
    const rows = items.map((d) => [d.label, fmt(d.value), `${formatNumber((d.value / total) * 100, { decimals: 1 })}%`]);
    return frame({
      id,
      spec,
      ctx,
      kind: 'meter',
      body: `${title(spec.label ?? '', right)}${bar}`,
      legendHtml: legends(items.map((d, i) => ({ name: d.label, color: colors[i] })), ctx.t),
      table: dataTable(id, spec.title ?? spec.label ?? ctx.t.meter, [spec.categoryTitle ?? '', valueTitle(spec, unit, ctx.lang), ctx.t.share], rows, ctx.t),
    });
  }
  const value = Number(spec.value) || 0;
  const max = Number(spec.max) || 100;
  const status = meterStatus(spec, value);
  const color = status ? ctx.palette.semantic[STATUS[status].key] : seriesColors(1, ctx.palette)[0];
  const right = spec.max !== undefined ? `<b>${esc(fmt(value))}</b><span> / ${esc(fmt(max))}</span>` : `<b>${esc(fmt(value))}</b>`;
  const clamped = Math.min(max, Math.max(0, value));
  const parts = [{ value: clamped, color }, { value: max - clamped, color: 'var(--colorBackgroundOverlay)', className: 'fj-meter__rest' }];
  const benchmark =
    spec.peak !== undefined
      ? `<div class="fj-meter__benchmark"><span class="fj-meter__triangle" style="inset-inline-start:calc(${pct(Math.min(1, Math.max(0, Number(spec.peak) / max)))} - 4px)"></span></div>`
      : '';
  const bar = `<svg class="fj-meter__bar" width="100%" height="12" aria-hidden="true">${meterSegments(parts, max)}</svg>`;
  const words = [spec.label ?? '', `${fmt(value)} / ${fmt(max)}`];
  const notes = [];
  if (spec.peak !== undefined) notes.push(`${spec.peakLabel ?? ctx.t.target} ${fmt(Number(spec.peak))}`);
  const statusHtml = status
    ? `<span class="fj-meter__status fj-meter__status--${status}"><svg data-icon="${STATUS[status].icon}" width="16"></svg>${esc(spec.statusLabel ?? ctx.t.status[status])}</span>`
    : '';
  if (status) notes.push(spec.statusLabel ?? ctx.t.status[status]);
  const helper = notes.length ? `<p class="fj-meter__helper">${statusHtml}${spec.peak !== undefined ? `<span class="fj-meter__target"><span class="fj-meter__triangle fj-meter__triangle--key" aria-hidden="true"></span>${esc(`${spec.peakLabel ?? ctx.t.target} ${fmt(Number(spec.peak))}`)}</span>` : ''}</p>` : '';
  return frame({
    id,
    spec,
    ctx,
    kind: 'meter',
    body: `<div role="img" aria-label="${esc([...words, ...notes].filter(Boolean).join(ctx.t.listSeparator))}">${title(spec.label ?? '', right)}${benchmark}${bar}</div>${helper}`,
  });
}

// Segments of one meter bar, 3px apart, in percentages of the bar so it fits any width.
function meterSegments(parts, total) {
  const shown = parts.filter((p) => p.value > 0);
  const gaps = shown.length - 1;
  let cursor = 0;
  return shown
    .map((p, i) => {
      const start = cursor / total;
      cursor += p.value;
      const width = p.value / total;
      // Each segment gives up its share of the gaps, as HorizontalBarChart scales the bars down.
      const x = `calc(${pct(start)} - ${num(start * gaps * 3)}px + ${i * 3}px)`;
      const w = `calc(${pct(width)} - ${num(width * gaps * 3)}px)`;
      return `<rect style="x:${x};width:${w}" y="0" height="12" fill="${p.color}"${p.className ? ` class="${p.className}"` : ''}></rect>`;
    })
    .join('');
}

function renderSparkline(id, spec, ctx) {
  const values = (spec.values ?? []).map(Number);
  if (!values.length) throw new Error('needs "values": […]');
  const [color] = seriesColors(1, ctx.palette);
  const width = Number(spec.width) || 80;
  const height = Number(spec.height) || 20;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const pts = values.map((v, i) => [values.length === 1 ? width / 2 : (i / (values.length - 1)) * width, 1 + (1 - (v - lo) / span) * (height - 2)]);
  const d = `M${pts.map(([x, y]) => `${num(x)},${num(y)}`).join('L')}`;
  const area = `${d}L${width},${height}L0,${height}Z`;
  const label = spec.ariaLabel ?? `${ctx.t.trend} ${values.map((v) => formatNumber(v)).join(ctx.t.listSeparator)}`;
  return `<svg class="fj-sparkline" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(label)}"><path d="${area}" fill="${color}" fill-opacity="0.2"></path><path d="${d}" fill="none" stroke="${color}" stroke-width="2"></path></svg>`;
}

const RENDERERS = {
  bar: (id, spec, ctx) => (spec.horizontal ? renderHorizontalBar(id, spec, ctx) : renderCartesian(id, spec, ctx, 'bar')),
  line: (id, spec, ctx) => renderCartesian(id, spec, ctx, 'line'),
  area: (id, spec, ctx) => renderCartesian(id, spec, ctx, 'area'),
  combo: (id, spec, ctx) => renderCartesian(id, spec, ctx, 'combo'),
  donut: renderDonut,
  meter: renderMeter,
  sparkline: renderSparkline,
};

export const CHART_TYPES = Object.keys(RENDERERS);

/** Replace each `<div data-chart="kind"><script type="application/json">{…}</script></div>` with a chart. */
export function expandCharts(html, ctx) {
  const lang = ctx.lang ?? 'ja';
  return expandSharedCharts(html, RENDERERS, { ...ctx, lang, t: words(lang) });
}
