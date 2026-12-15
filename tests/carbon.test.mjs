import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { SKILLS } from '../scripts/build-skills.mjs';
import { antiSlop, bundle } from '../skills/carbon/scripts/bundle.mjs';
import { parseCss, shakeCss } from '../skills/carbon/scripts/shared/css.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skillDir = path.join(rootDir, 'skills', 'carbon');
const palettes = JSON.parse(fs.readFileSync(path.join(skillDir, 'assets', 'carbon-charts', 'palettes.json'), 'utf8'));

const page = (html) => html.slice(html.indexOf('<body'));
const styleOf = (html) => html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
const doc = (sections) => `<main class="cj-doc"><header class="cj-doc__header"><h1>題</h1></header>${sections}</main>`;

test('carbon is a registered skill with a Japanese SKILL.md, the IBM disclaimer and its LICENSE files', () => {
  assert.ok(SKILLS.some((skill) => skill.name === 'carbon'), 'build-skills registry lists carbon');
  const md = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
  assert.match(md, /^---\nname: carbon\n/);
  assert.match(md, /^description: .{20,}$/m);
  assert.match(md, /^license: MIT$/m);
  assert.match(md, /not affiliated with, sponsored by, or endorsed by IBM/i);
  assert.doesNotMatch(md, /https?:\/\//, 'SKILL.md points the agent at no external service');
  for (const license of ['carbon-styles/LICENSE', 'carbon-charts/LICENSE.md', 'carbon-icons/LICENSE']) {
    assert.match(fs.readFileSync(path.join(skillDir, 'assets', license), 'utf8'), /Apache License/);
  }
});

test('the tree-shaker keeps rules for used classes and drops the rest, with the custom properties they read', () => {
  const sheet = parseCss(`
    :root { --x: 1px; --unused: 2px; }
    .a { margin: var(--x); }
    .b { margin: 3px; }
    .a .b { padding: 0; }
    .a:not(.b) { color: red; }
    @media (min-width: 42rem) { .a { margin: 0; } .b { margin: 0; } }
  `);
  const [css] = shakeCss([sheet], { classes: new Set(['a']), theme: 'white' });
  assert.match(css, /\.a\s*\{\s*margin:\s*var\(--x\)/);
  assert.match(css, /--x:\s*1px/);
  assert.match(css, /\.a:not\(\.b\)/, 'a class inside :not() does not have to be on the page');
  assert.match(css, /@media \(min-width: 42rem\)\s*\{\s*\.a/);
  assert.doesNotMatch(css, /\.b\s*\{/);
  assert.doesNotMatch(css, /\.a \.b/);
  assert.doesNotMatch(css, /--unused/);
});

test('a bundled page carries the Carbon rules for the components it uses and none for the ones it does not', () => {
  const { html } = bundle({ type: 'doc', body: doc('<div class="cds--tag cds--tag--green"><span class="cds--tag__label">承認済み</span></div>') });
  const css = styleOf(html);
  assert.match(css, /\.cds--tag--green\s*\{/);
  assert.doesNotMatch(css, /\.cds--side-nav\b|\.cds--modal\b|\.cds--date-picker\b|\.cds--cc--/);
});

test('the theme switches the Carbon tokens and the color scheme', () => {
  const white = bundle({ type: 'doc', theme: 'white', body: doc('<p>本文</p>') }).html;
  const g100 = bundle({ type: 'doc', theme: 'g100', body: doc('<p>本文</p>') }).html;
  assert.match(white, /<html lang="ja" class="cds--white">/);
  assert.match(g100, /<html lang="ja" class="cds--g100">/);
  assert.match(styleOf(white), /\.cds--white\s*\{[^}]*--cds-background:\s*#ffffff/);
  assert.match(styleOf(g100), /\.cds--g100\s*\{[^}]*--cds-background:\s*#161616/);
  assert.doesNotMatch(styleOf(g100), /\.cds--white\s*\{/);
  assert.match(white, /name="color-scheme" content="light"/);
  assert.match(g100, /name="color-scheme" content="dark"/);
});

test('no output or shipped asset loads fonts from s81c.com; --fonts none drops the Google Fonts link', () => {
  const withFonts = bundle({ type: 'doc', body: doc('<p>本文</p>') }).html;
  const offline = bundle({ type: 'doc', fonts: 'none', body: doc('<p>本文</p>') }).html;
  assert.doesNotMatch(withFonts + offline, /s81c\.com|@font-face/);
  assert.match(withFonts, /fonts\.googleapis\.com\/css2\?[^"]*family=IBM\+Plex\+Sans\+JP/);
  assert.doesNotMatch(offline, /fonts\.googleapis\.com/);
  for (const file of fs.readdirSync(path.join(skillDir, 'assets'), { recursive: true })) {
    const full = path.join(skillDir, 'assets', file);
    if (fs.statSync(full).isFile()) assert.doesNotMatch(fs.readFileSync(full, 'utf8'), /s81c\.com/, `${file} names s81c.com`);
  }
});

test('tables become Carbon data tables in a scroll region; wide single-header tables label each cell for phones', () => {
  const wide = '<table><caption>売上</caption><thead><tr><th>部門</th><th>売上高</th><th>計画比</th></tr></thead><tbody><tr><td>東日本</td><td>540</td><td>106%</td></tr></tbody><tfoot><tr><td>合計</td><td>540</td><td>106%</td></tr></tfoot></table>';
  const narrow = '<table><thead><tr><th>項目</th><th>内容</th></tr></thead><tbody><tr><td>a</td><td>b</td></tr></tbody></table>';
  const body = page(bundle({ type: 'doc', body: doc(`<section class="cj-section"><h2>表</h2>${wide}${narrow}</section>`) }).html);
  assert.match(body, /<div class="cds--data-table-content" role="region" aria-label="売上" tabindex="0"><table class="cds--data-table" data-stack>/);
  assert.match(body, /<td data-label="部門">東日本<\/td><td class="cj-num" data-label="売上高">540<\/td><td class="cj-num" data-label="計画比">106%<\/td>/);
  assert.match(body, /<tfoot><tr><td data-label="部門">合計<\/td>/);
  assert.match(body, /<th scope="col"><div class="cds--table-header-label">部門<\/div><\/th>/);
  assert.match(body, /<table class="cds--data-table"><thead>/, 'a two-column table scrolls instead of stacking');
  assert.equal((body.match(/data-stack/g) ?? []).length, 1);
});

test('charts take the official Carbon Charts palette for their number of series, in light and dark themes', () => {
  for (const count of [1, 2, 3, 4, 5, 7]) {
    const series = Array.from({ length: count }, (_, i) => ({ name: `系列${i + 1}`, values: [i + 1, i + 2] }));
    const chart = `<div data-chart="bar"><script type="application/json">${JSON.stringify({ title: 'グラフ', labels: ['A', 'B'], series })}</script></div>`;
    for (const theme of ['white', 'g100']) {
      const { html, warnings } = bundle({ type: 'dashboard', theme, body: `<h1>題</h1>${chart}` });
      assert.deepEqual(warnings, []);
      const size = count > 5 ? 14 : count;
      const colors = palettes[palettes.themes[theme]].categorical[size][0];
      const body = page(html);
      const css = styleOf(html);
      for (let i = 1; i <= count; i += 1) {
        assert.match(body, new RegExp(`class="bar fill-${size}-1-${i}"`), `${count} series on ${theme}: bar ${i}`);
        assert.match(css, new RegExp(`--cds-charts-${size}-1-${i}:\\s*${colors[i - 1]}`, 'i'), `${count} series on ${theme}: color ${i}`);
      }
      assert.equal(/class="cds--cc--legend/.test(body), count > 1, 'a legend only for two or more series');
      assert.match(body, /<div class="cj-chart__table cds--visually-hidden" id="chart-1-table">/, 'every chart carries its data table');
    }
  }
});

test('bars start at zero and value labels name a single series or a stack total, never grouped bars', () => {
  const spec = (extra) =>
    `<div data-chart="bar"><script type="application/json">${JSON.stringify({ labels: ['A'], series: [{ name: 'x', values: [80] }, { name: 'y', values: [90] }], values: true, ...extra })}</script></div>`;
  const grouped = page(bundle({ type: 'dashboard', body: `<h1>題</h1>${spec({})}` }).html);
  const stacked = page(bundle({ type: 'dashboard', body: `<h1>題</h1>${spec({ stacked: true })}` }).html);
  assert.doesNotMatch(grouped, /class="cj-chart__value"/);
  assert.match(stacked, /class="cj-chart__value"[^>]*>170</);
  assert.match(grouped, /<text x="[\d.]+" dy="0.32em" text-anchor="end">0<\/text>/, 'the value axis starts at 0');
});

test('anti-slop warns about decoration Carbon does not use and about status shown by color alone', () => {
  const known = new Set(['cj-kpi__delta']);
  const warn = (body, type = 'doc') => antiSlop(`<h1>題</h1>${body}`, { type, known }).join('\n');
  assert.match(warn('<div style="background: linear-gradient(red, blue)"></div>'), /gradient/);
  assert.match(warn('<div style="box-shadow: 0 8px 24px #0003"></div>'), /heavy shadow/);
  assert.match(warn('<div style="border-radius: 8px"></div>'), /border-radius/);
  assert.match(warn('<div style="border-left: 4px solid var(--cds-border-strong)"></div>'), /thick one-side border/);
  assert.match(warn('<p>OVERVIEW</p><h2>概要</h2>'), /English kicker/);
  const warnEn = (body) => antiSlop(body, { type: 'doc', known, lang: 'en' }).join('\n');
  assert.match(warnEn('<p>Quarterly review</p><h1>Sales report</h1>'), /kicker "Quarterly review" above the page title/);
  assert.doesNotMatch(warnEn('<h1>Sales report</h1><p>Summary</p><h2>Overview</h2>'), /kicker/);
  assert.match(warn('<p>売上 🚀</p>'), /emoji/);
  assert.match(warn('<p style="color: var(--cds-support-error)">未達</p>'), /status color/);
  assert.match(warn('<p class="cj-kpi__delta">+5%</p>'), /no arrow icon/);
  assert.match(warn('<table><tr><td>1</td></tr></table>'), /without <thead>/);
  assert.match(warn('<div class="cds--made-up"></div>'), /unknown class: cds--made-up/);
  assert.equal(warn('<p>本文</p>'), '');
});

test('slides get a slide role, a footer with the page number, and the deck controls', () => {
  const body = '<section class="cj-slide cj-slide--cover cds--g100"><h1>表紙</h1></section><section class="cj-slide"><h2>結論</h2></section>';
  const { html, warnings } = bundle({ type: 'slides', title: '会議', body });
  assert.deepEqual(warnings, []);
  assert.match(html, /<section class="cj-slide" aria-roledescription="スライド" aria-label="2 \/ 2">/);
  assert.match(html, /<footer class="cj-slide__footer"><span>会議<\/span><span>2<\/span><\/footer>/);
  assert.equal((html.match(/cj-slide__footer"/g) ?? []).length, 1, 'the cover has no footer');
  assert.match(html, /data-slide-prev[\s\S]*data-slide-counter[\s\S]*data-slide-next/);
});

test('icons become the official @carbon/icons glyph; a labelled icon gets role="img" and a title', () => {
  const { html } = bundle({ type: 'doc', body: doc('<p><svg data-icon="add" width="16" height="16"></svg><svg data-icon="error--filled" width="20" height="20" aria-label="エラー"></svg></p>') });
  assert.match(html, /<svg focusable="false" preserveAspectRatio="xMidYMid meet" fill="currentColor" width="16" height="16" viewBox="0 0 32 32" aria-hidden="true" xmlns="http:\/\/www.w3.org\/2000\/svg"><path d="M17 15 17 8 15 8 15 15 8 15 8 17 15 17 15 24 17 24 17 17 24 17 24 15z"\/><\/svg>/);
  assert.match(html, /width="20" height="20" viewBox="0 0 20 20" role="img" aria-label="エラー"[^>]*>[\s\S]*?<title>エラー<\/title><\/svg>/);
});

test('the bundler CLI writes the page and reports anti-slop warnings on stderr', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'carbon-cli-'));
  try {
    fs.writeFileSync(path.join(tmpDir, 'body.html'), doc('<p>本文 ✅</p>'));
    const result = spawnSync(
      'node',
      [path.join(skillDir, 'scripts', 'bundle.mjs'), '--type', 'doc', '--title', '題', '--input', 'body.html', '--output', 'out/page.html'],
      { cwd: tmpDir, encoding: 'utf8' },
    );
    assert.equal(result.status, 0);
    assert.match(result.stdout, /Bundled carbon doc \(theme white\) -> out\/page\.html: [\d.]+ KB total, CSS [\d.]+ KB/);
    assert.match(result.stderr, /^\[anti-slop\] emoji/m);
    assert.ok(fs.existsSync(path.join(tmpDir, 'out', 'page.html')));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('the new carbon sources and shipped files contain no security scanner triggers', () => {
  const forbidden = /\b(innerHTML|outerHTML|postMessage|eval|child_process)\b|new\s+Function\s*\(|addEventListener\s*\(\s*['"]message['"]|\bfetch\s*\(/;
  const network = /process\.env|['"](node:)?(http|https|http2|net|tls|dgram|dns)['"]|\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b/;
  const files = [
    ...['src/carbon', 'src/shared', 'skills/carbon', 'samples/carbon'].filter((dir) => fs.existsSync(path.join(rootDir, dir))).flatMap((dir) =>
      fs
        .readdirSync(path.join(rootDir, dir), { recursive: true })
        .filter((file) => /\.(js|mjs|cjs|html)$/.test(file))
        .map((file) => path.join(dir, file)),
    ),
  ];
  assert.ok(files.length > 10);
  for (const file of files) {
    const text = fs.readFileSync(path.join(rootDir, file), 'utf8');
    assert.equal(text.match(forbidden)?.[0], undefined, `${file}`);
    if (!file.startsWith('samples/')) assert.equal(text.match(network)?.[0], undefined, `${file}`);
  }
});
