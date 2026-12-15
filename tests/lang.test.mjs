import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { bundle as carbonBundle } from '../skills/carbon/scripts/bundle.mjs';
import { bundle as fluentBundle } from '../skills/fluent/scripts/bundle.mjs';
import { SAMPLE_SETS, samplePlan } from '../scripts/sample-plan.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const JAPANESE = /[぀-ヿ㐀-鿿]/;
const bodyOf = (html) => html.slice(html.indexOf('<body'), html.lastIndexOf('<script>'));
const styleOf = (html) => html.slice(html.indexOf('<style>'), html.indexOf('</style>'));

const chart = (spec) => `<div data-chart="${spec.kind}"><script type="application/json">${JSON.stringify(spec)}</script></div>`;

// One page of each type that makes the bundler write its own words: contents, deck controls,
// table regions, chart legends and data tables, meter status and sparkline labels.
const BODIES = {
  carbon: {
    doc: `<main class="cj-doc"><header class="cj-doc__header"><h1>Report</h1></header><section class="cj-section"><h2>One</h2><table><thead><tr><th>A</th><th>B</th><th>C</th></tr></thead><tbody><tr><td>x</td><td>1</td><td>2</td></tr></tbody></table></section><section class="cj-section"><h2>Two</h2>${chart({ kind: 'bar', title: 'Sales', unit: '¥', labels: ['Jun', 'Jul'], series: [{ name: 'Plan', values: [120000, 240000] }, { name: 'Actual', values: [130000, 250000] }] })}</section></main>`,
    slides: '<section class="cj-slide cj-slide--cover"><h1>Cover</h1></section><section class="cj-slide"><h2>Point</h2></section>',
    dashboard: `<main class="cj-dash"><h1>KPIs</h1>${chart({ kind: 'meter', label: 'Progress', value: 72, peak: 80, status: 'warning' })}${chart({ kind: 'sparkline', values: [1, 2, 3] })}${chart({ kind: 'donut', title: 'Mix', items: [{ label: 'A', value: 1 }, { label: 'B', value: 2 }] })}</main>`,
  },
  fluent: {
    doc: `<main class="fj-doc"><header class="fj-doc__header"><h1>Report</h1></header><section class="fj-section"><h2>One</h2><table><thead><tr><th>A</th><th>B</th><th>C</th></tr></thead><tbody><tr><td>x</td><td>1</td><td>2</td></tr></tbody></table></section><section class="fj-section"><h2>Two</h2>${chart({ kind: 'bar', title: 'Sales', unit: '¥', labels: ['Jun', 'Jul'], series: [{ name: 'Plan', values: [120000, 240000] }, { name: 'Actual', values: [130000, 250000] }] })}</section></main>`,
    slides: '<section class="fj-slide fj-slide--cover"><h1>Cover</h1></section><section class="fj-slide"><h2>Point</h2></section>',
    dashboard: `<main class="fj-dash"><h1>KPIs</h1><span class="fui-PresenceBadge fui-PresenceBadge--available"></span>${chart({ kind: 'meter', label: 'Progress', value: 72, peak: 80, status: 'warning' })}${chart({ kind: 'sparkline', values: [1, 2, 3] })}${chart({ kind: 'donut', title: 'Mix', items: [{ label: 'A', value: 1 }, { label: 'B', value: 2 }] })}</main>`,
  },
};

