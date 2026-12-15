/**
 * The design-system-agnostic half of the static charts, shared by the skills (src/shared/, copied
 * into each skill's scripts/shared/): reading `<div data-chart="kind"><script type="application/json">`
 * blocks, number formatting (万 / 億 on Japanese axes, K / M / B on others), tick steps, label widths, and SVG geometry
 * helpers. How a chart looks stays in each skill's charts.mjs.
 */

/** "1,234.5" in ja-JP, with a true minus sign and an optional unit. */
export function formatNumber(value, { unit = '', decimals } = {}) {
  if (!Number.isFinite(value)) return '—';
  const digits = decimals ?? (Number.isInteger(value) ? 0 : 1);
  const text = value.toLocaleString('ja-JP', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return `${text.replace('-', '−')}${unit}`;
}

/** Axis ticks: 万 / 億 (Japanese) or K / M / B (other languages) for long numbers, so a phone-width axis stays narrow. */
export function formatTick(value, top, lang = 'ja') {
  const abs = Math.abs(top);
  const short = (scale, suffix) => `${formatNumber(value / scale, { decimals: value % scale ? 1 : 0 })}${suffix}`;
  if (!/^ja\b/i.test(lang)) {
    if (abs >= 1e9) return short(1e9, 'B');
    if (abs >= 1e6) return short(1e6, 'M');
    if (abs >= 1e4) return short(1e3, 'K');
    return formatNumber(value, { decimals: Number.isInteger(value) ? 0 : 1 });
  }
  if (abs >= 1e9) return `${formatNumber(value / 1e8, { decimals: value % 1e8 ? 1 : 0 })}億`;
  if (abs >= 1e5) return `${formatNumber(value / 1e4, { decimals: value % 1e4 ? 1 : 0 })}万`;
  return formatNumber(value, { decimals: Number.isInteger(value) ? 0 : 1 });
}

/** d3's tick increment: a 1, 2 or 5 times a power of ten close to stop / count. */
export function tickStep(stop, count) {
  const raw = stop / Math.max(1, count);
  let step = 10 ** Math.floor(Math.log10(raw));
  const error = raw / step;
  if (error >= Math.sqrt(50)) step *= 10;
  else if (error >= Math.sqrt(10)) step *= 5;
  else if (error >= Math.sqrt(2)) step *= 2;
  return step;
}

/** Round ticks from lo to hi, about `count` of them. */
export function ticks(lo, hi, count) {
  const step = tickStep(hi - lo, count);
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(Number(v.toPrecision(12)));
  return out;
}

/** Estimated width in px of a label: a full em for kana and kanji, less for Latin and digits. */
export function textWidth(text, size = 12) {
  let w = 0;
  for (const ch of String(text)) {
    if (/[　-鿿＀-￯]/.test(ch)) w += size;
    else if (/[\s.,:;'|!il]/.test(ch)) w += size * 0.3;
    else w += size * 0.6;
  }
  return Math.ceil(w);
}

export const pct = (f) => `${(f * 100).toFixed(3).replace(/\.?0+$/, '')}%`;
export const num = (n) => Number(n.toFixed(2));

/** `series: [{ name, values }]`, values as numbers (null and text become NaN, a gap). */
// The data table's value column, when the chart does not name it: from the unit (件 → 件数,
// 円 → 金額, % → 割合; in English yen → Amount, % → Percent), not a bare 値 / Value.
export function valueTitle(spec, unit = spec.unit ?? '', lang = 'ja') {
  if (spec.valueTitle) return spec.valueTitle;
  if (!/^ja\b/i.test(lang)) {
    const u = unit.toLowerCase();
    if (u === '%') return 'Percent';
    if (/[¥$€£円]|yen|jpy|usd/.test(u)) return 'Amount';
    if (/^(h|hr|hrs|hours?)$|時間/.test(u)) return 'Hours';
    if (/^(min|mins|minutes?)$|^分$/.test(u)) return 'Minutes';
    if (/^(d|days?)$|^日$/.test(u)) return 'Days';
    if (/people|persons?|staff|users?|^人$/.test(u)) return 'People';
    if (/^件$|件数|cases?|items?|count|tickets?|requests?/.test(u)) return 'Count';
    return 'Value';
  }
  if (/^件$|件数/.test(unit)) return '件数';
  if (/円$/.test(unit)) return '金額';
  if (unit === '%') return '割合';
  if (unit === '人') return '人数';
  if (/時間|分|日/.test(unit)) return unit === '分' || unit === '日' ? `${unit}数` : '時間';
  return '数値';
}

export function seriesOf(spec) {
  const list = (spec.series ?? []).map((s) => ({ name: String(s.name ?? ''), values: (s.values ?? []).map((v) => (v === null ? Number.NaN : Number(v))) }));
  if (!list.length) throw new Error('needs "series": [{ "name": …, "values": […] }]');
  return list;
}

/** Point lists split where a value is missing, so a line has a gap instead of dropping to zero. */
export function segments(points) {
  const out = [];
  let current = [];
  for (const p of points) {
    if (p) current.push(p);
    else if (current.length) {
      out.push(current);
      current = [];
    }
  }
  if (current.length) out.push(current);
  return out;
}

/**
 * Replace each `<div data-chart="kind"><script type="application/json">{…}</script></div>`
 * with `renderers[kind](id, spec, ctx)`. Returns the new HTML and the problems found, one per chart.
 */
export function expandCharts(html, renderers, ctx) {
  const problems = [];
  let count = 0;
  const out = html.replace(
    /<div\b[^>]*\bdata-chart="([a-z]+)"[^>]*>\s*<script\s+type="application\/json">([\s\S]*?)<\/script>\s*<\/div>/g,
    (full, kind, json) => {
      count += 1;
      const render = renderers[kind];
      if (!render) {
        problems.push(`data-chart="${kind}" is not a chart type (${Object.keys(renderers).join(', ')})`);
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
