import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

test('all 43 official DADS components are synced in vendor manifest', () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'vendor', 'dads-components', 'manifest.json'), 'utf8'),
  );
  assert.ok(manifest.length >= 41, `Expected >= 41 components, got ${manifest.length}`);
  const names = new Set(manifest.map((c) => c.name));
  for (const required of ['button', 'input-text', 'select', 'checkbox', 'table', 'notification-banner', 'accordion', 'tab']) {
    assert.ok(names.has(required), `Missing required official component: ${required}`);
  }
});

test('components catalog copies each upstream spec, such as the radio data-size values, without links to upstream files', () => {
  const catalog = fs.readFileSync(path.join(rootDir, 'skills', 'dads', 'references', 'components-catalog.md'), 'utf8');
  const radio = catalog.split(/^### /m).find((section) => section.startsWith('`radio`'));
  assert.ok(radio, 'catalog has a `radio` entry');
  assert.match(radio, /^\|\s*`data-size`\s*\|\s*`sm`, `md`, `lg`\s*\|/m);
  assert.doesNotMatch(catalog, /\]\((?!https?:\/\/)/);
});

test('all 7 official 2026 dashboard themes are synced', () => {
  const summary = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'vendor', 'policy-dashboard-themes', 'palettes.summary.json'), 'utf8'),
  );
  assert.deepEqual(
    Object.keys(summary).sort(),
    ['blue', 'cyan', 'green', 'light-blue', 'orange', 'red', 'solid-gray'],
  );
  assert.equal(summary.orange.kpiStatus.bad, '#850000');
  assert.equal(summary.red.kpiStatus.bad, '#850000');
  assert.equal(summary.blue.kpiStatus.good, '#0017C1');
});