for (const [name, bundle] of [['carbon', carbonBundle], ['fluent', fluentBundle]]) {
  test(`${name}: --lang en writes <html lang="en"> and the bundler's own words in English`, () => {
    for (const [type, body] of Object.entries(BODIES[name])) {
      const { html } = bundle({ type, title: 'Deck', body, lang: 'en' });
      assert.match(html, /^<!doctype html>\n<html lang="en"/);
      assert.doesNotMatch(bodyOf(html), JAPANESE, `${type}: no Japanese in an English page`);
    }
    const doc = bundle({ type: 'doc', body: BODIES[name].doc, lang: 'en' }).html;
    assert.match(doc, /aria-label="Contents"/);
    assert.match(doc, /aria-label="Legend"/);
    assert.match(doc, /Data table/);
    assert.match(doc, />250K</, 'axis ticks use K / M / B in English');
    assert.match(doc, /<title>Document<\/title>/, 'the default title is in the page language');
    const slides = bundle({ type: 'slides', title: 'Deck', body: BODIES[name].slides, lang: 'en' }).html;
    assert.match(slides, /aria-roledescription="slide"/);
    assert.match(slides, /aria-label="Previous slide"[\s\S]*aria-label="Next slide"/);
    const dash = bundle({ type: 'dashboard', body: BODIES[name].dashboard, lang: 'en' }).html;
    assert.match(dash, /At risk/);
    assert.match(dash, /Target 80/);
  });

  test(`${name}: Japanese is the default, and keeps the Japanese words and typography`, () => {
    const ja = bundle({ type: 'doc', body: BODIES[name].doc }).html;
    assert.match(ja, /^<!doctype html>\n<html lang="ja"/);
    assert.match(ja, /aria-label="目次"/);
    assert.match(ja, /凡例/);
    assert.match(ja, />25万</, 'axis ticks use 万 in Japanese');
    assert.match(ja, /<title>文書<\/title>/);
    const slides = bundle({ type: 'slides', title: '会議', body: BODIES[name].slides }).html;
    assert.match(slides, /aria-roledescription="スライド"/);
    // Japanese line breaking and kana spacing are scoped to a Japanese page, so English text keeps the defaults.
    const css = styleOf(ja);
    assert.match(css, /body:where\(:lang\(ja\)\)\{line-break:strict;word-break:auto-phrase/);
    assert.doesNotMatch(css, /(^|\})body\{[^}]*word-break:auto-phrase/);
    assert.match(css, /:where\(:lang\(ja\)\)\{font-feature-settings:[^}]*"palt" 1/);
  });

  test(`${name}: the CLI takes --lang and refuses a value that is not a language tag`, () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `${name}-lang-`));
    try {
      fs.writeFileSync(path.join(tmpDir, 'body.html'), BODIES[name].doc);
      const bundler = path.join(rootDir, 'skills', name, 'scripts', 'bundle.mjs');
      const ok = spawnSync('node', [bundler, '--type', 'doc', '--lang', 'en', '--input', 'body.html', '--output', 'out.html'], { cwd: tmpDir, encoding: 'utf8' });
      assert.equal(ok.status, 0, ok.stderr);
      assert.match(fs.readFileSync(path.join(tmpDir, 'out.html'), 'utf8'), /<html lang="en"/);
      const bad = spawnSync('node', [bundler, '--type', 'doc', '--lang', 'en"><script>', '--input', 'body.html', '--output', 'bad.html'], { cwd: tmpDir, encoding: 'utf8' });
      assert.notEqual(bad.status, 0);
      assert.match(bad.stderr, /--lang must be a language tag/);
      assert.ok(!fs.existsSync(path.join(tmpDir, 'bad.html')));
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
}

test('carbon: an English page does not download IBM Plex Sans JP', () => {
  const en = carbonBundle({ type: 'doc', body: BODIES.carbon.doc, lang: 'en' }).html;
  const ja = carbonBundle({ type: 'doc', body: BODIES.carbon.doc }).html;
  assert.doesNotMatch(en, /IBM\+Plex\+Sans\+JP/);
  assert.match(en, /family=IBM\+Plex\+Sans:wght/);
  assert.match(ja, /IBM\+Plex\+Sans\+JP/);
});

