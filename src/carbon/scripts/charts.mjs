/**
 * Static, accessible SVG charts that wear the official Carbon Charts stylesheet.
 *
 * The markup reuses the class names Carbon Charts renders (cds--chart-holder, cds--cc--axes,
 * g.tick text, rect.chart-grid-backdrop, fill-<n>-<option>-<i>, cds--cc--legend …), so color,
 * type, grid and axis styling come from @carbon/charts CSS, not from this file.
 * Geometry follows Carbon Charts defaults: bars min(16px, band / 2) wide with 3px between grouped bars,
 * 10% headroom above the largest value, 7 axis ticks and 5 grid lines, lines 1.5px with
 * 3px hollow points, areas at 0.4 opacity, meter bars 8px (proportional 16px).
 *
 * Widths are CSS pixels or percentages of the plot, never a scaled viewBox, so 12px labels stay
 * 12px from a phone to a wide dashboard.
 */

import { escapeHtml as esc } from './markup.mjs';

const PLOT_HEIGHT = { doc: 240, dashboard: 200, slides: 320, mockup: 200 };
const TYPICAL_PLOT = { doc: 560, dashboard: 520, slides: 880, mockup: 520 }; // px, for Carbon's bar width
const NARROWEST_PLOT = 260; // px; the plot width of a chart in a 390px viewport
// Chart titles sit under the page's h1 on a dashboard or slide, under a section's h2 in a document.
const HEADING_LEVEL = { doc: 3, dashboard: 2, slides: 3, mockup: 3 };
const BAR_MAX = 16;
const BAR_GAP = 3;
const PAD_TOP = 10;
const PAD_BOTTOM = 26;

/** Pairing rule of Carbon Charts (model.setColorClassNames): over 5 series use the 14-color palette. */
export function colorClasses(count, option, palettes) {
  const size = count > 5 ? 14 : count;
  const options = palettes.light.categorical[size].length;
  const chosen = Number.isInteger(option) && option >= 1 && option <= options ? option : 1;
  return Array.from({ length: count }, (_, i) => `${size}-${chosen}-${(i % 14) + 1}`);
}

function tickStep(stop, count) {
  const raw = stop / Math.max(1, count);
  let step = 10 ** Math.floor(Math.log10(raw));
  const error = raw / step;
  if (error >= Math.sqrt(50)) step *= 10;
  else if (error >= Math.sqrt(10)) step *= 5;
  else if (error >= Math.sqrt(2)) step *= 2;
  return step;
}

function ticks(lo, hi, count) {
  const step = tickStep(hi - lo, count);
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(Number(v.toPrecision(12)));
  return out;
}

// Carbon Charts: include zero, then add 10% of the range as headroom.
function domain(values, includeZero = true) {
  const finite = values.filter(Number.isFinite);
  let lo = Math.min(...finite);
  let hi = Math.max(...finite);
  if (includeZero) {
    lo = Math.min(0, lo);
    hi = Math.max(0, hi);
  }
  if (hi === lo) hi = lo + 1;
  const pad = (hi - lo) * 0.1;
  return [lo < 0 || !includeZero ? lo - pad : lo, hi > 0 || !includeZero ? hi + pad : hi];
}

