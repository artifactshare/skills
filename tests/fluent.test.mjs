import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { SKILLS } from '../scripts/build-skills.mjs';
import { antiSlop, bundle } from '../skills/fluent/scripts/bundle.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skillDir = path.join(rootDir, 'skills', 'fluent');
const palette = JSON.parse(fs.readFileSync(path.join(skillDir, 'assets', 'fluent-charts', 'palette.json'), 'utf8'));

const page = (html) => html.slice(html.indexOf('<body'));
const styleOf = (html) => html.slice(html.indexOf('<style>'), html.indexOf('</style>'));
const doc = (sections) => `<main class="fj-doc"><header class="fj-doc__header"><h1>題</h1></header>${sections}</main>`;
const chart = (kind, spec) => `<div data-chart="${kind}"><script type="application/json">${JSON.stringify(spec)}</script></div>`;

test('fluent is a registered skill with a Japanese SKILL.md, the Microsoft disclaimer and its MIT LICENSE files', () => {
  assert.ok(SKILLS.some((skill) => skill.name === 'fluent'), 'build-skills registry lists fluent');
  const md = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
  assert.match(md, /^---\nname: fluent\n/);
  assert.match(md, /^description: .{20,}$/m);
  assert.match(md, /^license: MIT$/m);
  assert.match(md, /not affiliated with, sponsored by, or endorsed by Microsoft/i);
  assert.match(md, /Segoe UI is not bundled/);
  assert.doesNotMatch(md, /https?:\/\//, 'SKILL.md points the agent at no external service');
  for (const dir of ['fluent-tokens', 'fluent-components', 'fluent-charts', 'fluent-icons']) {
    assert.match(fs.readFileSync(path.join(skillDir, 'assets', dir, 'LICENSE'), 'utf8'), /MIT License/, `${dir}/LICENSE`);
  }
});

test('a bundled page carries the Fluent rules for the components it uses and none for the ones it does not', () => {
  const { html, warnings } = bundle({ type: 'doc', body: doc('<p><span class="fui-Badge fui-Badge--tint fui-Badge--success">承認済み</span></p>') });
  assert.deepEqual(warnings, []);
  const css = styleOf(html);
  assert.match(css, /\.fui-Badge\b/);
  assert.match(css, /\.fui-Badge--tint\.fui-Badge--success\b/);
  // Variants the page does not use stay only inside :not() lists; their own rules are gone.
  assert.doesNotMatch(css, /\.fui-Badge--tint\.fui-Badge--danger\b|\.fui-Badge--outline\.fui-Badge--success\b/);
  assert.doesNotMatch(css, /\.fui-NavDrawer\b|\.fui-Tab\b|\.fui-Input\b|\.fui-Checkbox\b|\.fui-MessageBar\b|\.fui-Button\b/);
  assert.doesNotMatch(css, /--colorPaletteRedBackground1:/, 'tokens nothing reads are dropped');
});

test('the theme switches the Fluent tokens and the color scheme; a nested theme zone keeps both themes', () => {
  const light = bundle({ type: 'doc', theme: 'light', body: doc('<p>本文</p>') }).html;
  const dark = bundle({ type: 'doc', theme: 'dark', body: doc('<p>本文</p>') }).html;
  assert.match(light, /<html lang="ja" data-fluent-theme="light">/);
  assert.match(dark, /<html lang="ja" data-fluent-theme="dark">/);
  assert.match(styleOf(light), /\[data-fluent-theme="light"\]\s*\{[^}]*--colorNeutralBackground1:\s*#ffffff/);
  assert.match(styleOf(dark), /\[data-fluent-theme="dark"\]\s*\{[^}]*--colorNeutralBackground1:\s*#292929/);
  assert.doesNotMatch(styleOf(dark), /\[data-fluent-theme="light"\]\s*\{/);
  assert.doesNotMatch(styleOf(light), /\[data-fluent-theme="dark"\]\s*\{/);
  assert.match(light, /name="color-scheme" content="light"/);
  assert.match(dark, /name="color-scheme" content="dark"/);

  const deck = bundle({ type: 'slides', body: '<section class="fj-slide fj-slide--cover" data-fluent-theme="dark"><h1>表紙</h1></section><section class="fj-slide"><h2>結論</h2></section>' }).html;
  assert.match(styleOf(deck), /\[data-fluent-theme="light"\]\s*\{/);
  assert.match(styleOf(deck), /\[data-fluent-theme="dark"\]\s*\{/);
});

test('charts color their series with the DataVizPalette in order, in light and dark themes', () => {
  for (const count of [1, 2, 3, 5, 12]) {
    const series = Array.from({ length: count }, (_, i) => ({ name: `系列${i + 1}`, values: [i + 1, i + 2] }));
    for (const theme of ['light', 'dark']) {
      const { html, warnings } = bundle({ type: 'dashboard', theme, body: `<h1>題</h1>${chart('bar', { title: 'グラフ', labels: ['A', 'B'], series })}` });
      assert.deepEqual(warnings, []);
      const body = page(html);
      const fills = [...body.matchAll(/<g class="fj-bars">([\s\S]*?)<\/g>/g)][0][1].match(/fill="(#[0-9a-f]{6})"/g).map((m) => m.slice(6, -1));
      assert.deepEqual(fills, palette.qualitative.slice(0, count).map((entry) => entry[theme]), `${count} series on ${theme}`);
      assert.equal(/class="fj-legends/.test(body), count > 1, 'a legend only for two or more series');
      assert.match(body, /<div class="fj-chart__table fj-visually-hidden" id="chart-1-table">/, 'every chart carries its data table');
    }
  }
  assert.notEqual(palette.qualitative[10].light, palette.qualitative[10].dark, 'the palette has theme-specific colors');
});

test('bars start at zero with the rounded corners of Fluent charts; value labels name a single series or a stack total', () => {
  const spec = (extra) => chart('bar', { labels: ['A'], series: [{ name: 'x', values: [80] }, { name: 'y', values: [90] }], ...extra });
  const grouped = page(bundle({ type: 'dashboard', body: `<h1>題</h1>${spec({ values: true })}` }).html);
  const stacked = page(bundle({ type: 'dashboard', body: `<h1>題</h1>${spec({ stacked: true, values: true })}` }).html);
  assert.match(grouped, /<text x="[\d.]+" y="[\d.]+" dy="0.32em" text-anchor="end">0<\/text>/, 'the value axis starts at 0');
  assert.match(grouped, /<rect [^>]*rx="3"/);
  assert.doesNotMatch(grouped, /class="fj-chart__value"/);
  assert.match(stacked, /class="fj-chart__value"[^>]*>170</);
});

test('tables become Fluent tables in a scroll region; wide single-header tables label each cell for phones', () => {
  const wide = '<table><caption>売上</caption><thead><tr><th>部門</th><th>売上高</th><th>計画比</th></tr></thead><tbody><tr><td>東日本</td><td>540</td><td>106%</td></tr></tbody></table>';
  const narrow = '<table data-size="small"><thead><tr><th>項目</th><th>内容</th></tr></thead><tbody><tr><td>a</td><td>b</td></tr></tbody></table>';
  const body = page(bundle({ type: 'doc', body: doc(`<section class="fj-section"><h2>表</h2>${wide}${narrow}</section>`) }).html);
  assert.match(body, /<div class="fj-table" role="region" aria-label="売上" tabindex="0"><table class="fui-Table" data-stack>/);
  assert.match(body, /<td class="fui-TableCell" data-label="部門">東日本<\/td><td class="fui-TableCell fj-num" data-label="売上高">540<\/td>/);
  assert.match(body, /<th class="fui-TableHeaderCell" scope="col"><div class="fui-TableHeaderCell__button">部門<\/div><\/th>/);
  assert.match(body, /<tr class="fui-TableRow fui-TableRow--small">/, 'data-size="small" gives the small rows');
  assert.equal((body.match(/data-stack/g) ?? []).length, 1, 'a two-column table scrolls instead of stacking');
});

test('Avatar takes the color and initials Fluent UI computes from the name; kana and kanji names get the person icon', () => {
  // getHashCode and the 30 named colors of @fluentui/react-avatar.
  const colors = ['dark-red', 'cranberry', 'red', 'pumpkin', 'peach', 'marigold', 'gold', 'brass', 'brown', 'forest', 'seafoam', 'dark-green', 'light-teal', 'teal', 'steel', 'blue', 'royal-blue', 'cornflower', 'navy', 'lavender', 'purple', 'grape', 'lilac', 'pink', 'magenta', 'plum', 'beige', 'mink', 'platinum', 'anchor'];
  const hash = (text) => {
    let code = 0;
    for (let i = text.length - 1; i >= 0; i -= 1) {
      const ch = text.charCodeAt(i);
      const shift = i % 8;
      code ^= (ch << shift) + (ch >> (8 - shift));
    }
    return code;
  };
  const avatar = (name) => `<span class="fui-Avatar fui-Avatar--colorful" aria-label="${name}"></span>`;
  const { html, warnings } = bundle({ type: 'doc', body: doc(`<p>${avatar('Taro Yamada')}${avatar('鈴木 一郎')}</p>`) });
  assert.deepEqual(warnings, []);
  const body = page(html);
  assert.match(body, new RegExp(`class="fui-Avatar fui-Avatar--${colors[hash('Taro Yamada') % 30]}" aria-label="Taro Yamada" role="img"><span class="fui-Avatar__initials" aria-hidden="true">TY</span>`));
  assert.match(body, new RegExp(`class="fui-Avatar fui-Avatar--${colors[hash('鈴木 一郎') % 30]}" aria-label="鈴木 一郎" role="img"><span class="fui-Avatar__icon" aria-hidden="true"><svg`));
  assert.doesNotMatch(body, /fui-Avatar--colorful/);
});

test('the bundler fills the slots Fluent UI fills: icons, chevrons, MessageBar intent icons and the text beside a Button icon', () => {
  const body = doc(
    [
      '<button type="button" class="fui-Button fui-Button--primary"><span class="fui-Button__icon"><svg data-icon="add" width="20"></svg></span>新規申請</button>',
      '<button type="button" class="fui-Button" aria-label="お知らせ"><span class="fui-Button__icon"><svg data-icon="alert" width="20"></svg></span></button>',
      '<div class="fui-MessageBar fui-MessageBar--warning"><span class="fui-MessageBar__icon"></span><div class="fui-MessageBarBody">注意</div></div>',
      '<span class="fui-Select"><select class="fui-Select__select" aria-label="種別"><option>a</option></select><span class="fui-Select__icon"></span></span>',
      '<div role="tablist" class="fui-TabList" aria-label="切り替え"><button type="button" role="tab" class="fui-Tab" aria-selected="true"><span class="fui-Tab__content">一覧</span></button></div>',
    ].join(''),
  );
  const { html, warnings } = bundle({ type: 'mockup', body });
  assert.deepEqual(warnings, []);
  const out = page(html);
  assert.match(out, /<\/svg><\/span><span>新規申請<\/span><\/button>/, 'text beside an icon goes in a span, so the CSS can tell it from an icon-only button');
  assert.match(out, /aria-label="お知らせ"><span class="fui-Button__icon"><svg[^>]*>[\s\S]*?<\/svg><\/span><\/button>/);
  assert.match(out, /<span class="fui-MessageBar__icon"><svg fill="currentColor" aria-hidden="true" width="1em" height="1em" viewBox="0 0 20 20"/, 'the warning icon, sized by the slot as an unsized React icon is');
  assert.match(out, /<span class="fui-Select__icon"><svg /);
  assert.match(out, /<span class="fui-Tab__content">一覧<\/span><span class="fui-Tab__content--reserved-space" aria-hidden="true">一覧<\/span>/);
  assert.doesNotMatch(out, /data-icon=/, 'every icon is drawn');
});

test('anti-slop warns about decoration Fluent does not use and about status shown by color alone', () => {
  const known = new Set(['fj-kpi__delta']);
  const warn = (body) => antiSlop(`<h1>題</h1>${body}`, { type: 'doc', known }).join('\n');
  assert.match(warn('<div style="background: linear-gradient(red, blue)"></div>'), /gradient/);
  assert.match(warn('<div style="box-shadow: 0 8px 24px #0003"></div>'), /shadow tokens/);
  assert.match(warn('<div style="border-radius: 8px"></div>'), /radius token/);
  assert.match(warn('<div style="border-left: 4px solid var(--colorNeutralStroke1)"></div>'), /thick one-side border/);
  assert.match(warn('<div style="background: var(--colorBrandBackground)">x</div>'), /brand background/);
  assert.match(warn('<p style="color: var(--colorPaletteRedForeground1)">未達</p>'), /status color/);
  assert.match(warn('<p style="font-family: Arial">x</p>'), /font-family/);
  assert.match(warn('<p>OVERVIEW</p><h2>概要</h2>'), /English kicker/);
  const warnEn = (body) => antiSlop(body, { type: 'doc', known, lang: 'en' }).join('\n');
  assert.match(warnEn('<p>Quarterly review</p><h1>Sales report</h1>'), /kicker "Quarterly review" above the page title/);
  assert.doesNotMatch(warnEn('<h1>Sales report</h1><p>Summary</p><h2>Overview</h2>'), /kicker/);
  assert.match(warn('<p>売上 🚀</p>'), /emoji/);
  assert.match(warn('<p class="fj-kpi__delta">+5%</p>'), /no arrow icon/);
  assert.match(warn('<table><tr><td>1</td></tr></table>'), /without <thead>/);
  assert.match(warn('<div class="fui-MadeUp"></div>'), /unknown class: fui-MadeUp/);
  assert.equal(warn('<p>本文</p>'), '');
});

test('slides get a slide role, a footer with the page number, and the deck controls', () => {
  const body = '<section class="fj-slide fj-slide--cover" data-fluent-theme="dark"><h1>表紙</h1></section><section class="fj-slide"><h2>結論</h2></section>';
  const { html, warnings } = bundle({ type: 'slides', title: '会議', body });
  assert.deepEqual(warnings, []);
  assert.match(html, /<section class="fj-slide" aria-roledescription="スライド" aria-label="2 \/ 2">/);
  assert.match(html, /<footer class="fj-slide__footer"><span>会議<\/span><span>2<\/span><\/footer>/);
  assert.equal((html.match(/fj-slide__footer"/g) ?? []).length, 1, 'the cover has no footer');
  assert.match(html, /data-slide-prev[\s\S]*data-slide-counter[\s\S]*data-slide-next/);
});

test('no output or shipped asset loads anything from another host; no web font is bundled', () => {
  const pages = [
    bundle({ type: 'doc', body: doc('<p>本文</p>') }).html,
    ...fs.readdirSync(path.join(rootDir, 'samples', 'fluent')).filter((f) => /^sample-.+\.html$/.test(f)).map((f) => fs.readFileSync(path.join(rootDir, 'samples', 'fluent', f), 'utf8')),
  ];
  assert.ok(pages.length >= 9);
  for (const html of pages) {
    const hosts = [...html.matchAll(/https?:\/\/[^\s"')]+/g)].map((m) => m[0]).filter((url) => url !== 'http://www.w3.org/2000/svg');
    assert.deepEqual(hosts, [], 'only the SVG namespace');
    assert.doesNotMatch(html, /@font-face|@import|<link\b|\bsrc="(?!data:)/);
  }
  for (const file of fs.readdirSync(path.join(skillDir, 'assets'), { recursive: true })) {
    const full = path.join(skillDir, 'assets', file);
    if (fs.statSync(full).isFile() && /\.(css|js)$/.test(file)) assert.doesNotMatch(fs.readFileSync(full, 'utf8'), /@font-face|url\(\s*['"]?https?:/, `${file}`);
  }
});

test('the bundler CLI writes the page and reports anti-slop warnings on stderr', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'fluent-cli-'));
  try {
    fs.writeFileSync(path.join(tmpDir, 'body.html'), doc('<p>本文 ✅</p>'));
    const result = spawnSync(
      'node',
      [path.join(skillDir, 'scripts', 'bundle.mjs'), '--type', 'doc', '--theme', 'dark', '--title', '題', '--input', 'body.html', '--output', 'out/page.html'],
      { cwd: tmpDir, encoding: 'utf8' },
    );
    assert.equal(result.status, 0);
    assert.match(result.stdout, /Bundled fluent doc \(theme dark\) -> out\/page\.html: [\d.]+ KB total, CSS [\d.]+ KB/);
    assert.match(result.stderr, /^\[anti-slop\] emoji/m);
    assert.ok(fs.existsSync(path.join(tmpDir, 'out', 'page.html')));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('the fluent sources and shipped files contain no security scanner triggers', () => {
  const forbidden = /\b(innerHTML|outerHTML|postMessage|eval|child_process)\b|new\s+Function\s*\(|addEventListener\s*\(\s*['"]message['"]|\bfetch\s*\(/;
  const network = /process\.env|['"](node:)?(http|https|http2|net|tls|dgram|dns)['"]|\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b/;
  const files = ['src/fluent', 'skills/fluent', 'samples/fluent'].flatMap((dir) =>
    fs
      .readdirSync(path.join(rootDir, dir), { recursive: true })
      .filter((file) => /\.(js|mjs|cjs|html)$/.test(file))
      .map((file) => path.join(dir, file)),
  );
  assert.ok(files.length > 20);
  for (const file of files) {
    const text = fs.readFileSync(path.join(rootDir, file), 'utf8');
    assert.equal(text.match(forbidden)?.[0], undefined, `${file}`);
    if (!file.startsWith('samples/')) assert.equal(text.match(network)?.[0], undefined, `${file}`);
  }
  const skillMd = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8') + fs.readFileSync(path.join(rootDir, 'src', 'fluent', 'web', 'SKILL.md'), 'utf8');
  assert.doesNotMatch(skillMd, /\b(upload|publish)\b|アップロード|\bMCP\b|https?:\/\//i, 'SKILL.md keeps to local file generation');
});
