import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { HOUSE_STYLE_PATH, STARTER_SAMPLES_DIR, STARTER_SKILLS, houseStyleTargets, inlineHouseStyle } from '../scripts/build-skills.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skillDir = (name) => path.join(rootDir, 'skills', name);

test('each starter skill is a self-contained folder that names its editable rules', () => {
  for (const name of STARTER_SKILLS) {
    const md = fs.readFileSync(path.join(skillDir(name), 'SKILL.md'), 'utf8');
    assert.match(md, new RegExp(`^---\\nname: ${name}\\n`), `${name}: frontmatter must start with name`);
    assert.match(md, /^description: .{20,}$/m, `${name}: description is missing`);
    assert.match(md, /^## 会社に合わせて変える所$/m, `${name}: needs a "会社に合わせて変える所" section`);
    const refs = path.join(skillDir(name), 'references');
    const html = fs
      .readdirSync(refs)
      .filter((f) => f.endsWith('.html'))
      .map((f) => fs.readFileSync(path.join(refs, f), 'utf8'))
      .join('\n');
    assert.match(html, /会社に合わせて変える所/, `${name}: template must mark the editable CSS variables`);
    assert.doesNotMatch(html, /<(link|script)\b|@import|url\(\s*['"]?https?:/i, `${name}: template must not load external files`);
    assert.doesNotMatch(html, /linear-gradient|radial-gradient/, `${name}: no decorative gradients`);
    assert.match(html, /class="table-wrap"/, `${name}: tables need an overflow wrapper`);
    assert.match(md, /^## 仕上げの確認$/m, `${name}: SKILL.md must end with a self-check`);
    assert.match(html, /\.table-wrap\s*\{[^}]*overflow-x:\s*auto/, `${name}: .table-wrap must scroll horizontally`);
  }
});

test('plugin.json and README list every starter skill', () => {
  const plugin = JSON.parse(fs.readFileSync(path.join(rootDir, '.claude-plugin', 'plugin.json'), 'utf8'));
  const readme = fs.readFileSync(path.join(rootDir, 'README.md'), 'utf8');
  for (const name of STARTER_SKILLS) {
    assert.ok(plugin.skills.includes(`./skills/${name}`), `plugin.json is missing ./skills/${name}`);
    assert.ok(readme.includes(`(skills/${name}/SKILL.md)`), `README is missing a link to skills/${name}/SKILL.md`);
  }
});

test('distributed skill scripts read no environment and open no network', () => {
  const forbidden = /process\.env|['"](node:)?(http|https|http2|net|tls|dgram|dns)['"]|\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b/;
  for (const entry of fs.readdirSync(path.join(rootDir, 'skills'), { withFileTypes: true })) {
    const scriptsDir = path.join(rootDir, 'skills', entry.name, 'scripts');
    if (!entry.isDirectory() || !fs.existsSync(scriptsDir)) continue;
    for (const file of fs.readdirSync(scriptsDir, { recursive: true })) {
      if (!fs.statSync(path.join(scriptsDir, file)).isFile()) continue;
      const text = fs.readFileSync(path.join(scriptsDir, file), 'utf8');
      const match = text.match(forbidden);
      assert.equal(match, null, `Forbidden pattern "${match?.[0]}" in skills/${entry.name}/scripts/${file}`);
    }
  }
});

test('every starter template and showcase sample carries the one house stylesheet', () => {
  const css = fs.readFileSync(HOUSE_STYLE_PATH, 'utf8');
  const targets = houseStyleTargets();
  for (const name of STARTER_SKILLS) {
    assert.ok(
      targets.some(({ file }) => file === path.join(skillDir(name), 'references', 'template.html')),
      `${name}: template.html is not styled from house-style.css`,
    );
  }
  assert.equal(targets.filter(({ keepTokens }) => keepTokens).length, 3, 'expected one sample per starter in samples/starters/');
  for (const { file, keepTokens } of targets) {
    const html = fs.readFileSync(file, 'utf8');
    assert.equal(inlineHouseStyle(html, css, { keepTokens }), html, `${path.relative(rootDir, file)} drifted from house-style.css`);
  }

  const template = fs.readFileSync(path.join(skillDir('meeting-minutes'), 'references', 'template.html'), 'utf8');
  const edited = template.replace('.doc-foot {', '.doc-foot { color: red;');
  assert.notEqual(inlineHouseStyle(edited, css), edited, 'an edit below the tokens block must count as drift');
  const sample = fs.readFileSync(path.join(STARTER_SAMPLES_DIR, 'sample-minutes.html'), 'utf8');
  const rebranded = sample.replace(/--brand: #[0-9a-f]{6}/, '--brand: #7a1f3d');
  assert.equal(inlineHouseStyle(rebranded, css, { keepTokens: true }), rebranded, 'a sample keeps its own tokens');
});

test('standard-doc skeletons contain every chapter SKILL.md lists, in order', () => {
  const md = fs.readFileSync(path.join(skillDir('standard-doc'), 'SKILL.md'), 'utf8');
  const rows = [...md.matchAll(/^\s*\| [^|]+ \| \[(skeleton-[a-z]+\.html)\]\([^)]+\) \| ([^|]+) \|$/gm)];
  assert.equal(rows.length, 3, 'SKILL.md must list three skeletons');
  for (const [, file, chapters] of rows) {
    const html = fs.readFileSync(path.join(skillDir('standard-doc'), 'references', file), 'utf8');
    const h2s = [...html.matchAll(/<h2[^>]*>(?:\d+\. )?([^<（]+)/g)].map((m) => m[1].trim()).filter((h) => h !== '前提');
    assert.deepEqual(h2s, chapters.split('→').map((c) => c.trim()), `${file}: h2 chapters differ from SKILL.md`);
  }
  assert.match(fs.readFileSync(path.join(skillDir('standard-doc'), 'references', 'skeleton-proposal.html'), 'utf8'), /class="ask"[\s\S]*決めること[\s\S]*期限[\s\S]*選択肢[\s\S]*承認後の動き/);
});

test('meeting minutes put the meeting facts in the title block and decisions first', () => {
  const html = fs.readFileSync(path.join(skillDir('meeting-minutes'), 'references', 'template.html'), 'utf8');
  const head = html.slice(html.indexOf('<header'), html.indexOf('</header>'));
  for (const label of ['日時', '場所', '出席', '欠席', '確認者', '取り扱い']) assert.match(head, new RegExp(`<dt>${label}</dt>`));
  const h2s = [...html.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((m) => m[1]);
  assert.deepEqual(h2s, ['決定事項', 'ToDo', '前回 ToDo の状況', '論点', '次回']);
});

test('templates and samples use only the status and handling words in style-rules.md', () => {
  const rules = fs.readFileSync(path.join(skillDir('standard-doc'), 'references', 'style-rules.md'), 'utf8');
  const words = (label) => rules.match(new RegExp(`^- ${label}：(.+)$`, 'm'))[1].split('・');
  const status = words('状態');
  const handling = words('取り扱い');
  const memo = `状態は「${status.join('・')}」、取り扱いは「${handling.join('・')}」`;
  for (const name of STARTER_SKILLS) {
    const html = fs.readFileSync(path.join(skillDir(name), 'references', 'template.html'), 'utf8');
    assert.ok(html.includes(memo), `${name}: template.html must list the same words as style-rules.md`);
  }
  for (const file of fs.readdirSync(STARTER_SAMPLES_DIR)) {
    const html = fs.readFileSync(path.join(STARTER_SAMPLES_DIR, file), 'utf8');
    const dd = (label) => html.match(new RegExp(`<dt>${label}</dt><dd>([^<]+)</dd>`))?.[1];
    assert.ok(handling.includes(dd('取り扱い')), `${file}: 取り扱い must be one of ${handling}`);
    const state = dd('状態') ?? dd('版')?.match(/（(.+)）/)?.[1];
    assert.ok(status.includes(state), `${file}: 状態 must be one of ${status}`);
  }
});

test('showcase samples are finished documents', () => {
  for (const file of fs.readdirSync(STARTER_SAMPLES_DIR)) {
    const html = fs.readFileSync(path.join(STARTER_SAMPLES_DIR, file), 'utf8');
    assert.doesNotMatch(html, /\{\{|<!-- 記入メモ/, `${file}: placeholder or template note left`);
    assert.doesNotMatch(html, /[▲▼]/, `${file}: use signed numbers, not triangles`);
    assert.match(html, /<img src="data:image\/svg\+xml;base64,/, `${file}: needs the fictional company's logo`);
  }
});

test('the sample proposal recovers its cost in the month its own table computes', () => {
  const html = fs.readFileSync(path.join(STARTER_SAMPLES_DIR, 'sample-proposal.html'), 'utf8');
  const cell = (label) => {
    const m = html.match(new RegExp(`<th scope="row">${label}<span class="unit">[^<]*</span></th><td class="num">\\+?([\\d,]+)</td>`));
    assert.ok(m, `calculation table has no row ${label}`);
    return Number(m[1].replace(/,/g, ''));
  };
  const monthlyNet = cell('毎月の効果') - cell('毎月の費用');
  assert.equal(cell('毎月の差し引き'), monthlyNet);
  const month = Math.ceil(cell('初期費用') / monthlyNet);
  assert.equal(cell('回収する月'), month);
  const summary = html.slice(html.indexOf('class="summary"'), html.indexOf('class="ask"'));
  assert.match(summary, new RegExp(`${month} か月目に回収`), 'the summary must quote the recovery month from the table');
});

test('the sample monthly report leaves numbers to the tables, states no forecast, and gives every open question an owner and a due date', () => {
  const html = fs.readFileSync(path.join(STARTER_SAMPLES_DIR, 'sample-monthly.html'), 'utf8');
  const summary = html.slice(html.indexOf('id="h-summary"'), html.indexOf('</section>', html.indexOf('id="h-summary"')));
  assert.doesNotMatch(summary.replace(/<[^>]+>/g, ''), /\d/, 'the summary repeats no number');
  const findings = html.slice(html.indexOf('id="h-findings"'), html.indexOf('id="h-next"'));
  const headings = [...findings.matchAll(/<h3>([^<]+)<\/h3>/g)].map((m) => m[1]);
  assert.equal(headings.length, 3, 'one finding per rated metric');
  for (const h of headings) assert.doesNotMatch(h, /\d/, `finding "${h}" states the reason, not the numbers in the tables`);
  assert.doesNotMatch(findings, /とみています|見込み|でしょう/, 'findings must not forecast');
  const open = findings.match(/確認中/g)?.length ?? 0;
  const rows = [...html.slice(html.indexOf('id="h-next"')).matchAll(/<tr><td>[^<]+<\/td><td class="nowrap">([^<]+)<\/td><td class="nowrap">(\d{4}-\d{2}-\d{2})<\/td><\/tr>/g)];
  assert.ok(open > 0 && rows.length >= open, `${open} open questions in findings need at least as many rows with owner and due date (found ${rows.length})`);
});

const monthlyScript = path.join(skillDir('monthly-report'), 'scripts', 'monthly-changes.mjs');
const sampleCsv = path.join(skillDir('monthly-report'), 'references', 'sample-metrics.csv');
const runMonthly = (args) => spawnSync('node', [monthlyScript, ...args], { encoding: 'utf8' });

test('monthly-report rates each change by the polarity and threshold in metrics.json', () => {
  const json = JSON.parse(execFileSync('node', [monthlyScript, sampleCsv, '--format', 'json'], { encoding: 'utf8' }));
  assert.equal(json.month, '2026-11');
  assert.equal(json.previousMonth, '2026-10');
  const pick = (name) => {
    const it = json.items.find((item) => item.name === name);
    return { value: it.value, previous: it.previous, diff: it.diff, pct: it.pct, evaluation: it.evaluation };
  };
  assert.deepEqual(pick('売上'), { value: 1310, previous: 1245, diff: 65, pct: 5.2, evaluation: '—' });
  assert.deepEqual(pick('新規顧客'), { value: 12, previous: 17, diff: -5, pct: -29.4, evaluation: '悪化' });
  assert.deepEqual(pick('解約'), { value: 4, previous: 2, diff: 2, pct: null, evaluation: '悪化' });
  assert.deepEqual(pick('成約率'), { value: 24.6, previous: 24, diff: 0.6, pct: null, evaluation: '—' });
  assert.deepEqual(pick('問い合わせ'), { value: 240, previous: 198, diff: 42, pct: 21.2, evaluation: '注目' });

  const html = execFileSync('node', [monthlyScript, sampleCsv], { encoding: 'utf8' });
  assert.match(html, /<th scope="row">解約<span class="unit">（社）<\/span><\/th><td class="num">2<\/td><td class="num">4<\/td><td class="num">\+2<\/td><td class="num">—<\/td><td class="rating rating-worse">悪化<\/td>/);
  assert.match(html, /解約は前月が 10 社未満と小さいため、増減率を出していません/);
  assert.match(html, /成約率<span class="unit">（%）<\/span><\/th><td class="num">24\.0<\/td><td class="num">24\.6<\/td><td class="num">\+0\.6pt<\/td><td class="num">—<\/td>/);
  assert.match(html, /成約率は率の指標のため、増減をポイント（pt）で示し/);
  assert.doesNotMatch(html, /[▲▼]|<ul/);
  assert.doesNotMatch(html, /の推移/, 'no trend table without --trail');
});

test('monthly-report --trail shows earlier months so streaks can be checked', () => {
  const html = execFileSync('node', [monthlyScript, sampleCsv, '--trail', '2'], { encoding: 'utf8' });
  assert.match(html, /<details>\s*<summary>グラフの数値<\/summary>\s*<div class="table-wrap">\s*<table>\s*<caption>2026-08〜2026-11 の推移<\/caption>[\s\S]*<\/table>\s*<\/div>\s*<\/details>/, 'with charts the trend table is folded under グラフの数値');
  assert.match(html, /売上<span class="unit">（万円）<\/span><\/th><td class="num">1,120<\/td><td class="num">1,180<\/td><td class="num">1,245<\/td><td class="num">1,310<\/td>/);
  const sample = fs.readFileSync(path.join(STARTER_SAMPLES_DIR, 'sample-monthly.html'), 'utf8');
  const squash = (s) => s.replace(/\s+/g, ' ');
  assert.ok(squash(sample).includes(squash(html).trim()), 'sample-monthly.html must embed the script output for the sample CSV');
});

test('monthly-report refuses malformed CSV and warns on unreadable cells', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'monthly-report-'));
  const write = (name, text) => {
    const file = path.join(tmpDir, name);
    fs.writeFileSync(file, text);
    return file;
  };
  try {
    const dup = runMonthly([write('dup.csv', '月,売上（万円）\n2026-10,1\n2026-10,2\n')]);
    assert.equal(dup.status, 1);
    assert.match(dup.stderr, /2026-10 の行が 2 つあります/);

    const cols = runMonthly([write('cols.csv', '月,売上（万円）,解約（社）\n2026-10,1\n')]);
    assert.equal(cols.status, 1);
    assert.match(cols.stderr, /2 行目の列の数が見出しと違います/);
    assert.match(cols.stderr, /引用符で囲んでいない桁区切りのカンマ.*"1,245" と書く/, 'the error names the usual cause');

    const odd = runMonthly([write('odd.csv', '月,A,"B <x>"\n2026/1,0,N/A\n2025-12,10,3\n')]);
    assert.equal(odd.status, 0);
    assert.match(odd.stderr, /2026-01 の「B <x>」の値「N\/A」を数として読めません/);
    assert.match(odd.stderr, /「A」は metrics\.json にない/);
    assert.match(odd.stdout, /<th scope="row">A<\/th><td class="num">10<\/td><td class="num">0<\/td><td class="num">-10<\/td><td class="num">-100\.0%<\/td><td class="rating">—<\/td>/);
    assert.match(odd.stdout, /B &lt;x&gt;<\/th><td class="num">3<\/td><td class="num">—<\/td><td class="num">—<\/td>/);

    const zero = runMonthly([write('zero.csv', '月,解約（社）\n2026-01,0\n2026-02,2\n')]);
    assert.match(zero.stdout, /解約は前月が 0 のため、増減率を出していません/);
    assert.match(zero.stdout, /<td class="num">\+2<\/td><td class="num">—<\/td><td class="rating rating-worse">悪化<\/td>/);

    const first = runMonthly([write('one.csv', '月,売上（万円）\n2025-12,10\n')]);
    assert.match(first.stdout, /前月（2025-11）のデータがないため/);

    const missing = runMonthly([path.join(tmpDir, 'none.csv')]);
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /CSV を読めません/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('monthly-report explains every dash and refuses rules it cannot apply', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'monthly-rules-'));
  const write = (name, text) => {
    const file = path.join(tmpDir, name);
    fs.writeFileSync(file, text);
    return file;
  };
  try {
    const rules = write('rules.json', JSON.stringify({ metrics: [{ name: '粗利', unit: '万円', better: 'up', digits: 1 }] }));
    const csv = write('gaps.csv', '月,粗利（万円）,来店（人）,在庫（個）\n2026-01,10.25,,5\n2026-02,12,N/A,\n2026-03,13,8,7\n');
    const run = runMonthly([csv, '--metrics', rules, '--trail', '1']);
    assert.equal(run.status, 0);
    assert.match(run.stderr, /「粗利」は metrics\.json に threshold がないため/);
    assert.match(run.stdout, /粗利<span class="unit">（万円）<\/span><\/th><td class="num">12\.0<\/td><td class="num">13\.0<\/td><td class="num">\+1\.0<\/td><td class="num">\+8\.3%<\/td><td class="rating">—<\/td>/);
    assert.match(run.stdout, /粗利、来店、在庫は評価の基準を決めていないため/);
    assert.match(run.stdout, /2026-01 の来店は値がないため/);
    assert.match(run.stdout, /2026-02 の来店は「N\/A」で数として読めないため/);
    assert.match(run.stdout, /2026-02 の在庫は値がないため/);

    const bad = (metric) => runMonthly([csv, '--metrics', write('bad.json', JSON.stringify({ metrics: [metric] }))]);
    assert.match(bad({ name: '率', unit: '%', better: 'up', threshold: { pct: 5 } }).stderr, /率の指標のため増減率を出しません/);
    assert.match(bad({ name: '件', unit: '件', better: 'up', minBase: 10, threshold: { pct: 5 } }).stderr, /threshold\.diff も書いて/);
    assert.match(bad({ name: '件', unit: '件', better: 'up', digits: 1.5 }).stderr, /digits は 0〜4 の整数/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('monthly-report draws one chart per metric from the same numbers as the tables', () => {
  const html = execFileSync('node', [monthlyScript, sampleCsv, '--trail', '2'], { encoding: 'utf8' });
  const csv = fs.readFileSync(sampleCsv, 'utf8').trim().split('\n').slice(1).map((line) => line.match(/"[^"]*"|[^,]+/g).map((c) => c.replace(/"/g, '')));
  const figures = [...html.matchAll(/<figure class="chart">([\s\S]*?)<\/figure>/g)].map((m) => m[1]);
  assert.equal(figures.length, 5, 'one chart per metric');
  assert.ok(html.indexOf('class="charts"') < html.indexOf('<summary>グラフの数値</summary>'), 'charts come before the table of their numbers');
  assert.equal(html.match(/<p class="note">/g).length, 1, 'every note and the chart guide share one footnote');
  assert.match(html, /<p class="note">[^<]*評価は基準を超えた変化にだけ付けます。注目は良し悪しのない指標の大きな変化です。グラフは濃い色が 11 月、赤が悪化です。棒は 0 から描いています。<\/p>\s*<div class="charts">/);
  assert.match(figures[0], /<div class="chart-ticks" aria-hidden="true"><span>8月<\/span><span>9月<\/span><span>10月<\/span><span class="now">11月<\/span><\/div>/);
  figures.forEach((fig, i) => {
    const column = csv.map((row) => Number(row[i + 1].replace(/,/g, '')));
    const marks = [...fig.matchAll(/<(rect|circle) class="([^"]+)"[^>]*data-value="([^"]+)"/g)];
    assert.deepEqual(marks.map((m) => Number(m[3])), column, `chart ${i}: values differ from the CSV`);
    assert.match(marks.at(-1)[2], /mark-now/, `chart ${i}: the current month is marked`);
    const label = fig.match(/aria-label="([^"]+)"/)[1];
    for (const v of column) assert.ok(label.includes(v.toLocaleString('ja-JP', { maximumFractionDigits: 2 })), `chart ${i}: aria-label lacks ${v}`);
    assert.match(fig, /role="img"/);
    if (marks[0][1] === 'rect') {
      const heights = [...fig.matchAll(/<rect [^>]*height="([^"]+)"/g)].map((m) => Number(m[1]));
      const max = Math.max(...column);
      heights.forEach((h, k) => assert.ok(Math.abs(h / 50 - column[k] / max) < 0.01, `chart ${i}: bar ${k} does not start at 0`));
    } else {
      assert.match(fig, /<p class="chart-scale">縦軸 21〜27%（0 からではない）<\/p>/);
    }
  });
  assert.match(figures[1], /<span class="chart-name">新規顧客<span class="unit">（社）<\/span> <span class="rating rating-worse">悪化<\/span><\/span>[\s\S]*class="mark mark-now mark-bad"/, 'a worse metric shows the word next to its name, not only red');
  for (const fig of figures) assert.doesNotMatch(fig.match(/<figcaption>([\s\S]*?)<\/figcaption>/)[1], /\d/, 'the caption repeats no number from the tables');

  assert.doesNotMatch(execFileSync('node', [monthlyScript, sampleCsv], { encoding: 'utf8' }), /<svg/, 'no charts without --trail');
  const off = execFileSync('node', [monthlyScript, sampleCsv, '--trail', '2', '--no-charts'], { encoding: 'utf8' });
  assert.doesNotMatch(off, /<svg|グラフは/);
  assert.match(off, /2026-11 の推移<\/caption>/);
  assert.doesNotMatch(off, /<details|<summary/, 'without charts the trend table stays open');
});

test('a rate line spans at least twice its threshold, so a move below the threshold stays flat', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'monthly-scale-'));
  try {
    const csv = path.join(tmpDir, 'rate.csv');
    fs.writeFileSync(csv, '月,成約率（%）,定着率（%）\n2026-08,22.4,98.6\n2026-09,23.1,99.1\n2026-10,24.0,99.4\n2026-11,24.6,99.8\n');
    const rules = path.join(tmpDir, 'rules.json');
    fs.writeFileSync(rules, JSON.stringify({ metrics: [{ name: '成約率', unit: '%', better: 'up', threshold: { diff: 3 } }, { name: '定着率', unit: '%', better: 'up' }] }));
    const html = runMonthly([csv, '--metrics', rules, '--trail', '2']).stdout;
    const [rate, plain] = [...html.matchAll(/<figure class="chart">([\s\S]*?)<\/figure>/g)].map((m) => m[1]);
    const rise = (fig) => {
      const ys = fig.match(/<polyline class="trend-line" points="([^"]+)"/)[1].split(' ').map((p) => Number(p.split(',')[1]));
      return (ys[0] - ys.at(-1)) / 50;
    };
    const [lo, hi] = rate.match(/縦軸 (\d+)〜(\d+)%/).slice(1).map(Number);
    assert.ok(hi - lo >= 6, `the axis spans at least 2 × threshold 3pt (got ${lo}〜${hi})`);
    assert.ok(lo <= 22.4 && hi >= 24.6, 'every value stays on the axis');
    assert.ok(rise(rate) <= 2.2 / 6 + 0.01, `a 2.2pt rise fills at most 2.2/6 of the height (got ${rise(rate)})`);
    assert.match(rate, /aria-label="成約率の推移（縦軸は \d+〜\d+%）/);
    const [plo, phi] = plain.match(/縦軸 (\d+)〜(\d+)%/).slice(1).map(Number);
    assert.ok(phi - plo >= 4 && phi <= 100, `without a threshold the axis spans at least 4pt and stops at 100% (got ${plo}〜${phi})`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('long monthly charts drop 月 from the ticks and name the year at January', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'monthly-ticks-'));
  try {
    const csv = path.join(tmpDir, 'long.csv');
    const months = Array.from({ length: 9 }, (_, k) => `${k < 4 ? 2026 : 2027}-${String(((k + 8) % 12) + 1).padStart(2, '0')}`);
    fs.writeFileSync(csv, `月,売上（万円）\n${months.map((m, k) => `${m},${100 + k}`).join('\n')}\n`);
    const html = runMonthly([csv, '--trail', '7']).stdout;
    const ticks = html.match(/<div class="chart-ticks" aria-hidden="true">(.*?)<\/div>/)[1];
    assert.equal(ticks, '<span>9</span><span>10</span><span>11</span><span>12</span><span>1<span class="tick-year">2027年</span></span><span>2</span><span>3</span><span>4</span><span class="now">5</span>');
    assert.match(html, /グラフは濃い色が 5 月です。棒は 0 から描いています。<\/p>/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('monthly-report draws no chart for a metric with a missing month', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'monthly-charts-'));
  try {
    const csv = path.join(tmpDir, 'gap.csv');
    fs.writeFileSync(csv, '月,売上（万円）,解約（社）\n2026-01,10,1\n2026-02,12,\n2026-03,13,2\n');
    const html = runMonthly([csv, '--trail', '1']).stdout;
    assert.equal((html.match(/<figure class="chart">/g) ?? []).length, 1);
    assert.match(html, /aria-label="売上の推移/);
    assert.match(html, /解約は値のない月があるため、グラフを描いていません/);
    const early = runMonthly([csv, '--trail', '1', '--month', '2026-02']).stdout;
    assert.doesNotMatch(early, /class="charts"|グラフは濃い色/, 'no chart block when every metric misses a month');
    assert.match(early, /売上、解約は値のない月があるため、グラフを描いていません/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

const paybackScript = path.join(skillDir('standard-doc'), 'scripts', 'payback-chart.mjs');

test('the payback chart in the sample proposal is the script output for its own calculation table', () => {
  const samplePath = path.join(STARTER_SAMPLES_DIR, 'sample-proposal.html');
  const html = fs.readFileSync(samplePath, 'utf8');
  const chart = execFileSync('node', [paybackScript, samplePath, '--trial', '3'], { encoding: 'utf8' });
  const squash = (s) => s.replace(/\s+/g, ' ');
  assert.ok(squash(html).includes(squash(chart).trim()), 'sample-proposal.html must embed the payback chart for its own table');
  const cell = (label) => Number(html.match(new RegExp(`<th scope="row">${label}<span class="unit">[^<]*</span></th><td class="num">\\+?([\\d,]+)</td>`))[1].replace(/,/g, ''));
  const label = chart.match(/aria-label="([^"]+)"/)[1];
  assert.match(label, new RegExp(`初期費用 ${cell('初期費用')} から毎月 ${cell('毎月の費用')} 増え、12 か月目に ${cell('初年度の費用')}`));
  assert.match(label, new RegExp(`累積効果は毎月 ${cell('毎月の効果')} 増え、12 か月目に ${cell('毎月の効果') * 12}`));
  assert.match(label, new RegExp(`${cell('回収する月')} か月目に回収`));
  assert.match(chart, new RegExp(`<span class="now">${cell('回収する月')}</span>`));
  assert.match(chart, /<rect class="trial-band" x="20" y="0" width="120" /, 'the trial band runs from the start to the end of month 3');
  assert.match(label, new RegExp(`1〜3 か月目は試行の期間で、3 か月目の累積費用は ${cell('試行 3 か月の費用')}`));
  const text = (cls) => chart.match(new RegExp(`<span class="chart-label ${cls}" style="[^"]+">(.+?)</span>`))?.[1].replace('<br>', ' ');
  assert.equal(text('label-effect'), `累積効果 ${cell('毎月の効果') * 12}`, 'the effect line is named at its right end');
  assert.equal(text('label-cost'), `累積費用 ${cell('初年度の費用')}`, 'the cost line is named at its right end');
  assert.equal(text('label-trial'), '試行', 'the trial band is named inside itself');
  assert.equal(text('label-payback'), String(cell('初期費用') + cell('毎月の費用') * cell('回収する月')), 'the payback value is labelled on its reference line');
  assert.match(chart, /<line class="payback-rule" x1="0" x2="260" y1="90" y2="90"\/>/, 'a reference line runs from the axis to the payback point');
  assert.doesNotMatch(chart, /chart-legend|<text/, 'no legend and no SVG text that would shrink on a narrow screen');
  assert.ok(html.indexOf('<figure class="chart chart-wide">') > html.indexOf('費用と回収の計算'), 'the chart follows the calculation table');
  assert.match(html, /<ol class="flow">\s*<li><p><b>/, 'the sample proposal shows the flow component');
  assert.match(fs.readFileSync(path.join(skillDir('standard-doc'), 'references', 'skeleton-proposal.html'), 'utf8'), /<ol class="flow">/);
});

test('the payback script refuses a table whose recovery month does not follow from its numbers', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'payback-'));
  const row = (label, value) => `<tr><th scope="row">${label}<span class="unit">（万円）</span></th><td class="num">${value}</td><td></td></tr>`;
  const write = (rows) => {
    const file = path.join(tmpDir, 'p.html');
    fs.writeFileSync(file, `<table><tbody>${rows.join('')}</tbody></table>`);
    return file;
  };
  try {
    const wrong = spawnSync('node', [paybackScript, write([row('初期費用', 60), row('毎月の費用', 10), row('毎月の効果', 20), row('回収する月', 5)])], { encoding: 'utf8' });
    assert.equal(wrong.status, 1);
    assert.match(wrong.stderr, /回収する月」5 が、初期費用 ÷ 差し引き（切り上げ）= 6 と合いません/);
    const never = spawnSync('node', [paybackScript, write([row('初期費用', 60), row('毎月の費用', 20), row('毎月の効果', 20)])], { encoding: 'utf8' });
    assert.equal(never.status, 1);
    assert.match(never.stderr, /回収しません/);
    const late = spawnSync('node', [paybackScript, write([row('初期費用', 100), row('毎月の費用', 2), row('毎月の効果', 8)])], { encoding: 'utf8' });
    assert.equal(late.status, 0);
    assert.match(late.stdout, /17 か月目に回収（16〜17 か月目の間で累積が並ぶ）/);
    assert.match(late.stdout, /19 か月目に/, 'the axis runs two months past a recovery later than 12 months');
    const table = [row('初期費用', 60), row('毎月の費用', 10), row('毎月の効果', 20)];
    const trialRow = (value) => `<tr><th scope="row">試行 3 か月の費用<span class="unit">（万円）</span></th><td class="num">${value}</td><td></td></tr>`;
    const badTrial = spawnSync('node', [paybackScript, write([...table, trialRow(80)]), '--trial', '3'], { encoding: 'utf8' });
    assert.equal(badTrial.status, 1);
    assert.match(badTrial.stderr, /試行 3 か月の費用」80 が、初期費用 \+ 毎月の費用 × 3 = 90 と合いません/);
    const longTrial = spawnSync('node', [paybackScript, write(table), '--trial', '12'], { encoding: 'utf8' });
    assert.equal(longTrial.status, 1);
    assert.match(longTrial.stderr, /--trial 12 が横軸の月数（12 か月）以上です/);
    assert.doesNotMatch(execFileSync('node', [paybackScript, write(table)], { encoding: 'utf8' }), /trial/, 'no band without --trial');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
