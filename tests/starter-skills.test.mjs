import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { STARTER_SKILLS } from '../scripts/build-skills.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skillDir = (name) => path.join(rootDir, 'skills', name);

test('each starter skill is a self-contained folder that names its editable rules', () => {
  for (const name of STARTER_SKILLS) {
    const md = fs.readFileSync(path.join(skillDir(name), 'SKILL.md'), 'utf8');
    assert.match(md, new RegExp(`^---\\nname: ${name}\\n`), `${name}: frontmatter must start with name`);
    assert.match(md, /^description: .{20,}$/m, `${name}: description is missing`);
    assert.match(md, /^## 会社に合わせて変える所$/m, `${name}: needs a "会社に合わせて変える所" section`);
    const template = path.join(skillDir(name), 'references', 'template.html');
    const html = fs.readFileSync(template, 'utf8');
    assert.match(html, /会社に合わせて変える所/, `${name}: template must mark the editable CSS variables`);
    assert.doesNotMatch(html, /<(link|script)\b|@import|url\(\s*['"]?https?:/i, `${name}: template must not load external files`);
    assert.doesNotMatch(html, /linear-gradient|radial-gradient/, `${name}: no decorative gradients`);
    assert.match(html, /class="table-wrap"/, `${name}: tables need an overflow wrapper`);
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
    for (const file of fs.readdirSync(scriptsDir)) {
      const text = fs.readFileSync(path.join(scriptsDir, file), 'utf8');
      const match = text.match(forbidden);
      assert.equal(match, null, `Forbidden pattern "${match?.[0]}" in skills/${entry.name}/scripts/${file}`);
    }
  }
});

test('monthly-report script computes month-over-month changes from a CSV path', () => {
  const script = path.join(skillDir('monthly-report'), 'scripts', 'monthly-changes.mjs');
  const sample = path.join(skillDir('monthly-report'), 'references', 'sample-metrics.csv');
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'monthly-report-'));
  try {
    const json = JSON.parse(execFileSync('node', [script, sample, '--format', 'json'], { encoding: 'utf8' }));
    assert.equal(json.month, '2026-11');
    assert.equal(json.previousMonth, '2026-10');
    const sales = json.items.find((it) => it.metric === '売上（万円）');
    assert.deepEqual(
      { value: sales.value, previous: sales.previous, diff: sales.diff, pct: sales.pct, direction: sales.direction },
      { value: 1310, previous: 1245, diff: 65, pct: 5.2, direction: 'up' },
    );

    const csv = path.join(tmpDir, 'm.csv');
    fs.writeFileSync(csv, '月,A,"B <x>"\n2026/1,0,5\n2025-12,10,\n');
    const out = path.join(tmpDir, 'mom.html');
    execFileSync('node', [script, csv, '--output', out], { stdio: 'pipe' });
    const html = fs.readFileSync(out, 'utf8');
    assert.match(html, /2026-01 の主要指標/);
    assert.match(html, /<th scope="row">A<\/th><td class="num">0<\/td><td class="num">10<\/td><td class="num">▼ -10<\/td><td class="num">-100\.0%<\/td>/);
    assert.match(html, /B &lt;x&gt;<\/th><td class="num">5<\/td><td class="num">—<\/td><td class="num">—<\/td>/);
    assert.match(html, /class="table-wrap"/);

    const first = execFileSync('node', [script, csv, '--month', '2025-12'], { encoding: 'utf8' });
    assert.match(first, /前月（2025-11）のデータがないため/);

    const missing = spawnSync('node', [script, path.join(tmpDir, 'none.csv')], { encoding: 'utf8' });
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /CSV を読めません/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
