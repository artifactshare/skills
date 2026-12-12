#!/usr/bin/env node
/**
 * 月次指標の CSV から、対象月と前月の差・増減率を計算する。
 * 依存なし。ネットワークや外部コマンドは使わない。
 *
 * 使い方:
 *   node scripts/monthly-changes.mjs <metrics.csv> [--month YYYY-MM] [--format html|json] [--output <file>]
 *
 * CSV の形:
 *   1 行目が見出し。1 列目が月（YYYY-MM）、2 列目以降が指標（見出しが指標名）。
 *   数値の桁区切りカンマは "1,234" のように引用符で囲む。空欄は「値なし」として扱う。
 */

import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

function usage(message) {
  if (message) console.error(`エラー: ${message}`);
  console.error('使い方: node scripts/monthly-changes.mjs <metrics.csv> [--month YYYY-MM] [--format html|json] [--output <file>]');
  process.exit(1);
}

function parseArgs(argv) {
  const opts = { input: null, month: null, format: 'html', output: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--month' || arg === '--format' || arg === '--output') {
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
  if (!opts.input) usage('CSV ファイルのパスを指定してください');
  if (!['html', 'json'].includes(opts.format)) usage('--format は html か json です');
  if (opts.month !== null && !/^\d{4}-\d{2}$/.test(opts.month)) usage('--month は YYYY-MM の形です');
  return opts;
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

function toNumber(cell) {
  const s = (cell ?? '').trim().replace(/,/g, '');
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function normalizeMonth(cell) {
  const m = (cell ?? '').trim().match(/^(\d{4})[-/年](\d{1,2})月?$/);
  return m ? `${m[1]}-${m[2].padStart(2, '0')}` : null;
}

function prevMonth(ym) {
  const [y, m] = ym.split('-').map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
}

function round(n, digits) {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

export function computeChanges(rows, targetMonth = null) {
  if (rows.length < 2) throw new Error('CSV に見出し行とデータ行が必要です');
  const [header, ...data] = rows;
  const metrics = header.slice(1).map((h) => h.trim());
  const byMonth = new Map();
  for (const r of data) {
    const month = normalizeMonth(r[0]);
    if (!month) throw new Error(`月の形が読めません: "${r[0]}"（YYYY-MM で書いてください）`);
    byMonth.set(month, r.slice(1).map(toNumber));
  }
  const months = [...byMonth.keys()].sort();
  const month = targetMonth ?? months[months.length - 1];
  if (!byMonth.has(month)) throw new Error(`対象月 ${month} の行がありません`);
  const previous = prevMonth(month);
  const cur = byMonth.get(month);
  const prev = byMonth.get(previous) ?? [];
  const items = metrics.map((name, i) => {
    const value = cur[i] ?? null;
    const prevValue = prev[i] ?? null;
    const diff = value !== null && prevValue !== null ? round(value - prevValue, 4) : null;
    const pct = diff !== null && prevValue !== 0 ? round((diff / Math.abs(prevValue)) * 100, 1) : null;
    const direction = diff === null ? null : diff > 0 ? 'up' : diff < 0 ? 'down' : 'flat';
    return { metric: name, value, previous: prevValue, diff, pct, direction };
  });
  return { month, previousMonth: previous, hasPrevious: byMonth.has(previous), months, items };
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmt(n) {
  if (n === null) return '—';
  return n.toLocaleString('ja-JP', { maximumFractionDigits: 2 });
}

function fmtSigned(n, suffix = '') {
  if (n === null) return '—';
  const sign = n > 0 ? '+' : n < 0 ? '-' : '±';
  const abs = suffix === '%' ? Math.abs(n).toFixed(1) : fmt(Math.abs(n));
  return `${sign}${abs}${suffix}`;
}

const MARK = { up: '▲ ', down: '▼ ', flat: '→ ' };

export function renderHtml(result) {
  const rows = result.items
    .map((it) => {
      const mark = it.direction ? MARK[it.direction] : '';
      return `      <tr><th scope="row">${escapeHtml(it.metric)}</th><td class="num">${fmt(it.value)}</td><td class="num">${fmt(it.previous)}</td><td class="num">${mark}${fmtSigned(it.diff)}</td><td class="num">${fmtSigned(it.pct, '%')}</td></tr>`;
    })
    .join('\n');
  const summary = result.items
    .filter((it) => it.diff !== null)
    .map((it) => {
      const word = it.direction === 'up' ? '増加' : it.direction === 'down' ? '減少' : '横ばい';
      const pct = it.pct === null ? '' : `（${fmtSigned(it.pct, '%')}）`;
      return `    <li>${escapeHtml(it.metric)}：${fmt(it.value)}、前月比 ${fmtSigned(it.diff)}${pct}で${word}</li>`;
    })
    .join('\n');
  const note = result.hasPrevious ? '' : `\n  <p class="note">前月（${result.previousMonth}）のデータがないため、増減は計算していません。</p>`;
  return `<section class="mom" aria-labelledby="mom-title">
  <h2 id="mom-title">${result.month} の主要指標（前月比）</h2>${note}
  <div class="table-wrap">
    <table>
      <thead>
        <tr><th scope="col">指標</th><th scope="col" class="num">${result.month}</th><th scope="col" class="num">${result.previousMonth}</th><th scope="col" class="num">増減</th><th scope="col" class="num">増減率</th></tr>
      </thead>
      <tbody>
${rows}
      </tbody>
    </table>
  </div>
  <ul class="mom-summary">
${summary}
  </ul>
</section>
`;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  let text;
  try {
    text = fs.readFileSync(opts.input, 'utf8');
  } catch {
    usage(`CSV を読めません: ${opts.input}`);
  }
  let result;
  try {
    result = computeChanges(parseCsv(text), opts.month);
  } catch (err) {
    usage(err.message);
  }
  const out = opts.format === 'json' ? `${JSON.stringify(result, null, 2)}\n` : renderHtml(result);
  if (opts.output) {
    fs.writeFileSync(opts.output, out, 'utf8');
    console.error(`書き出しました: ${opts.output}`);
  } else {
    process.stdout.write(out);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) main();
