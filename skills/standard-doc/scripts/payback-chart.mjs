#!/usr/bin/env node
/**
 * 提案書の「費用と回収の計算」の表から、累積費用と累積効果の推移を描いた回収のグラフ（静的な SVG と HTML の文字）を作る。
 * 数字は表から読むので、グラフと表の数字は必ず同じになる。表の「毎月の差し引き」「回収する月」が計算と合わなければ止まる。
 * 依存なし。ネットワークや外部コマンドは使わない。
 *
 * 使い方:
 *   node scripts/payback-chart.mjs <proposal.html> [--months N] [--trial N] [--output <file>]
 *
 * 表から読む行（見出しは skeleton-proposal.html のまま）:
 *   初期費用・毎月の費用・毎月の効果（必須）、毎月の差し引き・回収する月・試行 N か月の費用（あれば突き合わせる）
 * --months は横軸の月数。既定は 12 か月（回収がそれより後なら、回収する月 + 2 か月）。
 * --trial N は、1〜N か月目を試行の期間として網かけで示す（試行のあと同じ条件で使い続ける場合）。
 */

import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const USAGE = '使い方: node scripts/payback-chart.mjs <proposal.html> [--months N] [--trial N] [--output <file>]';

function usage(message) {
  if (message) console.error(`エラー: ${message}`);
  console.error(USAGE);
  process.exit(1);
}

function parseArgs(argv) {
  const opts = { input: null, months: null, trial: null, output: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--months' || arg === '--trial' || arg === '--output') {
      const value = argv[i + 1];
      if (value === undefined) usage(`${arg} に値がありません`);
      opts[arg.slice(2)] = value;
      i += 1;
    } else if (arg.startsWith('--')) {
      usage(`不明なオプション ${arg}`);
    } else if (opts.input === null) {
      opts.input = arg;
    } else {
      usage(`余分な引数 ${arg}`);
    }
  }
  if (!opts.input) usage('提案書の HTML ファイルのパスを指定してください');
  if (opts.months !== null) {
    if (!/^\d{1,3}$/.test(opts.months) || Number(opts.months) < 1) usage('--months は 1 以上の整数です');
    opts.months = Number(opts.months);
  }
  if (opts.trial !== null) {
    if (!/^\d{1,3}$/.test(opts.trial) || Number(opts.trial) < 1) usage('--trial は 1 以上の整数です');
    opts.trial = Number(opts.trial);
  }
  return opts;
}

export function readTable(html) {
  const rows = new Map();
  const re = /<th scope="row">([^<]+?)\s*(?:<span class="unit">（([^）<]*)）<\/span>)?<\/th>\s*<td class="num">([^<]*)<\/td>/g;
  for (const [, label, unit, cell] of html.matchAll(re)) {
    const value = Number(cell.trim().replace(/[,+]/g, ''));
    if (cell.trim() !== '' && Number.isFinite(value)) rows.set(label.trim(), { value, unit: unit ?? '' });
  }
  const need = (label) => {
    const row = rows.get(label);
    if (!row) throw new Error(`計算の表に「${label}」の行がありません（<th scope="row">${label}<span class="unit">（万円）</span></th><td class="num">…</td> の形）`);
    return row;
  };
  const initial = need('初期費用');
  const cost = need('毎月の費用');
  const effect = need('毎月の効果');
  for (const [label, row] of [['毎月の費用', cost], ['毎月の効果', effect]]) {
    if (row.unit !== initial.unit) throw new Error(`「${label}」の単位（${row.unit}）が初期費用（${initial.unit}）と違います`);
  }
  if (initial.value < 0 || cost.value < 0 || effect.value < 0) throw new Error('初期費用・毎月の費用・毎月の効果は 0 以上の数です');
  return {
    unit: initial.unit,
    initial: initial.value,
    monthlyCost: cost.value,
    monthlyEffect: effect.value,
    net: rows.get('毎月の差し引き')?.value ?? null,
    recoveryMonth: rows.get('回収する月')?.value ?? null,
    trialCost: (n) => rows.get(`試行 ${n} か月の費用`)?.value ?? null,
  };
}