test('fluent: only a Japanese page puts the Japanese UI fonts first', () => {
  const css = styleOf(fluentBundle({ type: 'doc', body: BODIES.fluent.doc, lang: 'en' }).html);
  assert.match(css, /\[data-fluent-theme\]:where\(:lang\(ja\)\)\{--fontFamilyBase:'Yu Gothic UI'/);
  assert.doesNotMatch(css, /\[data-fluent-theme\]\{--fontFamilyBase:'Yu Gothic UI'/);
});

test('dads: --lang en writes <html lang="en">, English chart and table labels, and Japanese tracking only on Japanese pages', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dads-lang-'));
  try {
    const body = '<main class="dads-doc"><table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>x</td><td>1</td></tr></tbody></table><div data-chart="bar"><script type="application/json">{"labels":["Jun","Jul"],"series":[{"name":"Sales","values":[1,2]}]}</script></div></main>';
    fs.writeFileSync(path.join(tmpDir, 'body.html'), body);
    const bundler = path.join(rootDir, 'skills', 'dads', 'scripts', 'bundle.mjs');
    const run = (lang, out) => spawnSync('node', [bundler, '--type', 'doc', ...(lang ? ['--lang', lang] : []), '--input', 'body.html', '--output', out], { cwd: tmpDir, encoding: 'utf8' });
    assert.equal(run('en', 'en.html').status, 0);
    assert.equal(run('', 'ja.html').status, 0);
    const en = fs.readFileSync(path.join(tmpDir, 'en.html'), 'utf8');
    const ja = fs.readFileSync(path.join(tmpDir, 'ja.html'), 'utf8');
    assert.match(en, /<html lang="en"/);
    assert.match(en, /aria-label="Table"/);
    assert.match(en, /aria-label="Bar chart"/);
    assert.match(ja, /<html lang="ja"/);
    assert.match(ja, /aria-label="表"/);
    assert.match(ja, /aria-label="縦棒グラフ"/);
    assert.match(ja, /body:where\(:lang\(ja\)\) \{\s*letter-spacing: 0\.02em;\s*font-feature-settings: 'palt' 1;/);
    assert.equal(run('not a tag', 'bad.html').status, 1);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('the sample build lists every English sample with an English title and skips the ones whose body is not written', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sample-plan-'));
  try {
    // Every Japanese source, and one English body and its script for carbon only.
    for (const [skill, set] of Object.entries(SAMPLE_SETS)) {
      fs.mkdirSync(path.join(tmpDir, 'samples', skill), { recursive: true });
      for (const sample of set.samples) {
        assert.ok(sample.title.ja && sample.title.en && !JAPANESE.test(sample.title.en), `${skill}/${sample.name} has a Japanese and an English title`);
        fs.writeFileSync(path.join(tmpDir, 'samples', skill, `body-${sample.body ?? sample.name}.html`), '');
        if (sample.script) fs.writeFileSync(path.join(tmpDir, 'samples', skill, sample.script), '');
      }
    }
    fs.mkdirSync(path.join(tmpDir, 'samples', 'carbon', 'en'));
    fs.writeFileSync(path.join(tmpDir, 'samples', 'carbon', 'en', 'body-report.html'), '');
    fs.writeFileSync(path.join(tmpDir, 'samples', 'carbon', 'en', 'body-mockup.html'), ''); // its behavior script is missing

    const { runs, skipped } = samplePlan(tmpDir);
    const japanese = Object.values(SAMPLE_SETS).reduce((n, set) => n + set.samples.length, 0);
    assert.equal(runs.filter((r) => r.lang === 'ja').length, japanese);
    const english = runs.filter((r) => r.lang === 'en');
    assert.deepEqual(english.map((r) => `${r.skill}/${r.name}`), ['carbon/report']);
    const [report] = english;
    const arg = (name) => report.args[report.args.indexOf(name) + 1];
    assert.equal(arg('--lang'), 'en');
    assert.equal(arg('--title'), SAMPLE_SETS.carbon.samples.find((s) => s.name === 'report').title.en);
    assert.equal(arg('--output'), path.join(tmpDir, 'samples', 'carbon', 'en', 'sample-report.html'));
    assert.ok(skipped.includes('carbon/en/mockup'), 'an English mockup without its script is skipped');
    assert.equal(skipped.length, japanese - 1);
    for (const run of runs.filter((r) => r.lang === 'ja')) assert.equal(run.args[run.args.indexOf('--lang') + 1], 'ja');

    // A missing Japanese body is an error, not a skip.
    fs.rmSync(path.join(tmpDir, 'samples', 'dads', 'body-report.html'));
    assert.throws(() => samplePlan(tmpDir), /missing Japanese sample source: samples\/dads\/body-report\.html/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