export function formatNumber(value, { unit = '', decimals } = {}) {
  if (!Number.isFinite(value)) return '—';
  const digits = decimals ?? (Number.isInteger(value) ? 0 : 1);
  const text = value.toLocaleString('ja-JP', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return `${text.replace('-', '−')}${unit}`;
}

// Axis ticks: Japanese 万 / 億 for long numbers, so a phone-width axis stays narrow.
function formatTick(value, top) {
  const abs = Math.abs(top);
  if (abs >= 1e9) return `${formatNumber(value / 1e8, { decimals: value % 1e8 ? 1 : 0 })}億`;
  if (abs >= 1e5) return `${formatNumber(value / 1e4, { decimals: value % 1e4 ? 1 : 0 })}万`;
  return formatNumber(value, { decimals: Number.isInteger(value) ? 0 : 1 });
}

function textWidth(text, size = 12) {
  let w = 0;
  for (const ch of String(text)) {
    if (/[　-鿿＀-￯]/.test(ch)) w += size;
    else if (/[\s.,:;'|!il]/.test(ch)) w += size * 0.3;
    else w += size * 0.6;
  }
  return Math.ceil(w);
}

const pct = (f) => `${(f * 100).toFixed(3).replace(/\.?0+$/, '')}%`;
const num = (n) => Number(n.toFixed(2));

function seriesOf(spec) {
  const list = (spec.series ?? []).map((s) => ({ name: String(s.name ?? ''), values: (s.values ?? []).map(Number) }));
  if (!list.length) throw new Error('needs "series": [{ "name": …, "values": […] }]');
  return list;
}

function legend(names, colors, position) {
  if (names.length < 2 || position === 'none') return '';
  const direction = position === 'side' ? 'vertical' : 'horizontal';
  const items = names
    .map(
      (name, i) =>
        `<div class="legend-item active" role="listitem"><div class="checkbox active background-${colors[i]}"></div><p>${esc(name)}</p></div>`,
    )
    .join('');
  return `<div class="cds--cc--legend ${direction} cj-chart__legend cj-chart__legend--${position}" role="list" aria-label="凡例" data-name="legend-items">${items}</div>`;
}

function dataTable(id, caption, head, rows) {
  const th = head.map((h, i) => `<th scope="col"${i ? ' class="cj-num"' : ''}><div class="cds--table-header-label">${esc(h)}</div></th>`).join('');
  const body = rows
    .map(([label, ...cells]) => `<tr><th scope="row">${esc(label)}</th>${cells.map((c) => `<td class="cj-num">${esc(c)}</td>`).join('')}</tr>`)
    .join('');
  return `<div class="cj-chart__table cds--visually-hidden" id="${id}-table"><div class="cds--data-table-content" role="region" aria-label="${esc(caption)}のデータ" tabindex="0"><table class="cds--data-table cds--data-table--sm"><caption class="cds--visually-hidden">${esc(caption)}</caption><thead><tr>${th}</tr></thead><tbody>${body}</tbody></table></div></div>`;
}

function seriesTable(id, spec, labels, series, unit) {
  const head = [spec.categoryTitle ?? '', ...series.map((s) => s.name || spec.title || '値')];
  const rows = labels.map((label, i) => [label, ...series.map((s) => formatNumber(s.values[i], { unit, decimals: spec.decimals }))]);
  return dataTable(id, spec.title ?? 'グラフ', head, rows);
}

function frame({ id, spec, ctx, kind, legendHtml = '', body, table = '' }) {
  const level = Number(spec.level) || HEADING_LEVEL[ctx.type];
  const title = spec.title
    ? `<div class="cds--cc--title"><p class="title" id="${id}-title" role="heading" aria-level="${level}">${esc(spec.title)}</p></div>`
    : '';
  const toggle = table
    ? `<button type="button" class="cds--btn cds--btn--ghost cds--btn--sm cj-chart__toggle" aria-expanded="false" aria-controls="${id}-table" data-table-toggle>データ表<svg data-icon="data-table" width="16" height="16" class="cds--btn__icon"></svg></button>`
    : '';
  const position = spec.legend ?? (ctx.type === 'doc' ? 'bottom' : 'top');
  const header = title || toggle ? `<div class="cj-chart__header">${title}${toggle}</div>` : '';
  const note = spec.note ? `<figcaption class="cj-chart__note">${esc(spec.note)}</figcaption>` : '';
  const label = spec.title ? ` aria-labelledby="${id}-title"` : ` aria-label="${esc(spec.ariaLabel ?? 'グラフ')}"`;
  return `<figure class="cds--chart-holder cj-chart cj-chart--${kind}" data-carbon-theme="${ctx.theme}"${label}><div class="cds--cc--chart-wrapper">${header}${position === 'top' ? legendHtml : ''}${body}${position === 'top' ? '' : legendHtml}${table}</div>${note}</figure>`;
}

// Value axis on the left (or right), drawn in its own fixed-width SVG next to the plot.
function valueAxis({ lo, hi, height, side, title }) {
  const labels = ticks(lo, hi, 7);
  const texts = labels.map((v) => formatTick(v, Math.max(Math.abs(lo), Math.abs(hi))));
  const width = Math.max(...texts.map((t) => textWidth(t))) + 12;
  const y = (v) => PAD_TOP + (1 - (v - lo) / (hi - lo)) * (height - PAD_TOP - PAD_BOTTOM);
  const x = side === 'left' ? width - 8 : 8;
  const anchor = side === 'left' ? 'end' : 'start';
  const domainX = side === 'left' ? width - 0.5 : 0.5;
  const tickEls = labels
    .map((v, i) => `<g class="tick" transform="translate(0,${num(y(v))})"><text x="${x}" dy="0.32em" text-anchor="${anchor}">${esc(texts[i])}</text></g>`)
    .join('');
  const svg = `<svg class="cds--cc--axes cj-chart__axis cj-chart__axis--${side}" width="${width}" height="${height}" aria-hidden="true"><g class="axis ${side}"><g class="ticks"><path class="domain" d="M${domainX},${PAD_TOP}V${height - PAD_BOTTOM}"></path>${tickEls}</g></g></svg>`;
  const titleHtml = title ? `<p class="cj-chart__axis-title cj-chart__axis-title--${side}">${esc(title)}</p>` : '';
  return { svg, titleHtml, y };
}

// Category ticks under the plot; every other label hides in narrow charts when they would collide.
function categoryTicks(labels, height) {
  const crowded = labels.length * (Math.max(...labels.map((l) => textWidth(l))) + 8) > NARROWEST_PLOT;
  return labels
    .map((label, i) => {
      const minor = crowded && i % 2 === 1 ? ' cj-tick--minor' : '';
      return `<g class="tick${minor}"><text x="${pct((i + 0.5) / labels.length)}" y="${height - PAD_BOTTOM + 9}" dy="0.71em" text-anchor="middle">${esc(label)}</text></g>`;
    })
    .join('');
}

function gridLines({ lo, hi, y, height, bands }) {
  const horizontal = ticks(lo, hi, 5)
    .map((v) => `<g class="tick"><line x1="0" x2="100%" y1="${num(y(v))}" y2="${num(y(v))}"></line></g>`)
    .join('');
  const vertical = Array.from({ length: bands }, (_, i) => `<g class="tick"><line x1="${pct((i + 0.5) / bands)}" x2="${pct((i + 0.5) / bands)}" y1="${PAD_TOP}" y2="${height - PAD_BOTTOM}"></line></g>`).join('');
  return `<rect class="chart-grid-backdrop stroked" x="0" y="${PAD_TOP}" width="100%" height="${height - PAD_TOP - PAD_BOTTOM}"></rect><g class="x grid">${vertical}</g><g class="y grid">${horizontal}</g>`;
}

function zeroLine(lo, y) {
  return lo < 0 ? `<g class="cds--cc--zero-line"><line class="domain" x1="0" x2="100%" y1="${num(y(0))}" y2="${num(y(0))}"></line></g>` : '';
}

// The x-axis line, drawn in a stretched SVG so it spans the plot at any width.
function bottomDomain(height) {
  return `<g class="cds--cc--axes"><g class="axis bottom"><svg class="cj-chart__stretch" viewBox="0 0 1000 ${height}" preserveAspectRatio="none" width="100%" height="${height}"><path class="domain" d="M0,${height - PAD_BOTTOM + 0.5}H1000" vector-effect="non-scaling-stroke"></path></svg></g></g>`;
}

function targetLine(target, y) {
  if (!target || !Number.isFinite(Number(target.value))) return '';
  const ty = num(y(Number(target.value)));
  const label = target.label ? `<text class="cj-chart__target-label" x="100%" y="${ty - 6}" text-anchor="end">${esc(target.label)}</text>` : '';
  return `<g class="cds--cc--threshold cj-chart__target"><line class="threshold-line" x1="0" x2="100%" y1="${ty}" y2="${ty}"></line>${label}</g>`;
}

// Carbon Charts: a bar is min(16px, band / 2); grouped bars share 3/4 of the band with 3px gaps.
function barLayout(bands, perBand, type) {
  const band = TYPICAL_PLOT[type] / bands;
  const width =
    perBand === 1
      ? Math.min(BAR_MAX, Math.floor(band / 2))
      : Math.max(4, Math.min(BAR_MAX, Math.floor((band * 0.75 - BAR_GAP * (perBand - 1)) / perBand)));
  const group = perBand * width + (perBand - 1) * BAR_GAP;
  const room = (NARROWEST_PLOT / bands) * 0.8;
  return { width, group, narrow: group > room ? Number((room / group).toFixed(3)) : null };
}

function verticalBars({ labels, series, colors, y, stacked, showValues, unit, decimals, layout }) {
  const bands = labels.length;
  const { width: w, group: groupW } = layout;
  const out = [];
  labels.forEach((label, i) => {
    const center = pct((i + 0.5) / bands);
    let up = 0;
    let down = 0;
    out.push('<g class="cj-bars">');
    series.forEach((s, si) => {
      const v = s.values[i];
      if (!Number.isFinite(v)) return;
      const base = stacked ? (v >= 0 ? up : down) : 0;
      const top = base + v;
      if (stacked) v >= 0 ? (up = top) : (down = top);
      const y0 = y(Math.max(base, top));
      const h = Math.abs(y(base) - y(top));
      const dx = stacked ? -w / 2 : -groupW / 2 + si * (w + BAR_GAP);
      out.push(`<rect class="bar fill-${colors[si]}" x="${center}" y="${num(y0)}" width="${w}" height="${num(Math.max(h, 0.5))}" transform="translate(${num(dx)},0)"></rect>`);
    });
    out.push('</g>');
    if (showValues) {
      const total = series.reduce((sum, s) => sum + (Number.isFinite(s.values[i]) ? s.values[i] : 0), 0);
      const v = stacked ? total : series[0].values[i];
      out.push(`<text class="cj-chart__value" x="${center}" y="${num(y(Math.max(0, v)) - 6)}" text-anchor="middle">${esc(formatNumber(v, { unit, decimals }))}</text>`);
    }
  });
  return out.join('');
}

function renderVerticalAxisChart(id, spec, ctx, kind) {
  const labels = (spec.labels ?? []).map(String);
  const bars = kind === 'combo' ? seriesOf({ series: spec.bars }) : kind === 'line' || kind === 'area' ? [] : seriesOf(spec);
  const lines = kind === 'combo' ? seriesOf({ series: spec.lines }) : kind === 'line' || kind === 'area' ? seriesOf(spec) : [];
  const all = [...bars, ...lines];
  const colors = colorClasses(all.length, spec.option, ctx.palettes);
  const unit = spec.unit ?? '';
  const height = Number(spec.height) || PLOT_HEIGHT[ctx.type];
  const stacked = Boolean(spec.stacked) && kind === 'bar';
  const rightAxis = kind === 'combo' && Boolean(spec.y2Title || spec.unit2);
  const barValues = stacked ? labels.map((_, i) => bars.reduce((sum, s) => sum + Math.max(0, s.values[i] || 0), 0)) : bars.flatMap((s) => s.values);
  const leftValues = rightAxis ? barValues : [...barValues, ...lines.flatMap((s) => s.values)];
  if (spec.target) leftValues.push(Number(spec.target.value));
  // Bars and areas always start at zero; a line may crop its baseline with "includeZero": false.
  const includeZero = kind !== 'line' || spec.includeZero !== false;
  const [lo, hi] = domain(leftValues, includeZero);
  const left = valueAxis({ lo, hi, height, side: 'left', title: spec.yTitle });
  let right = null;
  let yRight = left.y;
  if (rightAxis) {
    const [rlo, rhi] = domain(lines.flatMap((s) => s.values), spec.includeZero !== false);
    right = valueAxis({ lo: rlo, hi: rhi, height, side: 'right', title: spec.y2Title });
    yRight = right.y;
  }
  // Value labels name one bar per category: a single series or a stack total, never grouped bars.
  const showValues = (stacked || bars.length === 1) && (spec.values ?? (bars.length === 1 && kind === 'bar' && labels.length <= 12));
  const layout = barLayout(labels.length, stacked ? 1 : bars.length, ctx.type);
  const marks = [];
  if (bars.length) marks.push(`<g class="cds--cc--simple-bar">${verticalBars({ labels, series: bars, colors, y: left.y, stacked, showValues, unit, decimals: spec.decimals, layout })}</g>`);
  lines.forEach((s, li) => {
    const color = colors[bars.length + li];
    const y = kind === 'combo' && rightAxis ? yRight : left.y;
    const points = s.values.map((v, i) => (Number.isFinite(v) ? [(i + 0.5) / labels.length, y(v)] : null));
    const segments = [];
    let current = [];
    for (const p of points) {
      if (p) current.push(p);
      else if (current.length) {
        segments.push(current);
        current = [];
      }
    }
    if (current.length) segments.push(current);
    const d = segments.map((seg) => `M${seg.map(([f, py]) => `${num(f * 1000)},${num(py)}`).join('L')}`).join('');
    const area =
      kind === 'area'
        ? segments
            .map((seg) => `<path class="area fill-${color}" opacity="0.4" d="M${num(seg[0][0] * 1000)},${num(y(Math.max(lo, 0)))}L${seg.map(([f, py]) => `${num(f * 1000)},${num(py)}`).join('L')}L${num(seg.at(-1)[0] * 1000)},${num(y(Math.max(lo, 0)))}Z"></path>`)
            .join('')
        : '';
    const dots = points
      .filter(Boolean)
      .map(([f, py]) => `<circle class="dot unfilled stroke-${color}" cx="${pct(f)}" cy="${num(py)}" r="3"></circle>`)
      .join('');
    marks.push(
      `<svg class="cj-chart__stretch" viewBox="0 0 1000 ${height}" preserveAspectRatio="none" width="100%" height="${height}">${area}<path class="line stroke-${color}" d="${d}" vector-effect="non-scaling-stroke"></path></svg><g class="cds--cc--scatter">${dots}</g>`,
    );
  });
  const narrow = bars.length && layout.narrow ? ` style="--cj-bars-narrow:${layout.narrow}"` : '';
  const graph = `<svg class="cj-chart__graph cds--cc--grid cds--cc--line"${narrow} width="100%" height="${height}" aria-hidden="true">${gridLines({ lo, hi, y: left.y, height, bands: labels.length })}${zeroLine(lo, left.y)}${bottomDomain(height)}${marks.join('')}${targetLine(spec.target, left.y)}<g class="cds--cc--axes"><g class="axis bottom"><g class="ticks">${categoryTicks(labels, height)}</g></g></g></svg>`;
  const titles = left.titleHtml || right?.titleHtml ? `<div class="cj-chart__axis-titles">${left.titleHtml}${right?.titleHtml ?? ''}</div>` : '';
  const body = `${titles}<div class="cj-chart__plot${right ? ' cj-chart__plot--dual' : ''}">${left.svg}${graph}${right?.svg ?? ''}</div>`;
  const tableSeries = all.map((s) => ({ ...s, name: s.name }));
  const table = seriesTable(id, spec, labels, tableSeries, unit);
  return frame({ id, spec, ctx, kind, legendHtml: legend(all.map((s) => s.name), colors, spec.legend ?? (ctx.type === 'doc' ? 'bottom' : 'top')), body, table });
}

function renderHorizontalBar(id, spec, ctx) {
  const labels = (spec.labels ?? []).map(String);
  const series = seriesOf(spec);
  const colors = colorClasses(series.length, spec.option, ctx.palettes);
  const stacked = Boolean(spec.stacked);
  const unit = spec.unit ?? '';
  const per = stacked ? 1 : series.length;
  const barH = per === 1 ? BAR_MAX : Math.min(BAR_MAX, 12);
  const band = per * barH + (per - 1) * BAR_GAP + 16;
  const height = labels.length * band + PAD_BOTTOM;
  const totals = labels.map((_, i) => series.reduce((sum, s) => sum + Math.max(0, s.values[i] || 0), 0));
  const [, hi] = domain(stacked ? totals : series.flatMap((s) => s.values), true);
  const showValues = (stacked || series.length === 1) && (spec.values ?? true);
  // Value labels sit in a column of their own to the right of the plot.
  const valueTexts = showValues ? labels.map((_, i) => formatNumber(stacked ? totals[i] : series[0].values[i], { unit, decimals: spec.decimals })) : [];
  const valueRoom = showValues ? Math.max(...valueTexts.map((t) => textWidth(t))) + 10 : 0;
  const x = (v) => v / hi;
  const labelW = Math.min(160, Math.max(...labels.map((l) => textWidth(l))) + 12);
  const yAxis = labels
    .map((label, i) => `<g class="tick"><text x="${labelW - 8}" y="${i * band + band / 2}" dy="0.32em" text-anchor="end">${esc(label)}</text></g>`)
    .join('');
  const axisSvg = `<svg class="cds--cc--axes cj-chart__axis cj-chart__axis--left" width="${labelW}" height="${height}" aria-hidden="true"><g class="axis left"><g class="ticks"><path class="domain" d="M${labelW - 0.5},0V${height - PAD_BOTTOM}"></path>${yAxis}</g></g></svg>`;
  const tickValues = ticks(0, hi, 5);
  const grid = `<rect class="chart-grid-backdrop stroked" x="0" y="0" width="100%" height="${height - PAD_BOTTOM}"></rect><g class="x grid">${tickValues
    .map((v) => `<g class="tick"><line x1="${pct(x(v))}" x2="${pct(x(v))}" y1="0" y2="${height - PAD_BOTTOM}"></line></g>`)
    .join('')}</g>`;
  const ticksHtml = ticks(0, hi, 7)
    .filter((v) => x(v) <= 1)
    .map((v, i, list) => {
      const minor = list.length > 5 && i % 2 === 1 ? ' cj-tick--minor' : '';
      return `<g class="tick${minor}"><text x="${pct(x(v))}" y="${height - PAD_BOTTOM + 9}" dy="0.71em" text-anchor="middle">${esc(formatTick(v, hi))}</text></g>`;
    })
    .join('');
  const bars = labels
    .map((_, i) => {
      let cursor = 0;
      const rects = series
        .map((s, si) => {
          const v = Math.max(0, s.values[i] || 0);
          const top = i * band + 8 + (stacked ? 0 : si * (barH + BAR_GAP));
          const start = stacked ? cursor : 0;
          cursor += v;
          return `<rect class="bar fill-${colors[si]}" x="${pct(x(start))}" y="${top}" width="${pct(x(v))}" height="${barH}"></rect>`;
        })
        .join('');
      const value = showValues
        ? `<text class="cj-chart__value" x="${pct(x(stacked ? totals[i] : series[0].values[i]))}" y="${i * band + band / 2}" dx="6" dy="0.32em">${esc(valueTexts[i])}</text>`
        : '';
      return rects + value;
    })
    .join('');
  const graph = `<svg class="cj-chart__graph cds--cc--grid" width="100%" height="${height}" aria-hidden="true">${grid}<g class="cds--cc--simple-bar">${bars}</g>${bottomDomain(height)}<g class="cds--cc--axes"><g class="axis bottom"><g class="ticks">${ticksHtml}</g></g></g></svg>`;
  const xTitle = spec.xTitle ? `<p class="cj-chart__axis-title cj-chart__axis-title--bottom">${esc(spec.xTitle)}</p>` : '';
  const plotAttrs = showValues ? ` class="cj-chart__plot cj-chart__plot--values" style="--cj-value-room:${valueRoom}px"` : ' class="cj-chart__plot"';
  const body = `<div${plotAttrs}>${axisSvg}${graph}</div>${xTitle}`;
  return frame({
    id,
    spec,
    ctx,
    kind: 'hbar',
    legendHtml: legend(series.map((s) => s.name), colors, spec.legend ?? (ctx.type === 'doc' ? 'bottom' : 'top')),
    body,
    table: seriesTable(id, spec, labels, series, unit),
  });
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

function renderDonut(id, spec, ctx) {
  const items = (spec.items ?? []).map((d) => ({ label: String(d.label), value: Math.max(0, Number(d.value) || 0) }));
  const colors = colorClasses(items.length, spec.option, ctx.palettes);
  const total = items.reduce((sum, d) => sum + d.value, 0) || 1;
  const size = 240;
  const r = 84;
  const inner = r - 24;
  const c = size / 2;
  let angle = 0;
  const slices = [];
  const labels = [];
  items.forEach((d, i) => {
    const share = d.value / total;
    const a0 = angle;
    const a1 = angle + share * Math.PI * 2;
    angle = a1;
    if (share >= 0.9999) slices.push(`<path class="slice fill-${colors[i]}" d="${arcPath(c, c, r, inner, 0, Math.PI)}${arcPath(c, c, r, inner, Math.PI, Math.PI * 2 - 1e-6)}"></path>`);
    else slices.push(`<path class="slice fill-${colors[i]}" d="${arcPath(c, c, r, inner, a0 + 0.007, a1 - 0.007)}"></path>`);
    if (share >= 0.04) {
      const mid = (a0 + a1) / 2;
      const lx = c + (r + 16) * Math.sin(mid);
      const ly = c - (r + 16) * Math.cos(mid);
      labels.push(`<text class="pie-label" x="${num(lx)}" y="${num(ly)}" dy="0.32em" text-anchor="middle">${Math.round(share * 100)}%</text>`);
    }
  });
  const unit = spec.unit ?? '';
  const center = `<g class="center"><text class="donut-figure" x="${c}" y="${c}" text-anchor="middle" style="font-size:24px">${esc(formatNumber(spec.total ?? total, { decimals: spec.decimals }))}</text><text class="donut-title" x="${c}" y="${c + 20}" text-anchor="middle" style="font-size:14px">${esc(spec.centerLabel ?? unit)}</text></g>`;
  const svg = `<svg class="cds--cc--donut cj-chart__donut" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><g class="slices">${slices.join('')}</g><g class="labels">${labels.join('')}</g>${center}</svg>`;
  const legendHtml = legend(items.map((d) => d.label), colors, 'side');
  const body = `<div class="cj-chart__donut-layout">${svg}${legendHtml}</div>`;
  const rows = items.map((d) => [d.label, formatNumber(d.value, { unit, decimals: spec.decimals }), `${formatNumber((d.value / total) * 100, { decimals: 1 })}%`]);
  return frame({ id, spec: { ...spec, legend: 'none' }, ctx, kind: 'donut', body, table: dataTable(id, spec.title ?? 'グラフ', [spec.categoryTitle ?? '', '値', '構成比'], rows) });
}

// Status marks of the Carbon Charts meter title (MeterTitle.getStatusIconPathString).
const STATUS_PATH = {
  success: 'M6.875 11.3125 3.75 8.1875 4.74375 7.25 6.875 9.34375 11.50625 4.75 12.5 5.7375 Z',
  danger: 'M10.7 11.5 4.5 5.3 5.3 4.5 11.5 10.7 Z',
  warning:
    'M7.9375,11.125 C7.41973305,11.125 7,11.544733 7,12.0625 C7,12.580267 7.41973305,13 7.9375,13 C8.45526695,13 8.875,12.580267 8.875,12.0625 C8.875,11.544733 8.45526695,11.125 7.9375,11.125 M7.3125, 3 8.5625, 3 8.5625, 9.875 7.3125, 9.875, 7.3125, 3 Z',
};
const STATUS_TEXT = { success: '良好', warning: '注意', danger: '要対応' };

function meterStatus(spec, value) {
  if (spec.status) return spec.status;
  const range = (spec.ranges ?? []).find((r) => value <= Number(r.upTo));
  return range?.status ?? null;
}

// Carbon meter title: the label, then the value right after it (proportional: the total at the right end).
function meterTitle(label, value, { status = null, valueAtEnd = false } = {}) {
  const indicator = status
    ? `<svg x="100%" y="0" overflow="visible"><g class="status-indicator status--${status}" transform="translate(-8,0)"><circle class="status" r="8" cx="0" cy="8"></circle><path class="innerFill" transform="translate(-8,0)" d="${STATUS_PATH[status]}"></path></g></svg>`
    : '';
  const valueX = valueAtEnd ? 'x="100%" text-anchor="end"' : `x="${label ? textWidth(label, 16) + 8 : 0}"`;
  const valueClass = valueAtEnd ? 'proportional-meter-total' : 'percent-value';
  return `<svg class="cds--cc--meter-title cj-meter__title" width="100%" height="20" aria-hidden="true"><text class="meter-title" x="0" y="1em">${esc(label)}</text><text class="${valueClass}" ${valueX} y="1em">${esc(value)}</text>${indicator}</svg>`;
}

function renderMeter(id, spec, ctx) {
  const unit = spec.unit ?? '';
  const fmt = (v) => formatNumber(v, { unit, decimals: spec.decimals });
  if (Array.isArray(spec.items)) {
    const items = spec.items.map((d) => ({ label: String(d.label), value: Math.max(0, Number(d.value) || 0) }));
    const colors = colorClasses(items.length, spec.option, ctx.palettes);
    const used = items.reduce((sum, d) => sum + d.value, 0);
    const total = Number(spec.total) || used;
    let cursor = 0;
    const segments = items
      .map((d, i) => {
        const x = cursor / total;
        cursor += d.value;
        return `<rect class="value fill-${colors[i]}" x="${pct(x)}" y="0" width="${pct(d.value / total)}" height="16"></rect>`;
      })
      .join('');
    const dividers = items
      .slice(1)
      .map((_, i) => {
        const at = items.slice(0, i + 1).reduce((sum, d) => sum + d.value, 0) / total;
        return `<rect class="cj-meter__divider" x="${pct(at)}" y="0" width="2" height="16"></rect>`;
      })
      .join('');
    const title = meterTitle(spec.label ?? '', `${fmt(used)} / ${fmt(total)}`, { valueAtEnd: true });
    const bar = `<svg class="cds--cc--meter cj-meter__bar cj-meter__bar--proportional" width="100%" height="16" aria-hidden="true"><rect class="container" x="0" y="0" width="100%" height="16"></rect>${segments}${dividers}</svg>`;
    const rows = items.map((d) => [d.label, fmt(d.value), `${formatNumber((d.value / total) * 100, { decimals: 1 })}%`]);
    return frame({
      id,
      spec: { ...spec, legend: 'bottom' },
      ctx,
      kind: 'meter',
      body: `${title}${bar}`,
      legendHtml: legend(items.map((d) => d.label), colors, 'bottom'),
      table: dataTable(id, spec.title ?? spec.label ?? 'メーター', [spec.categoryTitle ?? '', '値', '構成比'], rows),
    });
  }
  const value = Number(spec.value) || 0;
  const max = Number(spec.max) || 100;
  const status = meterStatus(spec, value);
  const [color] = colorClasses(1, spec.option, ctx.palettes);
  const right = spec.max ? `${fmt(value)} / ${fmt(max)}` : fmt(value);
  const at = (v) => pct(Math.min(1, Math.max(0, v / max)));
  const peak = spec.peak !== undefined ? `<line class="peak" x1="${at(spec.peak)}" x2="${at(spec.peak)}" y1="0" y2="8"></line>` : '';
  const bar = `<svg class="cds--cc--meter cj-meter__bar" width="100%" height="8" aria-hidden="true"><rect class="container" x="0" y="0" width="100%" height="8"></rect><line class="rangeIndicator" x1="100%" x2="100%" y1="0" y2="8"></line><rect class="value ${status ? `status--${status}` : `fill-${color}`}" x="0" y="0" width="${at(value)}" height="8"></rect>${peak}</svg>`;
  const words = [spec.label ?? '', right];
  if (spec.peak !== undefined) words.push(`${spec.peakLabel ?? '目標'} ${fmt(Number(spec.peak))}`);
  if (status) words.push(spec.statusLabel ?? STATUS_TEXT[status]);
  const helper = spec.peak !== undefined || spec.statusLabel ? `<p class="cj-meter__helper">${esc(words.slice(2).join('・'))}</p>` : '';
  return frame({
    id,
    spec,
    ctx,
    kind: 'meter',
    body: `<div role="img" aria-label="${esc(words.filter(Boolean).join('、'))}">${meterTitle(spec.label ?? '', right, { status })}${bar}</div>${helper}`,
  });
}

function renderSparkline(id, spec, ctx) {
  const values = (spec.values ?? []).map(Number);
  const [color] = colorClasses(1, spec.option, ctx.palettes);
  const height = Number(spec.height) || 40;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const pts = values.map((v, i) => [values.length === 1 ? 500 : (i / (values.length - 1)) * 1000, 3 + (1 - (v - lo) / span) * (height - 6)]);
  const d = `M${pts.map(([x, y]) => `${num(x)},${num(y)}`).join('L')}`;
  const area = `${d}L1000,${height}L0,${height}Z`;
  const label = spec.ariaLabel ?? `推移 ${values.map((v) => formatNumber(v)).join('、')}`;
  return `<div class="cds--chart-holder cj-sparkline" data-carbon-theme="${ctx.theme}"><div class="cds--cc--chart-wrapper"><svg class="cds--cc--line" viewBox="0 0 1000 ${height}" preserveAspectRatio="none" width="100%" height="${height}" role="img" aria-label="${esc(label)}"><path class="area fill-${color}" opacity="0.4" d="${area}"></path><path class="line stroke-${color}" d="${d}" vector-effect="non-scaling-stroke"></path></svg></div></div>`;
}

const RENDERERS = {
  bar: (id, spec, ctx) => (spec.horizontal ? renderHorizontalBar(id, spec, ctx) : renderVerticalAxisChart(id, spec, ctx, 'bar')),
  line: (id, spec, ctx) => renderVerticalAxisChart(id, spec, ctx, 'line'),
  area: (id, spec, ctx) => renderVerticalAxisChart(id, spec, ctx, 'area'),
  combo: (id, spec, ctx) => renderVerticalAxisChart(id, spec, ctx, 'combo'),
  donut: renderDonut,
  meter: renderMeter,
  sparkline: renderSparkline,
};

export const CHART_TYPES = Object.keys(RENDERERS);

/**
 * Replace each `<div data-chart="kind"><script type="application/json">{…}</script></div>`
 * with a rendered chart. Returns the new HTML and the problems found, one per chart.
 */
export function expandCharts(html, ctx) {
  const problems = [];
  let count = 0;
  const out = html.replace(
    /<div\b[^>]*\bdata-chart="([a-z]+)"[^>]*>\s*<script\s+type="application\/json">([\s\S]*?)<\/script>\s*<\/div>/g,
    (full, kind, json) => {
      count += 1;
      const render = RENDERERS[kind];
      if (!render) {
        problems.push(`data-chart="${kind}" is not a chart type (${CHART_TYPES.join(', ')})`);
        return full;
      }
      try {
        return render(`chart-${count}`, JSON.parse(json), ctx);
      } catch (err) {
        problems.push(`data-chart="${kind}" #${count}: ${err.message}`);
        return full;
      }
    },
  );
  return { html: out, problems };
}