const round = (n) => Math.round(n * 100) / 100;

export function payback(table, months = null, trial = null) {
  const net = round(table.monthlyEffect - table.monthlyCost);
  if (table.net !== null && table.net !== net) {
    throw new Error(`表の「毎月の差し引き」${table.net} が、毎月の効果 − 毎月の費用 = ${net} と合いません`);
  }
  if (net <= 0) throw new Error('毎月の効果が毎月の費用以下のため、初期費用を回収しません。グラフは描かず、表と本文でそのことを書いてください');
  const crossAt = table.initial / net;
  const recovery = Math.max(1, Math.ceil(round(crossAt)));
  if (table.recoveryMonth !== null && table.recoveryMonth !== recovery) {
    throw new Error(`表の「回収する月」${table.recoveryMonth} が、初期費用 ÷ 差し引き（切り上げ）= ${recovery} と合いません`);
  }
  const span = months ?? Math.max(12, recovery + 2);
  if (span < recovery) throw new Error(`--months ${span} が回収する月（${recovery} か月目）より短いです`);
  if (trial !== null && trial >= span) throw new Error(`--trial ${trial} が横軸の月数（${span} か月）以上です`);
  const trialCost = trial === null ? null : round(table.initial + table.monthlyCost * trial);
  const stated = trial === null ? null : table.trialCost(trial);
  if (stated !== null && stated !== trialCost) {
    throw new Error(`表の「試行 ${trial} か月の費用」${stated} が、初期費用 + 毎月の費用 × ${trial} = ${trialCost} と合いません`);
  }
  const series = Array.from({ length: span + 1 }, (_, m) => ({
    month: m,
    cost: round(table.initial + table.monthlyCost * m),
    effect: round(table.monthlyEffect * m),
  }));
  return { ...table, net, months: span, crossAt, crossValue: round(table.monthlyEffect * crossAt), recovery, series, trial, trialCost };
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const fmt = (n) => n.toLocaleString('ja-JP', { maximumFractionDigits: 2 });
const n1 = (v) => String(Math.round(v * 10) / 10);

const W = 520;
const H = 180;
const TOP = 8;
const BOTTOM = 172;

export function renderChart(p) {
  const unit = escapeHtml(p.unit);
  const last = p.series[p.series.length - 1];
  const slot = W / p.series.length;
  const x = (m) => slot * (m + 0.5);
  const max = Math.max(last.cost, last.effect) || 1;
  const y = (v) => BOTTOM - (v / max) * (BOTTOM - TOP);
  const line = (key, cls) => `<polyline class="${cls}" points="${p.series.map((s) => `${n1(x(s.month))},${n1(y(s[key]))}`).join(' ')}"/>`;
  const cx = n1(x(p.crossAt));
  const cy = n1(y(p.crossValue));
  const band = p.trial === null ? '' : `<rect class="trial-band" x="${n1(x(0))}" y="0" width="${n1(x(p.trial) - x(0))}" height="${BOTTOM}"/>`;
  const svg = [
    band,
    `<line class="axis" x1="0" x2="${W}" y1="${BOTTOM}" y2="${BOTTOM}"/>`,
    `<line class="payback-rule" x1="0" x2="${cx}" y1="${cy}" y2="${cy}"/>`,
    `<line class="payback-rule" x1="${cx}" x2="${cx}" y1="${cy}" y2="${BOTTOM}"/>`,
    line('cost', 'cost-line'),
    line('effect', 'effect-line'),
    `<circle class="payback-mark" cx="${cx}" cy="${cy}" r="6"/>`,
  ].join('');
  const exact = Number.isInteger(round(p.crossAt));
  const meet = exact
    ? `${p.recovery} か月目に回収（累積がどちらも ${fmt(p.crossValue)}）`
    : `${p.recovery} か月目に回収（${p.recovery - 1}〜${p.recovery} か月目の間で累積が並ぶ）`;
  const label =
    `累積費用と累積効果の推移（${p.unit}、縦軸は 0 から、横軸は導入からの月数）。` +
    `累積費用は初期費用 ${fmt(p.initial)} から毎月 ${fmt(p.monthlyCost)} 増え、${p.months} か月目に ${fmt(last.cost)}。` +
    `累積効果は毎月 ${fmt(p.monthlyEffect)} 増え、${p.months} か月目に ${fmt(last.effect)}。${meet}。` +
    (p.trial === null ? '' : `1〜${p.trial} か月目は試行の期間で、${p.trial} か月目の累積費用は ${fmt(p.trialCost)}。`);
  // 文字は HTML で置く（SVG の文字は画面の幅に合わせて縮むため）。位置は SVG の中の割合で渡す。
  // 線の名前と値は、グラフの右の欄の線の端の高さに置く（累積効果は端の上、累積費用は端の下なので重ならない）。
  // 試行は網かけの中に、回収の値は点から左へ引いた線の上に置く。
  const at = (vx, vy) => `--x: ${n1((vx / W) * 100)}%; --y: ${n1((vy / H) * 100)}%`;
  const endWidth = Math.max(4, Math.ceil(Math.max(fmt(last.effect).length, fmt(last.cost).length) * 0.6 * 10) / 10);
  const marks = [
    `<span class="chart-label label-payback" style="${at(0, y(p.crossValue))}">${fmt(p.crossValue)}</span>`,
    p.trial === null ? '' : `<span class="chart-label label-trial" style="${at((x(0) + x(p.trial)) / 2, 0)}">試行</span>`,
  ].join('');
  const ends =
    `<span class="chart-label label-effect" style="${at(0, y(last.effect))}">累積効果<br>${fmt(last.effect)}</span>` +
    `<span class="chart-label label-cost" style="${at(0, y(last.cost))}">累積費用<br>${fmt(last.cost)}</span>`;
  const every = Math.ceil(p.series.length / 13);
  const ticks = p.series
    .map(({ month: m }) => {
      if (m === p.recovery) return `<span class="now">${m}</span>`;
      // 回収の月と最後の月は必ず書き、その隣は詰まらないよう空ける
      const near = every > 1 && (Math.abs(m - p.recovery) < every || p.months - m < every);
      return `<span>${m === p.months || (m % every === 0 && !near) ? m : ''}</span>`;
    })
    .join('');
  return `<figure class="chart chart-wide">
  <figcaption><span class="chart-name">累積の費用と効果<span class="unit">（${unit}）</span></span>${p.recovery} か月目に累積の効果が費用に追いつき、そのあとは効果が上回ります。</figcaption>
  <div class="chart-plot" style="--end-width: ${endWidth}em">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeHtml(label)}">${svg}</svg>
    <div class="chart-marks" aria-hidden="true">${marks}</div>
    <div class="chart-ends" aria-hidden="true">${ends}</div>
    <div class="chart-ticks" aria-hidden="true">${ticks}</div>
  </div>
  <p class="chart-scale">横軸は導入からの月数（か月目）、縦軸は 0 から ${fmt(max)} ${unit}</p>
</figure>
`;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  let html;
  try {
    html = fs.readFileSync(opts.input, 'utf8');
  } catch {
    usage(`HTML を読めません: ${opts.input}`);
  }
  let out;
  try {
    out = renderChart(payback(readTable(html), opts.months, opts.trial));
  } catch (err) {
    usage(err.message);
  }
  if (opts.output) {
    fs.writeFileSync(opts.output, out, 'utf8');
    console.error(`書き出しました: ${opts.output}`);
  } else {
    process.stdout.write(out);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) main();
