#!/usr/bin/env node
/**
 * 月次指標の CSV から、対象月と前月の差・増減率を計算し、指標ごとの評価（改善・悪化・注目）を付ける。
 * 依存なし。ネットワークや外部コマンドは使わない。
 *
 * 使い方:
 *   node scripts/monthly-changes.mjs <metrics.csv> [--month YYYY-MM] [--trail N] [--metrics <metrics.json>]
 *                                    [--format html|json] [--output <file>] [--no-charts]
 *
 * CSV の形:
 *   1 行目が見出し。1 列目が月（YYYY-MM）、2 列目以降が指標（見出しは「指標名（単位）」）。
 *   数値の桁区切りカンマは "1,234" のように引用符で囲む。空欄は「値なし」として扱う。
 * 指標の決まり（良い向き・評価の基準・小数の桁・増減率を出す前月の下限）は references/metrics.json から読む。
 * 単位が % か pt の指標は率として扱い、増減をポイント（pt）で示して増減率は出さない。
 * --trail が 1 以上なら、推移の表の前に指標ごとの小さなグラフ（静的な SVG）を描き、推移の表はその数値の表になる。--no-charts で描かない。
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DEFAULT_METRICS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'references', 'metrics.json');
const USAGE =
  '使い方: node scripts/monthly-changes.mjs <metrics.csv> [--month YYYY-MM] [--trail N] [--metrics <metrics.json>] [--format html|json] [--output <file>] [--no-charts]';

function usage(message) {
  if (message) console.error(`エラー: ${message}`);
  console.error(USAGE);
  process.exit(1);
}

function parseArgs(argv) {
  const opts = { input: null, month: null, format: 'html', output: null, metrics: DEFAULT_METRICS, trail: '0', charts: true };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (['--month', '--format', '--output', '--metrics', '--trail'].includes(arg)) {
      const value = argv[i + 1];
      if (value === undefined) usage(`${arg} に値がありません`);
      opts[arg.slice(2)] = value;
      i += 1;
    } else if (arg === '--no-charts') {
      opts.charts = false;
    } else if (arg.startsWith('--')) {
      usage(`不明なオプション ${arg}`);
    } else if (opts.input === null) {
      opts.input = arg;
    } else {
      usage(`余分な引数 ${arg}`);
    }
  }
  if (!opts.input) usage('CSV ファイルのパスを指定してください');
  if (!['html', 'json'].includes(opts.format)) usage('--format は html か json です');
  if (opts.month !== null && !/^\d{4}-\d{2}$/.test(opts.month)) usage('--month は YYYY-MM の形です');
  if (!/^\d{1,2}$/.test(opts.trail)) usage('--trail は 0 以上の整数です（前月より前に表へ出す月の数）');
  opts.trail = Number(opts.trail);
  return opts;
}

const BETTER = ['up', 'down', 'none'];
const RATE_UNITS = ['%', 'pt'];

export function parseMetrics(json) {
  const list = json?.metrics;
  if (!Array.isArray(list)) throw new Error('metrics.json に "metrics" の配列がありません');
  const byName = new Map();
  for (const m of list) {
    if (typeof m?.name !== 'string' || m.name.trim() === '') throw new Error('metrics.json: name のない指標があります');
    if (!BETTER.includes(m.better)) throw new Error(`metrics.json: ${m.name} の better は up / down / none のどれかです`);
    const t = m.threshold ?? {};
    for (const key of ['pct', 'diff']) {
      if (t[key] !== undefined && !(typeof t[key] === 'number' && t[key] >= 0)) {
        throw new Error(`metrics.json: ${m.name} の threshold.${key} は 0 以上の数です`);
      }
    }
    if (m.digits !== undefined && !(Number.isInteger(m.digits) && m.digits >= 0 && m.digits <= 4)) {
      throw new Error(`metrics.json: ${m.name} の digits は 0〜4 の整数です`);
    }
    if (m.minBase !== undefined && !(typeof m.minBase === 'number' && m.minBase > 0)) {
      throw new Error(`metrics.json: ${m.name} の minBase は 0 より大きい数です`);
    }
    if (RATE_UNITS.includes(m.unit) && t.pct !== undefined) {
      throw new Error(`metrics.json: ${m.name} は率の指標のため増減率を出しません。threshold は diff（pt）で書いてください`);
    }
    if (m.minBase !== undefined && t.pct !== undefined && t.diff === undefined) {
      throw new Error(`metrics.json: ${m.name} は minBase があるので threshold.diff も書いてください（前月が小さい月は増減で評価します）`);
    }
    if (byName.has(m.name)) throw new Error(`metrics.json: ${m.name} が 2 回あります`);
    byName.set(m.name, {
      name: m.name,
      unit: m.unit ?? '',
      better: m.better,
      digits: m.digits ?? null,
      minBase: m.minBase ?? null,
      threshold: { pct: t.pct ?? null, diff: t.diff ?? null },
    });
  }
  return byName;
}

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const src = text.replace(/^﻿/, '');
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        quoted = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

function normalizeMonth(cell) {
  const m = (cell ?? '').trim().match(/^(\d{4})[-/年](\d{1,2})月?$/);
  return m ? `${m[1]}-${m[2].padStart(2, '0')}` : null;
}

function shiftMonth(ym, delta) {
  const [y, m] = ym.split('-').map(Number);
  const index = y * 12 + (m - 1) + delta;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}

function round(n, digits) {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

export function splitLabel(label) {
  const m = label.match(/^(.*?)\s*[（(]([^（）()]*)[）)]\s*$/);
  return m ? { name: m[1].trim(), unit: m[2].trim() } : { name: label.trim(), unit: '' };
}

function hasRule(def) {
  return def !== null && (def.threshold.pct !== null || def.threshold.diff !== null);
}

function evaluate(def, diff, pct) {
  if (!hasRule(def) || diff === null || diff === 0) return '—';
  const { pct: pctLimit, diff: diffLimit } = def.threshold;
  const crossed = (pctLimit !== null && pct !== null && Math.abs(pct) >= pctLimit) || (diffLimit !== null && Math.abs(diff) >= diffLimit);
  if (!crossed) return '—';
  if (def.better === 'none') return '注目';
  return (def.better === 'up') === diff > 0 ? '改善' : '悪化';
}

export function computeChanges(rows, { month: targetMonth = null, trail = 0, metrics = new Map() } = {}) {
  if (rows.length < 2) throw new Error('CSV に見出し行とデータ行が必要です');
  const [header, ...data] = rows;
  if (header.length < 2) throw new Error('見出し行に指標の列がありません');
  const labels = header.slice(1).map((h) => h.trim());
  const warnings = [];
  const byMonth = new Map();
  const unreadable = new Map();
  data.forEach((r, index) => {
    const line = index + 2;
    if (r.length !== header.length) {
      throw new Error(
        `${line} 行目の列の数が見出しと違います（見出し ${header.length} 列、この行 ${r.length} 列）。` +
          'よくある原因は、引用符で囲んでいない桁区切りのカンマです（1,245 は "1,245" と書く）',
      );
    }
    const month = normalizeMonth(r[0]);
    if (!month) throw new Error(`${line} 行目の月の形が読めません: "${r[0]}"（YYYY-MM で書いてください）`);
    if (byMonth.has(month)) throw new Error(`${month} の行が 2 つあります（${line} 行目）。1 か月 1 行にしてください`);
    byMonth.set(
      month,
      r.slice(1).map((cell, i) => {
        const s = cell.trim().replace(/,/g, '');
        if (s === '') return null;
        const n = Number(s);
        if (Number.isFinite(n)) return n;
        warnings.push(`${month} の「${labels[i]}」の値「${cell.trim()}」を数として読めません。空欄として扱います`);
        unreadable.set(`${month}\t${i}`, cell.trim());
        return null;
      }),
    );
  });
  const months = [...byMonth.keys()].sort();
  const month = targetMonth ?? months[months.length - 1];
  if (!byMonth.has(month)) throw new Error(`対象月 ${month} の行がありません`);
  const previousMonth = shiftMonth(month, -1);
  const shown = Array.from({ length: trail + 2 }, (_, k) => shiftMonth(month, k - trail - 1));
  for (const m of shown.slice(0, -2)) {
    if (!byMonth.has(m)) warnings.push(`${m} の行がないため、その列は「—」になります`);
  }
  const gaps = [];
  const items = labels.map((label, i) => {
    const { name, unit: csvUnit } = splitLabel(label);
    const def = metrics.get(name) ?? null;
    if (!def) warnings.push(`「${name}」は metrics.json にないため、評価は「—」になります`);
    else if (!hasRule(def)) warnings.push(`「${name}」は metrics.json に threshold がないため、評価は「—」になります`);
    else if (def.unit && csvUnit && def.unit !== csvUnit) warnings.push(`「${name}」の単位が CSV（${csvUnit}）と metrics.json（${def.unit}）で違います`);
    const unit = csvUnit || def?.unit || '';
    const values = shown.map((m) => byMonth.get(m)?.[i] ?? null);
    shown.forEach((m, k) => {
      if (byMonth.has(m) && values[k] === null) gaps.push({ month: m, name, raw: unreadable.get(`${m}\t${i}`) ?? '' });
    });
    const value = values[values.length - 1];
    const previous = values[values.length - 2];
    const diff = value !== null && previous !== null ? round(value - previous, 4) : null;
    let noPct = null;
    if (diff !== null) {
      if (RATE_UNITS.includes(unit)) noPct = 'rate';
      else if (previous === 0) noPct = 'zero';
      else if (def?.minBase != null && Math.abs(previous) < def.minBase) noPct = 'small';
    }
    const pct = diff !== null && noPct === null ? round((diff / Math.abs(previous)) * 100, 1) : null;
    return {
      metric: label,
      name,
      unit,
      digits: def?.digits ?? null,
      values,
      value,
      previous,
      diff,
      pct,
      noPct,
      minBase: def?.minBase ?? null,
      better: def?.better ?? null,
      thresholdDiff: def?.threshold.diff ?? null,
      rated: hasRule(def),
      evaluation: evaluate(def, diff, pct),
    };
  });
  const missingMonths = shown.slice(0, -2).filter((m) => !byMonth.has(m));
  return { month, previousMonth, hasPrevious: byMonth.has(previousMonth), shownMonths: shown, missingMonths, items, gaps, warnings };
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmt(n, digits = null) {
  if (n === null) return '—';
  const fraction = digits === null ? { maximumFractionDigits: 2 } : { minimumFractionDigits: digits, maximumFractionDigits: digits };
  return n.toLocaleString('ja-JP', fraction);
}

function fmtSigned(n, digits = null, suffix = '') {
  if (n === null) return '—';
  const sign = n > 0 ? '+' : n < 0 ? '-' : '±';
  return `${sign}${fmt(Math.abs(n), digits)}${suffix}`;
}

const isRate = (it) => RATE_UNITS.includes(it.unit);

const EVAL_CLASS = { 改善: 'rating rating-better', 悪化: 'rating rating-worse', 注目: 'rating rating-notable', '—': 'rating' };

function labelHtml(it) {
  return it.unit ? `${escapeHtml(it.name)}<span class="unit">（${escapeHtml(it.unit)}）</span>` : escapeHtml(it.name);
}

function trendTable(result, charted) {
  const heads = result.shownMonths.map((m) => `<th scope="col" class="num">${m}</th>`).join('');
  const rows = result.items
    .map((it) => `      <tr><th scope="row">${labelHtml(it)}</th>${it.values.map((v) => `<td class="num">${fmt(v, it.digits)}</td>`).join('')}</tr>`)
    .join('\n');
  return `
  <div class="table-wrap">
    <table>
      <caption>${result.shownMonths[0]}〜${result.month} の推移${charted ? '（上のグラフの数値）' : ''}</caption>
      <thead>
        <tr><th scope="col">指標</th>${heads}</tr>
      </thead>
      <tbody>
${rows}
      </tbody>
    </table>
  </div>`;
}


// グラフは棒・線・点だけを SVG で描き、指標名・値・月は HTML の文字で書く（狭い画面でも文字が縮まない）。
const CHART_W = 160;
const CHART_H = 60;
const CHART_TOP = 6;
const CHART_BOTTOM = 56;
const n1 = (v) => String(Math.round(v * 10) / 10);

function withUnit(it, v) {
  const s = fmt(v, it.digits);
  return isRate(it) || !it.unit ? `${s}${it.unit}` : `${s} ${it.unit}`;
}

// 率の折れ線は 0 から描かないので、縦軸の幅を評価の基準（threshold.diff）の 2 倍より狭くしない。
// 基準に届かない小さな動きが急な線に見えないようにする。基準がない指標は 2pt を基準とみなす（幅 4pt）。
export function rateScale(values, thresholdDiff = null, unit = '') {
  const min = Math.min(...values);
  const max = Math.max(...values);
  let lo = Math.floor(min);
  const fit = Math.ceil(max) - lo;
  const span = Math.max(fit, Math.ceil(2 * (thresholdDiff ?? 2)), 1);
  lo -= Math.floor((span - fit) / 2);
  if (min >= 0) lo = Math.max(0, lo);
  if (unit === '%' && max <= 100) lo = Math.min(lo, Math.max(0, 100 - span));
  return { lo, hi: lo + span };
}

export function chartOf(it, months) {
  if (it.values.some((v) => v === null)) return null;
  const kind = isRate(it) ? 'line' : 'bar';
  const { lo, hi } = kind === 'line' ? rateScale(it.values, it.thresholdDiff, it.unit) : { lo: Math.min(0, ...it.values), hi: Math.max(0, ...it.values) || 1 };
  const y = (v) => CHART_BOTTOM - ((v - lo) / (hi - lo)) * (CHART_BOTTOM - CHART_TOP);
  const slot = CHART_W / it.values.length;
  const points = it.values.map((v, k) => ({ month: months[k], value: v, x: slot * (k + 0.5), y: y(v) }));
  return { kind, lo, hi, slot, baseline: y(Math.max(lo, Math.min(0, hi))), points };
}

function chartSvg(it, chart) {
  const last = chart.points.length - 1;
  const nowClass = it.evaluation === '悪化' ? 'mark mark-now mark-bad' : 'mark mark-now';
  const cls = (k) => (k === last ? nowClass : 'mark');
  let marks;
  if (chart.kind === 'bar') {
    const w = chart.slot * 0.5;
    marks = chart.points
      .map((p, k) => {
        const top = Math.min(p.y, chart.baseline);
        return `<rect class="${cls(k)}" x="${n1(p.x - w / 2)}" y="${n1(top)}" width="${n1(w)}" height="${n1(Math.abs(chart.baseline - p.y))}" data-value="${p.value}"/>`;
      })
      .join('');
    marks += `<line class="axis" x1="0" x2="${CHART_W}" y1="${n1(chart.baseline)}" y2="${n1(chart.baseline)}"/>`;
  } else {
    const grid = [CHART_TOP, CHART_BOTTOM].map((gy) => `<line class="grid" x1="0" x2="${CHART_W}" y1="${gy}" y2="${gy}"/>`).join('');
    const line = `<polyline class="trend-line" points="${chart.points.map((p) => `${n1(p.x)},${n1(p.y)}`).join(' ')}"/>`;
    const dots = chart.points
      .map((p, k) => `<circle class="${cls(k)}" cx="${n1(p.x)}" cy="${n1(p.y)}" r="${k === last ? 4 : 2.5}" data-value="${p.value}"/>`)
      .join('');
    marks = grid + line + dots;
  }
  const series = chart.points.map((p) => `${p.month} ${withUnit(it, p.value)}`).join('、');
  const rating = it.evaluation === '—' ? '' : `、評価は${it.evaluation}`;
  const scale = chart.kind === 'bar' ? '棒は 0 から' : `縦軸は ${chart.lo}〜${chart.hi}${it.unit}`;
  const label = `${it.name}の推移（${scale}）：${series}。当月は ${withUnit(it, it.value)}${rating}。`;
  return `<svg viewBox="0 0 ${CHART_W} ${CHART_H}" role="img" aria-label="${escapeHtml(label)}">${marks}</svg>`;
}

// 月の目盛り。6 か月までは「8月」、それより多いと数だけにし、12 か月を超えると当月から数えて間引く。
// 年が変わる 1 月には、その下に年を書く。
function ticksHtml(points) {
  const last = points.length - 1;
  const step = Math.ceil(points.length / 12);
  return points
    .map((p, k) => {
      const m = Number(p.month.slice(5));
      const text = (last - k) % step !== 0 ? '' : points.length > 6 ? String(m) : `${m}月`;
      const year = m === 1 && k > 0 ? `<span class="tick-year">${p.month.slice(0, 4)}年</span>` : '';
      return `<span${k === last ? ' class="now"' : ''}>${text}${year}</span>`;
    })
    .join('');
}

function chartFigure(it, chart) {
  const rating = it.evaluation === '—' ? '' : ` <span class="${EVAL_CLASS[it.evaluation]}">${it.evaluation}</span>`;
  const ticks = ticksHtml(chart.points);
  const scale = chart.kind === 'line' ? `\n      <p class="chart-scale">縦軸 ${chart.lo}〜${chart.hi}${escapeHtml(it.unit)}（0 からではない）</p>` : '';
  return `    <figure class="chart">
      <figcaption><span class="chart-name">${labelHtml(it)}</span><span class="chart-value">${escapeHtml(withUnit(it, it.value))}${rating}</span></figcaption>
      ${chartSvg(it, chart)}
      <div class="chart-ticks" aria-hidden="true">${ticks}</div>${scale}
    </figure>`;
}

function chartsHtml(result) {
  const drawn = result.items.map((it) => ({ it, chart: chartOf(it, result.shownMonths) }));
  const figures = drawn.filter((d) => d.chart);
  const skipped = drawn.filter((d) => !d.chart).map((d) => d.it.name);
  const skipNote = skipped.length ? `\n  <p class="note">${escapeHtml(skipped.join('、'))}は値のない月があるため、グラフを描いていません。</p>` : '';
  if (!figures.length) return skipNote;
  const [y0, m0] = result.shownMonths[0].split('-').map(Number);
  const [y1, m1] = result.month.split('-').map(Number);
  const period = y0 === y1 ? `${y0} 年 ${m0}〜${m1} 月` : `${y0} 年 ${m0} 月〜${y1} 年 ${m1} 月`;
  const kinds = new Set(figures.map((d) => d.chart.kind));
  const guide = [
    `${period}の推移です。濃い色が ${m1} 月${figures.some((d) => d.it.evaluation === '悪化') ? '、赤は悪化' : ''}です。`,
    kinds.has('bar') ? '棒は 0 から描いています。' : '',
    kinds.has('line') ? '折れ線の縦軸は 0 からではないので、範囲を各グラフの下に書いています。' : '',
  ].join('');
  return `
  <p class="chart-guide">${guide}</p>
  <div class="charts">
${figures.map((d) => chartFigure(d.it, d.chart)).join('\n')}
  </div>${skipNote}`;
}

export function renderHtml(result, { charts = true } = {}) {
  const trail = result.shownMonths.length > 2;
  const chartBlock = charts && trail ? chartsHtml(result) : '';
  const rows = result.items
    .map(
      (it) =>
        `      <tr><th scope="row">${labelHtml(it)}</th><td class="num">${fmt(it.previous, it.digits)}</td><td class="num">${fmt(it.value, it.digits)}</td><td class="num">${fmtSigned(it.diff, it.digits, isRate(it) ? 'pt' : '')}</td><td class="num">${fmtSigned(it.pct, 1, '%')}</td><td class="${EVAL_CLASS[it.evaluation]}">${it.evaluation}</td></tr>`,
    )
    .join('\n');
  const notes = [];
  const names = (reason) => result.items.filter((it) => it.noPct === reason);
  if (!result.hasPrevious) notes.push(`前月（${result.previousMonth}）のデータがないため、増減は計算していません。`);
  for (const m of result.missingMonths) notes.push(`${m} の行がないため、推移の表のその列は「—」です。`);
  for (const g of result.gaps) {
    notes.push(g.raw ? `${g.month} の${g.name}は「${g.raw}」で数として読めないため、「—」にしています。` : `${g.month} の${g.name}は値がないため、「—」にしています。`);
  }
  const rate = names('rate').map((it) => it.name);
  if (rate.length) notes.push(`${rate.join('、')}は率の指標のため、増減をポイント（pt）で示し、増減率は出していません。`);
  const zeroBase = names('zero').map((it) => it.name);
  if (zeroBase.length) notes.push(`${zeroBase.join('、')}は前月が 0 のため、増減率を出していません。`);
  for (const it of names('small')) notes.push(`${it.name}は前月が ${fmt(it.minBase)} ${it.unit}未満と小さいため、増減率を出していません。`);
  const unrated = result.items.filter((it) => !it.rated).map((it) => it.name);
  if (unrated.length) notes.push(`${unrated.join('、')}は評価の基準を決めていないため、評価を付けていません。`);
  notes.push('評価は基準を超えた変化にだけ付けます。改善・悪化は指標ごとに決めた良い向きで判断し、注目は増減に良し悪しのない指標の大きな変化です。');
  return `<section class="mom" aria-labelledby="mom-title">
  <h2 id="mom-title">主要指標</h2>
  <div class="table-wrap">
    <table>
      <caption>${result.month} の前月比</caption>
      <thead>
        <tr><th scope="col">指標</th><th scope="col" class="num">${result.previousMonth}</th><th scope="col" class="num">${result.month}</th><th scope="col" class="num">増減</th><th scope="col" class="num">増減率</th><th scope="col">評価</th></tr>
      </thead>
      <tbody>
${rows}
      </tbody>
    </table>
  </div>
${notes.map((n) => `  <p class="note">${escapeHtml(n)}</p>`).join('\n')}${chartBlock}${trail ? trendTable(result, chartBlock.includes('<figure')) : ''}
</section>
`;
}

function readOrExit(file, what) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return usage(`${what}を読めません: ${file}`);
  }
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const text = readOrExit(opts.input, 'CSV ');
  let result;
  try {
    const metrics = parseMetrics(JSON.parse(readOrExit(opts.metrics, 'metrics.json ')));
    result = computeChanges(parseCsv(text), { month: opts.month, trail: opts.trail, metrics });
  } catch (err) {
    usage(err.message);
  }
  for (const w of result.warnings) console.error(`注意: ${w}`);
  const out = opts.format === 'json' ? `${JSON.stringify(result, null, 2)}\n` : renderHtml(result, { charts: opts.charts });
  if (opts.output) {
    fs.writeFileSync(opts.output, out, 'utf8');
    console.error(`書き出しました: ${opts.output}`);
  } else {
    process.stdout.write(out);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) main();