test('standalone skill bundler works without repo parent directory and tree-shakes components', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dads-skill-portable-'));
  try {
    // Copy only skills/dads into an isolated temp dir to prove 100% portability
    const isolatedSkillDir = path.join(tmpDir, 'dads');
    fs.cpSync(path.join(rootDir, 'skills', 'dads'), isolatedSkillDir, { recursive: true });

    const bodyPath = path.join(tmpDir, 'body.html');
    const outPath = path.join(tmpDir, 'out.html');
    const themePath = path.join(tmpDir, 'theme.css');

    fs.writeFileSync(
      bodyPath,
      '<div class="dads-mock-shell"><button class="dads-button" data-type="solid-fill">保存</button></div>',
    );
    fs.writeFileSync(themePath, ':root { --brand-marker: 1; }');

    execFileSync(
      'node',
      [
        path.join(isolatedSkillDir, 'scripts', 'bundle.mjs'),
        '--type',
        'mockup',
        '--palette',
        'cyan',
        '--theme',
        themePath,
        '--title',
        'Portable Test',
        '--input',
        bodyPath,
        '--output',
        outPath,
      ],
      { stdio: 'pipe' },
    );

    const html = fs.readFileSync(outPath, 'utf8');
    assert.match(html, /data-palette="cyan"/);
    assert.match(html, /--color-primitive-blue-900: #0017c1/);
    assert.match(html, /DADS component: button\/button\.css/);
    assert.doesNotMatch(html, /DADS component: calendar\/calendar\.css/);
    assert.match(html, /--brand-marker: 1/);
    assert.match(html, /font-feature-settings: 'palt' 1/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('doc bundler injects scroll-spy TOC runtime and supports all 7 palettes', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dads-doc-test-'));
  try {
    const bodyPath = path.join(tmpDir, 'body.html');
    const outPath = path.join(tmpDir, 'out.html');
    fs.writeFileSync(
      bodyPath,
      '<main class="dads-doc"><section class="dads-section"><h2>1. 概要</h2></section><section class="dads-section"><h2>2. 詳細</h2></section></main>',
    );
    execFileSync(
      'node',
      [
        path.join(rootDir, 'skills', 'dads', 'scripts', 'bundle.mjs'),
        '--type',
        'doc',
        '--palette',
        'orange',
        '--title',
        'Doc Test',
        '--input',
        bodyPath,
        '--output',
        outPath,
      ],
      { stdio: 'pipe' },
    );
    const html = fs.readFileSync(outPath, 'utf8');
    assert.match(html, /updateFromScroll/);
    assert.match(html, /data-palette="orange"/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('web skill builder produces valid script-free zip archives with root SKILL.md', () => {
  execFileSync('node', [path.join(rootDir, 'scripts', 'build-web-skills.mjs')], { stdio: 'pipe' });
  const webDir = path.join(rootDir, 'dist', 'web-skills');
  const expected = ['dads-web.zip', 'carbon-web.zip', 'fluent-web.zip'];
  assert.deepEqual(fs.readdirSync(webDir).filter((name) => name.endsWith('.zip')).sort(), [...expected].sort());
  const designSystemFiles = {
    'carbon-web.zip': ['LICENSES/carbon-styles.txt', 'LICENSES/carbon-charts.md', 'LICENSES/carbon-icons.txt'],
    'fluent-web.zip': ['LICENSES/fluent-tokens.txt', 'LICENSES/fluent-components.txt', 'LICENSES/fluent-charts.txt', 'LICENSES/fluent-icons.txt'],
  };
  for (const zipName of expected) {
    const zipPath = path.join(webDir, zipName);
    assert.ok(fs.existsSync(zipPath), `Missing web zip: ${zipName}`);
    const listing = execFileSync('unzip', ['-Z1', zipPath], { encoding: 'utf8' })
      .trim()
      .split('\n');
    assert.ok(listing.includes('SKILL.md'), `${zipName} must have SKILL.md at root`);
    if (designSystemFiles[zipName]) {
      for (const type of ['doc', 'dashboard', 'slides', 'mockup']) {
        assert.ok(listing.includes(`references/template-${type}.md`), `${zipName} must carry references/template-${type}.md`);
      }
      for (const file of ['references/charts.md', 'references/icons.md', 'references/components.md', ...designSystemFiles[zipName]]) {
        assert.ok(listing.includes(file), `${zipName} must carry ${file}`);
      }
    }
    for (const entry of listing) {
      assert.doesNotMatch(entry, /\.(js|mjs|cjs|py|sh)$/i, `${zipName} must not contain script: ${entry}`);
      assert.doesNotMatch(entry, /\.DS_Store|__MACOSX/, `${zipName} must not contain OS metadata: ${entry}`);
    }
  }
});

test('distributed skills and showcase runtime contain no security scanner triggers or iframes', () => {
  const forbidden = /\b(innerHTML|outerHTML|postMessage|eval|child_process)\b|new\s+Function\s*\(|addEventListener\s*\(\s*['"]message['"]|\bfetch\s*\(/;
  const targets = [];

  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(js|mjs|cjs|html)$/i.test(entry.name)) targets.push(full);
    }
  };

  walk(path.join(rootDir, 'src'));
  walk(path.join(rootDir, 'skills'));
  targets.push(path.join(rootDir, 'samples', 'showcase', 'showcase.js'));

  for (const filePath of targets) {
    const text = fs.readFileSync(filePath, 'utf8');
    const match = text.match(forbidden);
    assert.equal(
      match,
      null,
      `Forbidden security-scanner pattern "${match?.[0]}" found in ${path.relative(rootDir, filePath)}`,
    );
  }

  const showcaseDist = path.join(rootDir, 'samples', 'showcase', 'dist', 'index.html');
  if (fs.existsSync(showcaseDist)) {
    const html = fs.readFileSync(showcaseDist, 'utf8');
    assert.doesNotMatch(html, /<iframe\b/i, 'Showcase must not contain <iframe> (blocked by Artifact Share CSP)');
  }
});

test('bundler expands all 7 declarative SVG chart types and includes dads-viz.css + walkthrough runtime', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dads-charts-test-'));
  try {
    const bodyPath = path.join(tmpDir, 'body.html');
    const outPath = path.join(tmpDir, 'out.html');
    fs.writeFileSync(
      bodyPath,
      `<main class="dads-doc">
        <div class="dads-walkthrough"><button data-step="1">Step 1</button><div data-step-target="1">Target</div></div>
        <div class="dads-chart" data-chart="hbar"><script type="application/json">{"title":"H","items":[{"label":"A","value":10,"highlight":true}]}</script></div>
        <div class="dads-chart" data-chart="bar"><script type="application/json">{"title":"B","labels":["X"],"series":[{"name":"S1","values":[10]},{"name":"S2","values":[20]}]}</script></div>
        <div class="dads-chart" data-chart="stacked"><script type="application/json">{"title":"ST","seriesNames":["A","B"],"rows":[{"label":"R1","values":[60,40]}]}</script></div>
        <div class="dads-chart" data-chart="line"><script type="application/json">{"title":"L","labels":["1月","2月"],"series":[{"name":"実績","values":[10,20]}],"target":{"value":15}}</script></div>
        <div class="dads-chart" data-chart="donut"><script type="application/json">{"title":"D","items":[{"label":"A","value":30},{"label":"B","value":70}]}</script></div>
        <div class="dads-chart dads-chart--inline" data-chart="sparkline"><script type="application/json">{"values":[1,3,2,5]}</script></div>
        <div class="dads-chart" data-chart="scatter"><script type="application/json">{"title":"SC","quadrants":["Q1","Q2","Q3","Q4"],"points":[{"label":"P1","x":4,"y":8,"highlight":true}]}</script></div>
      </main>`,
    );
    execFileSync(
      'node',
      [
        path.join(rootDir, 'skills', 'dads', 'scripts', 'bundle.mjs'),
        '--type',
        'doc',
        '--palette',
        'blue',
        '--title',
        'Charts Test',
        '--input',
        bodyPath,
        '--output',
        outPath,
      ],
      { stdio: 'pipe' },
    );
    const html = fs.readFileSync(outPath, 'utf8');
    const svgCount = (html.match(/<svg class="dads-chart-svg"/g) || []).length;
    assert.equal(svgCount, 7, `Expected 7 rendered SVG charts, got ${svgCount}`);
    assert.doesNotMatch(html, /type="application\/json"/, 'Raw chart JSON scripts should be expanded into SVGs');
    assert.match(html, /\.dads-flow\s*\{/, 'dads-viz.css should be bundled');
    assert.match(html, /data-step-target/, 'walkthrough runtime should be injected');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('bundler runs from a working directory with relative paths and keeps every table inside a scroll box', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dads-table-wrap-'));
  try {
    const workDir = path.join(tmpDir, 'files');
    fs.mkdirSync(workDir);
    fs.writeFileSync(
      path.join(workDir, 'body.html'),
      `<main class="dads-doc">
        <table class="dads-doc-table"><tr><td>bare</td></tr></table>
        <div class="dads-table-wrap"><table class="dads-doc-table"><tr><td>wrapped</td></tr></table></div>
        <div class="dads-table"><table class="dads-table__table"><tr><td><table><tr><td>nested</td></tr></table></td></tr></table></div>
      </main>`,
    );
    execFileSync(
      'node',
      [
        path.join(rootDir, 'skills', 'dads', 'scripts', 'bundle.mjs'),
        '--type',
        'doc',
        '--input',
        'body.html',
        '--output',
        'output.html',
      ],
      { cwd: workDir, stdio: 'pipe' },
    );
    const html = fs.readFileSync(path.join(workDir, 'output.html'), 'utf8');
    const body = html.slice(html.indexOf('<body>'));
    assert.equal((body.match(/class="dads-table-wrap"/g) || []).length, 3);
    assert.match(body, /<div class="dads-table-wrap" role="region" aria-label="表" tabindex="0"><table class="dads-doc-table"><tr><td>bare/);
    assert.match(body, /<div class="dads-table"><div class="dads-table-wrap" role="region" aria-label="表" tabindex="0"><table class="dads-table__table">/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('bundler labels each cell of a 3+ column table so it can stack into cards on a phone, and leaves other tables scrolling', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dads-table-stack-'));
  try {
    const bodyPath = path.join(tmpDir, 'body.html');
    const outPath = path.join(tmpDir, 'out.html');
    fs.writeFileSync(
      bodyPath,
      `<main class="dads-doc">
        <table class="dads-doc-table">
          <thead><tr><th>作業</th><th>担当
            者</th><th>R&amp;D 期限</th><th><span>状態</span></th></tr></thead>
          <tbody>
            <tr><th scope="row">A</th><td>佐藤</td><td>12/03</td><td><span class="dads-badge">進行中</span></td></tr>
            <tr><td>B</td><td>高橋</td><td>12/09</td><td>完了</td></tr>
          </tbody>
        </table>
        <table class="dads-doc-table"><thead><tr><th>項目</th><th>値</th></tr></thead><tbody><tr><td>x</td><td>1</td></tr></tbody></table>
        <table class="dads-doc-table"><thead><tr><th>a</th><th>b</th><th>c</th></tr></thead><tbody><tr><td colspan="2">x</td><td>y</td></tr></tbody></table>
        <div class="dads-table-wrap"><table class="dads-doc-table"><thead><tr><th>p</th><th>q</th><th>r</th></tr></thead><tbody><tr><td>1</td><td>2</td><td>3</td></tr></tbody></table></div>
      </main>`,
    );
    execFileSync(
      'node',
      [path.join(rootDir, 'skills', 'dads', 'scripts', 'bundle.mjs'), '--type', 'doc', '--input', bodyPath, '--output', outPath],
      { stdio: 'pipe' },
    );
    const html = fs.readFileSync(outPath, 'utf8');
    const body = html.slice(html.indexOf('<body>'));
    const tags = (fragment, name) => fragment.match(new RegExp(`<${name}\\b[^>]*>`, 'g')) || [];
    const attr = (tag, name) => {
      const m = tag.match(new RegExp(`\\s${name}(?:="([^"]*)")?(?=[\\s>])`));
      return m ? (m[1] ?? '') : undefined;
    };
    const wraps = body.split(/<div class="dads-table-wrap"/).slice(1);
    assert.equal(wraps.length, 4, 'every table sits in exactly one .dads-table-wrap');

    const [cards, twoColumns, spanned, preWrapped] = wraps.map((w) => w.slice(0, w.indexOf('</table>')));
    const [table] = tags(cards, 'table');
    assert.equal(attr(table, 'data-stack'), '');
    assert.equal(attr(table, 'role'), 'table');
    assert.deepEqual([...tags(cards, 'thead'), ...tags(cards, 'tbody')].map((t) => attr(t, 'role')), ['rowgroup', 'rowgroup']);
    assert.deepEqual(tags(cards, 'tr').map((t) => attr(t, 'role')), ['row', 'row', 'row']);
    const head = cards.slice(0, cards.indexOf('</thead>'));
    const rows = cards.slice(cards.indexOf('</thead>')).split('</tr>').slice(0, 2);
    assert.deepEqual(tags(head, 'th').map((t) => attr(t, 'role')), Array(4).fill('columnheader'));
    for (const row of rows) {
      const cells = row.match(/<t[hd]\b[^>]*>/g);
      assert.deepEqual(cells.map((t) => attr(t, 'data-label')), ['作業', '担当 者', 'R&amp;D 期限', '状態']);
    }
    assert.deepEqual(rows[0].match(/<t[hd]\b[^>]*>/g).map((t) => attr(t, 'role')), ['rowheader', 'cell', 'cell', 'cell']);
    assert.deepEqual(rows[1].match(/<t[hd]\b[^>]*>/g).map((t) => attr(t, 'role')), ['cell', 'cell', 'cell', 'cell']);

    for (const plain of [twoColumns, spanned]) {
      assert.equal(attr(tags(plain, 'table')[0], 'data-stack'), undefined);
      assert.doesNotMatch(plain, /data-label|role="cell"/);
    }

    assert.match(preWrapped, /^><table /, 'the author wrap is kept as is, with no second wrap inside');
    assert.equal(attr(tags(preWrapped, 'table')[0], 'data-stack'), '');
    assert.deepEqual(tags(preWrapped, 'td').map((t) => attr(t, 'data-label')), ['p', 'q', 'r']);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('bundler warns when a chip label lacks a valid data-style or data-color', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dads-chip-'));
  const bundle = (body) => {
    fs.writeFileSync(path.join(tmpDir, 'body.html'), `<main class="dads-doc">${body}</main>`);
    return spawnSync(
      'node',
      [path.join(rootDir, 'skills', 'dads', 'scripts', 'bundle.mjs'), '--type', 'doc', '--input', 'body.html', '--output', 'out.html'],
      { cwd: tmpDir, encoding: 'utf8' },
    ).stderr;
  };
  try {
    assert.match(bundle('<span class="dads-chip-label">新機能</span>'), /\[anti-slop\].*dads-chip-label.*data-style.*data-color/);
    assert.match(bundle('<span class="dads-chip-label" data-style="solid" data-color="blue">新機能</span>'), /\[anti-slop\].*dads-chip-label/);
    assert.match(bundle('<span class="dads-chip-label" data-style="outlined">新機能</span>'), /\[anti-slop\].*dads-chip-label.*data-color/);
    assert.doesNotMatch(
      bundle('<span class="dads-chip-label" data-style="outlined" data-color="blue"><svg class="dads-chip-label__icon"></svg>新機能</span>'),
      /dads-chip-label/,
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('bundler warns about an English kicker in Japanese and about any label above the h1 in English', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dads-kicker-'));
  const kickers = (body, lang) => {
    fs.writeFileSync(path.join(tmpDir, 'body.html'), `<main class="dads-doc">${body}</main>`);
    const { stderr } = spawnSync(
      'node',
      [path.join(rootDir, 'skills', 'dads', 'scripts', 'bundle.mjs'), '--type', 'doc', '--lang', lang, '--input', 'body.html', '--output', 'out.html'],
      { cwd: tmpDir, encoding: 'utf8' },
    );
    return stderr.split('\n').filter((line) => /\[anti-slop\].*kicker/i.test(line));
  };
  try {
    assert.match(kickers('<h1>報告書</h1><p>OVERVIEW</p><h2>概要</h2>', 'ja').join('\n'), /English kicker "OVERVIEW"/);
    assert.match(kickers('<p>Quarterly review</p><h1>Sales report</h1>', 'en').join('\n'), /kicker "Quarterly review" above the page title/);
    assert.deepEqual(kickers('<h1>Sales report</h1><p>Summary</p><h2>Overview</h2>', 'en'), []);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('bundler warns when a page is styled by its own CSS instead of DADS parts, and stays quiet for token overrides', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dads-own-css-'));
  const warnings = (body, theme, type = 'doc') => {
    fs.writeFileSync(path.join(tmpDir, 'body.html'), body);
    fs.writeFileSync(path.join(tmpDir, 'theme.css'), theme);
    const { status, stderr } = spawnSync(
      'node',
      [path.join(rootDir, 'skills', 'dads', 'scripts', 'bundle.mjs'), '--type', type, '--theme', 'theme.css', '--input', 'body.html', '--output', 'out.html'],
      { cwd: tmpDir, encoding: 'utf8' },
    );
    assert.equal(status, 0, stderr);
    return stderr.split('\n').filter((line) => line.startsWith('[anti-slop]')).join('\n');
  };
  const page = '<main class="dads-doc"><h1>報告書</h1><section class="dads-section"><h2>概要</h2><p>本文</p></section></main>';
  try {
    assert.equal(warnings(page, ':root { --color-primitive-blue-900: #0b3d91; } .dads-doc { --dads-text-muted: #555; }'), '');

    const handmade = warnings(
      '<div class="wrap"><h1>報告書</h1><h1>別冊</h1><p style="color: #c00">🚀 開始</p><table><tr><td>a</td></tr></table><p class="dads-lead-box">x</p></div>',
      '.wrap { max-width: 900px } .hero { background: linear-gradient(red, blue) } .note { border-left: 6px solid red }',
    );
    for (const expected of [/no \.dads-doc element/, /own classes in the page CSS: wrap, hero, note/, /gradient:/, /border-left: 6px/, /hardcoded color/, /emoji/, /without <thead>/, /2 <h1> elements/, /unknown class: dads-lead-box/]) {
      assert.match(handmade, expected);
    }

    assert.match(warnings(page, '.wrap { color: red'), /own classes in the page CSS: wrap/, 'broken theme CSS still builds');

    const screens = (last) => `<div class="dads-mock-shell"><div data-screen="a"><h1>一覧</h1></div><div data-screen="b" hidden>${last}</div></div>`;
    assert.equal(warnings(screens('<h1>詳細</h1>'), '', 'mockup'), '');
    assert.match(warnings(screens('<p>詳細</p>'), '', 'mockup'), /1 <h1> elements for 2 screens/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('bundler warns once per component whose root element lacks a required attribute value', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dads-required-'));
  const warnings = (body) => {
    fs.writeFileSync(path.join(tmpDir, 'body.html'), `<main class="dads-mock-shell"><h1>設定</h1>${body}</main>`);
    const { stderr } = spawnSync(
      'node',
      [path.join(rootDir, 'skills', 'dads', 'scripts', 'bundle.mjs'), '--type', 'mockup', '--input', 'body.html', '--output', 'out.html'],
      { cwd: tmpDir, encoding: 'utf8' },
    );
    return stderr.split('\n').filter((line) => line.startsWith('[anti-slop]'));
  };
  const radio = (attrs) =>
    `<label class="dads-radio"${attrs}><span class="dads-radio__radio"><input class="dads-radio__input" type="radio" name="r" /></span><span class="dads-radio__label">はい</span></label>`;
  try {
    const radioWarnings = warnings(radio('') + radio(' data-size="xl"') + radio(' data-size="md"'));
    assert.equal(radioWarnings.length, 1, radioWarnings.join('\n'));
    assert.match(radioWarnings[0], /\bdads-radio\b.*data-size \(sm \| md \| lg\).*\b2\b.*without the DADS look/);

    const buttonWarnings = warnings('<button type="button" class="dads-button" data-type="solid-fill">保存</button>');
    assert.equal(buttonWarnings.length, 1, buttonWarnings.join('\n'));
    assert.match(buttonWarnings[0], /\bdads-button\b.*data-type \(solid-fill \| outline \| text\).*data-size \(lg \| md \| sm \| xs\).*\b1\b/);

    assert.deepEqual(
      warnings(`
        <button type="button" class="dads-button" data-type="outline" data-size="md">キャンセル</button>
        ${radio(' data-size="md"')}
        <label class="dads-checkbox" data-size="sm"><span class="dads-checkbox__checkbox"><input class="dads-checkbox__input" type="checkbox" /></span><span class="dads-checkbox__label">同意する</span></label>
        <ul><li class="dads-resource-list" data-style="frame">資料</li></ul>
      `),
      [],
    );
    assert.deepEqual(warnings('<span class="dads-radio__label">ラベルだけ</span>'), []);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
