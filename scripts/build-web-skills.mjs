#!/usr/bin/env node
/**
 * Build script-free Web / Cloud AI skill packages (.zip) under dist/web-skills/
 * for gemini.google.com (Skills & Gems), Gemini in Chrome, and Claude.ai.
 *
 * dads-web.zip has:
 *   - SKILL.md at the archive root (uppercase, YAML frontmatter)
 *   - references/*.md containing pre-bundled DADS HTML/CSS/runtime templates
 * carbon-web.zip has:
 *   - SKILL.md at the archive root (from src/carbon/web/SKILL.md)
 *   - references/template-<type>.md: a finished body example and the full HTML shell, both made
 *     by the carbon bundler, so a web AI copies Carbon markup instead of running a script
 *   - references/charts.md, icons.md, components.md and the Carbon LICENSE files
 * fluent-web.zip has the same shape, made by the fluent bundler (light theme), with the Fluent UI
 * LICENSE files.
 * Every .zip has
 *   - ZERO executable scripts (.js/.py/.sh) and ZERO OS metadata (.DS_Store/__MACOSX)
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { bundle } from '../skills/carbon/scripts/bundle.mjs';
import { expandCharts } from '../skills/carbon/scripts/charts.mjs';
import { parseCss, stylesheetClasses } from '../skills/carbon/scripts/shared/css.mjs';
import { expandIcons } from '../skills/carbon/scripts/markup.mjs';
import { bundle as fluentBundle, themePalette } from '../skills/fluent/scripts/bundle.mjs';
import { expandCharts as fluentCharts } from '../skills/fluent/scripts/charts.mjs';
import { fillSlots as fluentSlots, expandIcons as fluentIcons } from '../skills/fluent/scripts/markup.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'dist', 'web-skills');

const WEB_SKILLS = [
  {
    id: 'dads-doc',
    type: 'doc',
    title: 'DADS document (web AI edition)',
    components: 'accordion,button,notification-banner,table',
    description:
      'Generates business HTML documents (technical evaluations, PR review guides, internal rules, meeting minutes) as single HTML files with the official tokens of Japan\'s Digital Agency Design System (DADS), in the language of the request. For web AIs (Gemini / Claude.ai) that cannot run scripts.',
    usage: 'Technical evaluation reports, PR explainers, internal guidelines, meeting minutes, research reports',
    bodyGuide: `\`\`\`html
<main class="dads-doc">
  <header class="dads-doc-header">
    <div class="dads-doc-kicker">
      <span class="dads-badge dads-badge--primary">Type badge</span>
    </div>
    <h1>Title (short, one line)</h1>
    <p class="dads-doc-lead">Summarize the conclusion and purpose in 2–3 sentences.</p>
    <dl class="dads-doc-meta">
      <div><dt>Date</dt><dd>YYYY-MM-DD</dd></div>
      <div><dt>Audience</dt><dd>Intended readers</dd></div>
    </dl>
  </header>

  <section class="dads-section">
    <h2>1. Conclusion and summary</h2>
    <p>Body text...</p>
  </section>
</main>
\`\`\``,
  },
  {
    id: 'dads-kpi-dashboard',
    type: 'dashboard',
    title: 'DADS KPI dashboard (web AI edition)',
    components: 'button,table',
    description:
      'Generates KPI dashboards as single HTML files that follow the official 7 color themes of the Digital Agency\'s practical dashboard design guidebook (2026 edition), in the language of the request. For web AIs (Gemini / Claude.ai) that cannot run scripts.',
    usage: 'Monthly KPI monitoring, sales and usage reports, campaign impact dashboards',
    bodyGuide: `\`\`\`html
<main class="dads-dash">
  <header class="dads-dash-header">
    <div><h1>Dashboard title</h1></div>
    <div class="dads-dash-meta">
      <span class="dads-badge dads-badge--primary">Monthly KPIs</span>
      <span>Period: YYYY-MM-DD to YYYY-MM-DD</span>
    </div>
  </header>

  <section class="dads-kpi-grid" aria-label="Key metrics">
    <article class="dads-kpi-card dads-kpi-card--highlight">
      <span class="dads-kpi-label">Top KPI</span>
      <div class="dads-kpi-value">48<span class="dads-kpi-unit">deals</span></div>
      <span class="dads-kpi-delta dads-kpi-delta--up">+12.5% ▲ vs. last month</span>
    </article>
  </section>

  <section class="dads-dash-grid">
    <article class="dads-dash-panel">
      <div class="dads-dash-panel-head"><h2>Breakdown chart</h2></div>
      <!-- Place horizontal bars (.dads-bar-row) or an SVG line chart (zero baseline) -->
    </article>
  </section>
</main>
\`\`\``,
  },
  {
    id: 'dads-slides',
    type: 'slides',
    title: 'DADS presentation slides (web AI edition)',
    components: 'table',
    description:
      'Generates 16:9 HTML slides that follow Japan\'s Digital Agency Design System (DADS) as a single HTML file (keyboard control, one column on phones, one slide per page when printed to PDF), in the language of the request. For web AIs (Gemini / Claude.ai) that cannot run scripts.',
    usage: 'Executive and regular meeting decks, tech talk slides, proposals, retrospectives',
    bodyGuide: `\`\`\`html
<div class="dads-deck" role="region" aria-label="Slides">
  <section class="dads-slide dads-slide--cover is-active">
    <h1>Presentation title</h1>
    <p class="dads-slide-sub">Subtitle, date, presenter</p>
  </section>

  <section class="dads-slide">
    <div class="dads-slide-head"><h2>A heading that states the conclusion</h2></div>
    <div class="dads-slide-body">
      <div class="dads-slide-cols">
        <div class="dads-slide-card"><h3>Point 1</h3><p>Explanation...</p></div>
        <div class="dads-slide-card dads-slide-card--accent"><h3>Point 2</h3><p>Explanation...</p></div>
      </div>
    </div>
    <div class="dads-slide-foot"><span>Title</span><span>2</span></div>
  </section>
</div>
<div class="dads-slide-progress-bar"><div class="dads-slide-progress-fill" data-slide-progress></div></div>
<nav class="dads-slide-nav" aria-label="Slide controls">
  <span>Move with ← → / Space; print from the browser to make a PDF</span>
  <div class="dads-slide-nav-btns">
    <button type="button" data-slide-prev>Previous</button>
    <span data-slide-counter>1 / 2</span>
    <button type="button" data-slide-next>Next</button>
  </div>
</nav>
\`\`\``,
  },
  {
    id: 'dads-mockup',
    type: 'mockup',
    title: 'DADS business UI mockup (web AI edition)',
    components: 'button,checkbox,form-control-label,input-text,notification-banner,select,table,textarea',
    description:
      'Generates interactive business UI mockups as single HTML files with the official forms, buttons, tables and notification banners of Japan\'s Digital Agency Design System (DADS), in the language of the request. For web AIs (Gemini / Claude.ai) that cannot run scripts.',
    usage: 'Application forms, admin screen prototypes, approval workflow UI mockups',
    bodyGuide: `\`\`\`html
<div class="dads-mock-shell">
  <header class="dads-mock-topbar">
    <div class="dads-mock-brand">
      <span>App name</span>
      <span class="dads-badge dads-badge--primary">UI mockup</span>
    </div>
  </header>
  <main class="dads-mock-main">
    <div class="dads-mock-heading"><h1>Screen title</h1></div>
    <div class="dads-mock-card">
      <!-- Place the official .dads-input-text / .dads-select / .dads-checkbox / .dads-button / .dads-table -->
    </div>
  </main>
</div>
\`\`\``,
  },
];

// Minimal zero-dependency ZIP writer (STORE/DEFLATE, UTF-8 filenames, no OS metadata)
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function createZipBuffer(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const { name, content } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const rawBuf = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
    const compressed = zlib.deflateRawSync(rawBuf, { level: 9 });
    const crc = crc32(rawBuf);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // UTF-8 flag
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt16LE(0, 10); // time
    local.writeUInt16LE(0x5421, 12); // fixed date (deterministic build)
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(rawBuf.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    localParts.push(local, nameBuf, compressed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4); // version made by
    central.writeUInt16LE(20, 6); // version needed
    central.writeUInt16LE(0x0800, 8); // UTF-8 flag
    central.writeUInt16LE(8, 10); // deflate
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0x5421, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(rawBuf.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, nameBuf);

    offset += local.length + nameBuf.length + compressed.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

function generateHtmlShell(skill) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dads-web-'));
  const bodyFile = path.join(tmpDir, 'body.html');
  const outFile = path.join(tmpDir, 'template.html');
  try {
    fs.writeFileSync(bodyFile, '<!-- CONTENT_HERE -->', 'utf8');
    execFileSync(
      'node',
      [
        path.join(rootDir, 'skills', 'dads', 'scripts', 'bundle.mjs'),
        '--type',
        skill.type,
        '--palette',
        'blue',
        '--title',
        '{{TITLE}}',
        '--components',
        skill.components,
        '--input',
        bodyFile,
        '--output',
        outFile,
      ],
      { stdio: 'pipe' },
    );
    return fs.readFileSync(outFile, 'utf8');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function buildTemplateMarkdown(skill, htmlShell) {
  return `# ${skill.title} — official DADS single HTML template

The \`<style>\` and \`<script>\` of the HTML template below were generated automatically from the official tokens of the Digital Agency Design System (\`@digital-go-jp/design-tokens@2.1.0\`) and the official component CSS.

**Output rules**:
- Include the contents of the \`<style>\` block in the output HTML's \`<head>\` as they are, without leaving anything out or changing it.
- \`data-palette="blue"\` can be changed to \`blue\` / \`light-blue\` / \`cyan\` / \`green\` / \`orange\` / \`red\` / \`solid-gray\` as the user asks (\`blue\` when not specified).
- Set \`lang\` on \`<html>\` to the document's language: keep \`lang="ja"\` for Japanese, change it to \`lang="en"\` for English.
- Replace only \`{{TITLE}}\` and \`<!-- CONTENT_HERE -->\` to fit the user's request.

## Basic structure of the body HTML

${skill.bodyGuide}

## Complete HTML template

\`\`\`html
${htmlShell.trim()}
\`\`\`
`;
}

function buildSingleSkillMd(skill) {
  return `---
name: ${skill.id}
description: ${skill.description}
license: MIT
compatibility: gemini, gemini-in-chrome, claude-web
---

# ${skill.title}

## Use
${skill.usage}

## Steps (no scripts, for web / cloud AI)

1. Read the attached \`references/dads-template.md\`.
2. Use the template's \`<style>\` and \`<script>\` as they are, without changing or leaving anything out, and generate a **complete single HTML file** with only \`{{TITLE}}\` and \`<!-- CONTENT_HERE -->\` filled in, in the language of the user's request.
3. Where Gemini's Canvas or Claude's Artifacts are available, output it as a single HTML file that previews as it is.

## Design and quality rules (required)
- **Language**: write in the language the user writes in, or asks for, and set \`lang\` on \`<html>\` to match (\`ja\` or \`en\`).
- **Official 7-color palette**: set \`blue\` (default) / \`light-blue\` / \`cyan\` / \`green\` / \`orange\` / \`red\` / \`solid-gray\` in \`<html data-palette="...">\`.
- **No AI slop**: no decorative gradients (\`linear-gradient\`), purple neon color schemes, decorative kickers above headings, or thick one-sided borders on rounded cards (\`border-left: 8px\` and the like).
- **Accessibility**: contrast of 4.5:1 or more, \`<thead>\` / \`<th>\` in tables, half-width digits for numbers.
`;
}

function buildAllInOneSkillMd() {
  return `---
name: dads
description: Independent third-party skill (web / cloud AI edition) that uses the public MIT assets of Japan's Digital Agency Design System (DADS) to generate single HTML documents, KPI dashboards, 16:9 slides and business UI mockups. Writes the document in the language of the request, Japanese or English (デジタル庁デザインシステム・ドキュメント・KPI ダッシュボード・スライド・UI モック).
license: MIT
compatibility: gemini, gemini-in-chrome, claude-web
---

# dads — single HTML generation with DADS (web / cloud AI edition)

> Independent third-party skill maintained by Artifact Share (not affiliated with or endorsed by Japan's Digital Agency). Uses public MIT-licensed design tokens and component CSS from \`digital-go-jp\`.
> 本スキルは Artifact Share が公開する独立したサードパーティ製スキルです（デジタル庁の公式提供物ではありません）。

One skill generates four kinds of single HTML file. Pick one matching template from \`references/\` by the user's argument (\`doc\` / \`dashboard\` / \`slides\` / \`mockup\`) or by the request.

| Type | Request examples | Template |
|---|---|---|
| \`doc\` | Technical evaluation, PR review guide, internal rules, meeting minutes, report | \`references/template-doc.md\` |
| \`dashboard\` | KPI dashboard, monthly report, metrics monitor, chart analysis | \`references/template-dashboard.md\` |
| \`slides\` | Presentation slides, internal meeting deck, proposal slides (16:9, printable to PDF) | \`references/template-slides.md\` |
| \`mockup\` | Application form, admin screen, working business UI mockup | \`references/template-mockup.md\` |

## Language
- Write the document in the language the user writes in, or in the language they ask for. A Japanese request gets a Japanese document; an English request gets an English document.
- Set \`lang\` on \`<html>\` to match: keep \`lang="ja"\` for Japanese, change it to \`lang="en"\` for English.
- Japanese typesetting rules apply only to Japanese documents. In an English document, write headings in sentence case, numbers with comma separators (\`1,241\`) and dates as \`Dec 3, 2026\`.

## Steps
1. Read one matching \`references/template-*.md\` from the table above.
2. Use the template's \`<style>\` and \`<script>\` as they are, without changing or leaving anything out, and generate a **complete single HTML file** with only \`{{TITLE}}\` and \`<!-- CONTENT_HERE -->\` filled in (and \`lang\` set as above).
3. Where Gemini's Canvas or Claude's Artifacts are available, output it as a single HTML file that previews as it is.

## Design and quality rules (required)
- **7-color palette**: set \`blue\` (default) / \`light-blue\` / \`cyan\` / \`green\` / \`orange\` / \`red\` / \`solid-gray\` in \`<html data-palette="...">\`.
- **No AI slop**: no decorative gradients (\`linear-gradient\`), purple neon color schemes, decorative kickers above headings, or thick one-sided borders on rounded cards.
- **Readability**: keep headings short and conclusion-first, and organize numbers and comparisons in tables and charts.
`;
}

function main() {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const allInOneEntries = [{ name: 'SKILL.md', content: buildAllInOneSkillMd() }];

  for (const skill of WEB_SKILLS) {
    const htmlShell = generateHtmlShell(skill);
    const templateMd = buildTemplateMarkdown(skill, htmlShell);
    allInOneEntries.push({
      name: `references/template-${skill.type}.md`,
      content: templateMd,
    });
  }

  writeZip('dads-web.zip', allInOneEntries);
  writeZip('carbon-web.zip', carbonWebEntries());
  writeZip('fluent-web.zip', fluentWebEntries());
}

// ---- carbon-web.zip -------------------------------------------------------------------------

const carbonSrc = path.join(rootDir, 'src', 'carbon');
const carbonSkill = path.join(rootDir, 'skills', 'carbon');

const CARBON_WEB_TYPES = [
  {
    type: 'doc',
    title: 'reports, proposals, meeting minutes and internal guides',
    charts: true,
    components: ['Link', 'List', 'Tag', 'Tile', 'Inline notification', 'Icon indicator', 'Accordion', 'Data table', 'Progress indicator', 'Structured list'],
    rules: [
      'One `h1`. Chapters are `section.cj-section > h2`, sections `h3`. With two or more chapters, write the table of contents as in the example (`nav.cj-toc` and the Accordion contents under the heading) and give each `h2` an `id`.',
      'Write the classes of lists, tables, the contents and grid columns as in the example. Wrap tables in `div.cds--data-table-content`; a table with one header row and three or more columns gets `data-stack` and `data-label` on each cell.',
      'Start a report with the conclusion lead, a proposal with the decision you need, and minutes with what was decided.',
    ],
  },
  {
    type: 'dashboard',
    title: 'monthly KPI dashboard',
    charts: true,
    components: ['Link', 'Tag', 'Tile', 'Inline notification', 'Icon indicator', 'Data table', 'Select', 'Date picker', 'Progress bar'],
    rules: [
      'Every Tile is `cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-N`, and the N in a row add up to 16.',
      'Write KPI changes with an arrow icon and a signed number, and show good or bad with an Icon indicator together with words.',
      'Do not put tables in Tiles; make `cds--data-table-container` a grid column of its own.',
      'In a Content switcher\'s `aria-controls`, list the ids of the panels it switches, separated by spaces, and put `hidden` on the second and later panels.',
    ],
  },
  {
    type: 'slides',
    title: 'meeting slides (16:9)',
    charts: true,
    components: ['List', 'Tag', 'Tile', 'Inline notification', 'Icon indicator', 'Data table', 'Progress indicator'],
    rules: [
      'Write each slide as `section.cj-slide`. The cover is `cj-slide--cover cds--g100`. `h1` only on the cover; from the second slide on, write the point as one sentence in the `h2`.',
      'Write each slide\'s `aria-roledescription`, `aria-label` and bottom footer (title and page number), and the final `nav.cj-deck__nav`, as in the example. Wrap everything in `main.cj-deck`.',
      'Columns are `cj-cols--2`, `cj-cols--3` and `cj-cols--wide-left`. Big numbers use `cj-stat__value` and `cj-stat__label`.',
    ],
  },
  {
    type: 'mockup',
    title: 'business screen mockups',
    charts: false,
    components: ['Button', 'Link', 'List', 'Tag', 'Tile', 'Inline notification', 'Icon indicator', 'Data table', 'Text input', 'Select', 'Text area', 'Checkbox', 'Radio button', 'Date picker', 'Toggle', 'Breadcrumb', 'Progress indicator'],
    rules: [
      'Build screens as `div.cj-page` inside Carbon\'s UI shell (Header, Side nav, `main.cds--content`).',
      'Make one `div.cj-page` screen per Side nav item, with an `id` and `data-screen`, and make all but the first `hidden`. Write the Side nav, breadcrumbs, Header and buttons that move between screens as `<a href="#…">` to the target screen\'s id (`a.cds--btn` when it looks like a button). The template\'s `<script>` does the switching.',
      'In `data-screen`, write which Side nav item is selected (for a new-item screen, the list screen\'s id). Build out every screen the Side nav lists.',
      'A `<script>` that adds behavior creates elements with `document.createElement` and `textContent` and makes no network requests.',
    ],
  },
];

const ICONS_AT_20 = ['menu', 'notification', 'user--avatar', 'switcher', 'help', 'checkmark--filled', 'error--filled', 'warning--filled', 'information--filled'];

function carbonAssets() {
  const read = (...parts) => fs.readFileSync(path.join(carbonSkill, 'assets', ...parts), 'utf8');
  return {
    icons: JSON.parse(read('carbon-icons', 'icons.json')).icons,
    palettes: JSON.parse(read('carbon-charts', 'palettes.json')),
    base: parseCss(read('cj', 'base.css')),
    types: Object.fromEntries(CARBON_WEB_TYPES.map(({ type }) => [type, parseCss(read('cj', `${type}.css`))])),
  };
}

// The html blocks of a components.md, each named by the "## Name" heading or "**Name**" line above it.
function componentBlocks(srcDir) {
  const markdown = fs.readFileSync(path.join(srcDir, 'references', 'components.md'), 'utf8');
  const blocks = [];
  let name = '';
  for (const part of markdown.split(/(```html\n[\s\S]*?```)/)) {
    if (part.startsWith('```html')) blocks.push({ name, html: part.slice(8, -3).replaceAll('…', '') });
    else for (const m of part.matchAll(/^(?:## |\*\*)(.+?)(?:\*\*)?$/gm)) name = m[1];
  }
  return blocks;
}
const chartExamples = (srcDir) => JSON.parse(fs.readFileSync(path.join(srcDir, 'web', 'chart-examples.json'), 'utf8'));
const chartBlock = ({ kind, spec }) => `<div data-chart="${kind}"><script type="application/json">${JSON.stringify(spec)}</script></div>`;
const bodyOf = (html) => html.slice(html.indexOf('>', html.indexOf('<body')) + 1, html.indexOf('\n<script>')).trim();

// The template's CSS covers every class of its type: the example, every documented component,
// every chart kind, and every class the cj layer styles.
function carbonTemplate({ type }, assets) {
  const example = fs.readFileSync(path.join(carbonSrc, 'web', `example-${type}.html`), 'utf8');
  const finished = bodyOf(bundle({ type, title: '{{TITLE}}', body: example }).html);
  const entry = CARBON_WEB_TYPES.find((t) => t.type === type);
  const blocks = componentBlocks(carbonSrc).filter((b) => entry.components.some((name) => b.name.startsWith(name)));
  const missing = entry.components.filter((name) => !blocks.some((b) => b.name.startsWith(name)));
  if (missing.length) throw new Error(`components.md has no html block for: ${missing.join(', ')}`);
  const charts = entry.charts ? chartExamples(carbonSrc).map(chartBlock).join('\n') : '';
  const cjClasses = [...stylesheetClasses(assets.base), ...stylesheetClasses(assets.types[type])].filter((c) => c.startsWith('cj-')).join(' ');
  const coverage = `${example}\n${blocks.map((b) => b.html).join('\n')}\n${charts}\n<div class="${cjClasses}"></div>`;
  const full = bundle({ type, title: '{{TITLE}}', body: coverage }).html;
  const shell = full.replace(bodyOf(full), '<!-- CONTENT_HERE -->');
  return { finished, shell };
}

function carbonTemplateMarkdown(entry, { finished, shell }) {
  return `# carbon ${entry.title} (web / cloud AI edition)

The HTML below was made by the local edition's bundler (\`scripts/bundle.mjs --type ${entry.type} --theme white\`). Its \`<style>\` holds only the rules this document type uses, taken from the official CSS of IBM's Carbon Design System (Apache-2.0).

## How to write

${entry.rules.map((rule) => `- ${rule}`).join('\n')}
- Do not leave out or rewrite the \`<style>\` and \`<script>\`. Replace only \`{{TITLE}}\` and \`<!-- CONTENT_HERE -->\`, and set \`lang\` on \`<html>\` to the document's language (\`ja\` or \`en\`).
- Write the text in the language of the request. The finished example below is a Japanese document; for an English document, keep its structure and write its text, including screen reader labels and the data table button, in English.
- Copy icons from the finished shapes in \`icons.md\`. ${entry.charts ? 'Copy charts from the finished charts in `charts.md`.' : 'This template has no chart CSS. Build screens that need charts with the dashboard template.'}
- Carbon components this template's CSS supports (\`components.md\`): ${entry.components.join(', ')}. Other components' classes have no CSS, so do not use them.

## Finished body example

\`\`\`html
${finished}
\`\`\`

## Complete HTML template

\`\`\`html
${shell.trim()}
\`\`\`
`;
}

function carbonChartsMarkdown(assets) {
  const sections = chartExamples(carbonSrc).map((example) => {
    const { html } = expandCharts(chartBlock(example), { type: 'doc', theme: 'white', palettes: assets.palettes });
    return `## ${example.heading}\n\n\`\`\`html\n${expandIcons(html, assets.icons).html}\n\`\`\`\n`;
  });
  return `# carbon finished charts (web / cloud AI edition)

Static SVG drawn by the local edition's bundler with the Carbon Charts CSS and palettes. To add a chart, copy the closest example and change only the title, item names, values and coordinates. The examples are in Japanese; in an English document, write the title, labels, data table and button text in English.

## What to change

- **Classes set the colors.** Series colors are \`fill-N-1-i\` (lines \`stroke-N-1-i\`, legend \`background-N-1-i\`). N is the number of series (14 for 6 or more), i is the series number counted from 1. Do not write color values.
- **Vertical position.** In a chart with a vertical axis (doc height 240), the y of value v is \`10 + (1 − v ÷ top) × 204\`, where top is 1.1 times the maximum. Place tick numbers and horizontal grid lines with the same formula. A bar's \`height\` is \`214 − y\` (the zero line is y = 214).
- **Horizontal position.** The center of item i (from 0) of n items is \`(i + 0.5) ÷ n × 100%\`. Shift bars from the center with \`transform="translate(−half the width,0)"\`. Bars are at most 16 wide.
- **Lines and areas.** Write the \`d\` of lines and areas with x on a 1000-wide scale (\`(i + 0.5) ÷ n × 1000\`) and y from the formula above.
- **Data table.** Rewrite the table in the last \`div.cj-chart__table\` of each chart with the same values. It opens with the data table button, and screen readers read it.
- **Legend.** With one series, write no legend.
- Always draw bars and areas from 0. Do not use status colors (red, yellow, green) for series.

${sections.join('\n')}`;
}

function carbonIconsMarkdown(assets) {
  const line = (name, size) => `- \`${name}\` (${size}): \`${expandIcons(`<svg data-icon="${name}" width="${size}" height="${size}"></svg>`, assets.icons).html}\``;
  const names = Object.keys(assets.icons);
  return `# carbon icons (web / cloud AI edition)

Shapes from @carbon/icons (Apache-2.0). Copy them as they are. To attach one to a component, add a \`class\` (for example \`class="cds--btn__icon"\`). For an icon that carries meaning, put \`role="img"\` and a \`<title>\` in place of \`aria-hidden="true"\`.

## 16px

${names.map((name) => line(name, 16)).join('\n')}

## 20px (Header, Inline notification)

${ICONS_AT_20.map((name) => line(name, 20)).join('\n')}
`;
}

function carbonWebEntries() {
  const assets = carbonAssets();
  const components = fs
    .readFileSync(path.join(carbonSrc, 'references', 'components.md'), 'utf8')
    .replace(
      /^# .*\n/,
      (title) =>
        `${title}\n> Web edition note: replace \`<svg data-icon="…">\` with the finished shapes in \`icons.md\`. Where this guide says "the bundler" does something, write the result yourself as in the template's "Finished body example".\n`,
    );
  return [
    { name: 'SKILL.md', content: fs.readFileSync(path.join(carbonSrc, 'web', 'SKILL.md')) },
    ...CARBON_WEB_TYPES.map((entry) => ({
      name: `references/template-${entry.type}.md`,
      content: carbonTemplateMarkdown(entry, carbonTemplate(entry, assets)),
    })),
    { name: 'references/charts.md', content: carbonChartsMarkdown(assets) },
    { name: 'references/icons.md', content: carbonIconsMarkdown(assets) },
    { name: 'references/components.md', content: components },
    { name: 'LICENSES/carbon-styles.txt', content: fs.readFileSync(path.join(carbonSkill, 'assets', 'carbon-styles', 'LICENSE')) },
    { name: 'LICENSES/carbon-charts.md', content: fs.readFileSync(path.join(carbonSkill, 'assets', 'carbon-charts', 'LICENSE.md')) },
    { name: 'LICENSES/carbon-icons.txt', content: fs.readFileSync(path.join(carbonSkill, 'assets', 'carbon-icons', 'LICENSE')) },
  ];
}

// ---- fluent-web.zip -------------------------------------------------------------------------

const fluentSrc = path.join(rootDir, 'src', 'fluent');
const fluentSkill = path.join(rootDir, 'skills', 'fluent');

// Variant classes each template's CSS keeps beyond its example and the components.md blocks, so a
// web AI can pick any status color or MessageBar intent the guides name.
const FLUENT_STATUS = [
  'fui-Badge fui-Badge--tint fui-Badge--outline fui-Badge--rounded fui-Badge--success fui-Badge--warning fui-Badge--danger fui-Badge--severe fui-Badge--important fui-Badge--informative fui-Badge--subtle',
  'fui-MessageBar fui-MessageBar--success fui-MessageBar--warning fui-MessageBar--error fui-MessageBar--multiline',
  'fui-Avatar fui-Avatar--brand fui-Avatar--24 fui-Avatar--28',
];

const FLUENT_WEB_TYPES = [
  {
    type: 'doc',
    title: 'reports, proposals, meeting minutes and internal guides',
    charts: true,
    components: ['Link', 'Badge', 'Card', 'MessageBar', 'Accordion', 'Table', 'Avatar', 'ProgressBar', 'Divider', 'Tag'],
    rules: [
      'One `h1`. Chapters are `section.fj-section > h2`, sections `h3`. With two or more chapters, write the table of contents as in the example (`nav.fj-toc` inside `div.fj-doc-layout--toc`, and the Accordion contents under the heading) and give each `h2` an `id`.',
      'Wrap tables in `div.fj-table` as in the example and give them `fui-Table` and the other classes. A table with one header row and three or more columns gets `data-stack` and `data-label` on each cell.',
      'Start a report with the conclusion lead, a proposal with the decision you need, and minutes with what was decided. Put asides as Cards in `div.fj-cards`.',
    ],
  },
  {
    type: 'dashboard',
    title: 'monthly KPI dashboard',
    charts: true,
    components: ['Button', 'Link', 'Badge', 'Card', 'MessageBar', 'Table', 'Avatar', 'TabList', 'Forms', 'ProgressBar', 'Divider', 'Toolbar', 'Tag'],
    rules: [
      'Every tile is a Card (`fui-Card fui-Card--large`). KPIs get `fj-kpi`, four in a row (4 columns at 1024px and wider). Set other tiles\' widths with `fj-span-3` to `fj-span-8` or `fj-span-12`, adding up to 12 per row.',
      'Write KPI changes with an arrow icon and a signed number, and show good or bad with a Badge (`--tint` with `--success`, `--warning` or `--danger`) containing words and an icon.',
      'Chart titles use `aria-level="2"`. Put tables in a Card, with the title and count in `fj-tile__header`.',
      'Switch the aggregation unit with a TabList (`fui-Tab--subtle fui-Tab--small`). In `aria-controls`, list the ids of the panels it switches, separated by spaces, and put `hidden` on the second and later panels.',
    ],
  },
  {
    type: 'slides',
    title: 'meeting slides (16:9)',
    charts: true,
    components: ['Badge', 'Card', 'MessageBar', 'Table', 'Avatar', 'ProgressBar', 'Divider', 'Tag'],
    rules: [
      'Write each slide as `section.fj-slide`. The cover is `fj-slide--cover` with `data-fluent-theme="dark"`. `h1` only on the cover; from the second slide on, write the point as one sentence in the `h2`.',
      'Write each slide\'s `aria-roledescription`, `aria-label` and bottom footer (title and page number), and the final `nav.fj-deck__nav`, as in the example. Wrap everything in `main.fj-deck`.',
      'Columns are `fj-cols--2`, `fj-cols--3` and `fj-cols--wide-left`. Big numbers go in a Card as `fj-stat__value` (unit in `fj-stat__unit`) and `fj-stat__label`. Timelines are `ol.fj-steps`.',
    ],
  },
  {
    type: 'mockup',
    title: 'business screen mockups',
    charts: false,
    components: ['Button', 'Link', 'Badge', 'Card', 'MessageBar', 'Accordion', 'Table', 'Avatar', 'TabList', 'Breadcrumb', 'Forms', 'ProgressBar', 'Divider', 'Toolbar', 'Tag'],
    rules: [
      'As in the example, place the header (`fj-shell__header`) at the top, the NavDrawer (`fj-shell__nav`) on the left and `main.fj-shell__main` inside `div.fj-shell`, and build screens as `div.fj-page`.',
      'Make one `div.fj-page` screen per Nav item, with an `id` and `data-screen`, and make all but the first `hidden`. Write the Nav, breadcrumbs, header and buttons that move between screens as `<a href="#…">` to the target screen\'s id (`a.fui-Button` when it looks like a button). The template\'s `<script>` does the switching.',
      'In `data-screen`, write which Nav item is selected (for a new-item screen, the list screen\'s id). Build out every screen the Nav lists.',
      'A `<script>` that adds behavior creates elements with `document.createElement` and `textContent` and makes no network requests.',
    ],
  },
];

// Icons the guides draw at 16 (KPI deltas, small buttons) beside the 20px set.
const FLUENT_ICONS_AT_16 = ['arrow_trending', 'arrow_trending_down', 'arrow_up', 'arrow_down', 'table', 'add', 'checkmark_circle_filled', 'warning_filled', 'info_filled', 'calendar_ltr'];

function fluentAssets() {
  const read = (...parts) => fs.readFileSync(path.join(fluentSkill, 'assets', ...parts), 'utf8');
  return {
    icons: JSON.parse(read('fluent-icons', 'icons.json')).icons,
    palette: themePalette(JSON.parse(read('fluent-charts', 'palette.json')), 'light'),
    base: parseCss(read('fj', 'base.css')),
    types: Object.fromEntries(FLUENT_WEB_TYPES.map(({ type }) => [type, parseCss(read('fj', `${type}.css`))])),
  };
}

// Like the carbon template: the CSS covers the example, every documented component, every chart
// kind, the status variants and every class the fj layer styles for this type.
function fluentTemplate(entry, assets) {
  const { type } = entry;
  const example = fs.readFileSync(path.join(fluentSrc, 'web', `example-${type}.html`), 'utf8');
  const finished = bodyOf(fluentBundle({ type, title: '{{TITLE}}', body: example }).html);
  const blocks = componentBlocks(fluentSrc).filter((b) => entry.components.some((name) => b.name.startsWith(name)));
  const missing = entry.components.filter((name) => !blocks.some((b) => b.name.startsWith(name)));
  if (missing.length) throw new Error(`fluent components.md has no html block for: ${missing.join(', ')}`);
  const charts = entry.charts ? chartExamples(fluentSrc).map(chartBlock).join('\n') : '';
  const fjClasses = [...stylesheetClasses(assets.base), ...stylesheetClasses(assets.types[type])].filter((c) => c.startsWith('fj-')).join(' ');
  const status = FLUENT_STATUS.map((classes) => `<span class="${classes}"></span>`).join('');
  const coverage = `${example}\n${blocks.map((b) => b.html).join('\n')}\n${charts}\n${status}<div class="${fjClasses}"></div>`;
  const full = fluentBundle({ type, title: '{{TITLE}}', body: coverage }).html;
  const shell = full.replace(bodyOf(full), '<!-- CONTENT_HERE -->');
  return { finished, shell };
}

function fluentTemplateMarkdown(entry, { finished, shell }) {
  return `# fluent ${entry.title} (web / cloud AI edition)

The HTML below was made by the local edition's bundler (\`scripts/bundle.mjs --type ${entry.type} --theme light\`). Its \`<style>\` holds only the rules this document type uses, taken from Microsoft Fluent 2's official tokens (\`@fluentui/tokens\`) and the Fluent UI React v9 component styles (MIT) translated to CSS.

## How to write

${entry.rules.map((rule) => `- ${rule}`).join('\n')}
- Do not leave out or rewrite the \`<style>\` and \`<script>\`. Replace only \`{{TITLE}}\` and \`<!-- CONTENT_HERE -->\`, and set \`lang\` on \`<html>\` to the document's language (\`ja\` or \`en\`).
- Write the text in the language of the request. The finished example below is a Japanese document; for an English document, keep its structure and write its text, including screen reader labels and the data table button, in English.
- Copy icons from the finished shapes in \`icons.md\`. ${entry.charts ? 'Copy charts from the finished charts in `charts.md`.' : 'This template has no chart CSS. Build screens that need charts with the dashboard template.'}
- Fluent components this template's CSS supports (\`components.md\`): ${entry.components.join(', ')}. Other components' classes have no CSS, so do not use them. Any Badge color (\`--success\`, \`--warning\`, \`--danger\`, \`--severe\`, \`--important\`, \`--informative\`, \`--subtle\`) and any MessageBar intent (\`--success\`, \`--warning\`, \`--error\`) can be used.

## Finished body example

\`\`\`html
${finished}
\`\`\`

## Complete HTML template

\`\`\`html
${shell.trim()}
\`\`\`
`;
}

function fluentChartsMarkdown(assets) {
  const sections = chartExamples(fluentSrc).map((example) => {
    const { html } = fluentCharts(chartBlock(example), { type: 'doc', theme: 'light', palette: assets.palette });
    return `## ${example.heading}\n\n\`\`\`html\n${fluentIcons(fluentSlots(html), assets.icons).html}\n\`\`\`\n`;
  });
  const colors = assets.palette.qualitative.slice(0, 12).map((c, i) => `${i + 1}. \`${c}\``).join('\n');
  return `# fluent finished charts (web / cloud AI edition)

Static SVG drawn by the local edition's bundler in the shapes of Fluent UI React Charts (\`@fluentui/react-charts\`, MIT) and the colors of the DataVizPalette. To add a chart, copy the closest example and change only the title, item names, values and coordinates. The examples are in Japanese; in an English document, write the title, labels, data table and button text in English.

## What to change

- **Colors follow the DataVizPalette order.** From the first series on, use the colors below in this order (the order in which Fluent UI React Charts assigns colors to series). Keep the legend squares and the data table in the same order. Do not make up other colors.
- **Vertical position.** In a chart 240 tall, the y of value v is \`18 + (1 − v ÷ top) × 190\`, where top is a round number at or above the maximum (1, 2, 2.5 or 5 times a power of 10, giving about 4 ticks). Place tick numbers and horizontal grid lines with the same formula. A bar's \`height\` is \`208 − y\` (the zero line is y = 208).
- **Horizontal position.** The center of item i (from 0) of n items is \`(i + 0.5) ÷ n × 100%\`. Bars are 16 wide with \`rx="3"\` corners. For grouped bars with k series, leave 2 between bars and shift bar j (from 0) with \`transform="translate(−(16k + 2(k − 1)) ÷ 2 + 18j,0)"\`.
- **Lines.** Write a line's \`d\` on a 1000-wide scale (\`(i + 0.5) ÷ n × 1000\`) and the points' \`cx\` in %.
- **Data table.** Rewrite the table in the last \`div.fj-chart__table\` of each chart with the same values. It opens with the data table button, and screen readers read it.
- **Legend.** With one series, write no legend.
- Always draw bars and areas from 0. Do not use status colors (red, yellow, green) for series. Show status with an icon and words, as in the meter example.

## DataVizPalette (light theme, first 12 colors)

${colors}

${sections.join('\n')}`;
}

function fluentIconsMarkdown(assets) {
  const svg = (name, size) => fluentIcons(`<svg data-icon="${name}" width="${size}"></svg>`, assets.icons).html;
  const names = Object.keys(assets.icons);
  const has = (name, size) => Object.hasOwn(assets.icons[name], size);
  const line = (name, size) => `- \`${name}\` (${size}): \`${svg(name, size)}\``;
  return `# fluent icons (web / cloud AI edition)

Shapes from Fluent System Icons (\`@fluentui/svg-icons\`, MIT). Copy them as they are. They use \`fill="currentColor"\`, so they take the text color where they are placed.

- Inside components, wrap them as in the examples, in \`span.fui-Button__icon\`, \`span.fui-Tab__icon\`, \`span.fui-NavItem__icon\` and so on.
- For icons inside a Badge and icons a component owns (MessageBar, the Select arrow, the Accordion arrow, breadcrumb dividers), set the 20px shape's \`width\` and \`height\` to \`1em\`. The component's CSS sets the size.
- MessageBar icons by intent: \`info_filled\` (info), \`checkmark_circle_filled\` (success), \`warning_filled\` (warning), \`diamond_dismiss_filled\` (error).
- Leave decorative icons \`aria-hidden="true"\`. Only for icons that carry meaning, put \`role="img"\` and \`aria-label\` in place of \`aria-hidden\`.

## 20px (Button, Tab, Nav, Input, MessageBar)

${names.filter((name) => has(name, '20')).map((name) => line(name, 20)).join('\n')}

## 16px (KPI changes, small Buttons, inside tables)

${names.filter((name) => (FLUENT_ICONS_AT_16.includes(name) || !has(name, '20')) && has(name, '16')).map((name) => line(name, 16)).join('\n')}

## 12px (Field validation messages, Checkbox)

${names.filter((name) => has(name, '12')).map((name) => line(name, 12)).join('\n')}
`;
}

function fluentWebEntries() {
  const assets = fluentAssets();
  const components = fs
    .readFileSync(path.join(fluentSrc, 'references', 'components.md'), 'utf8')
    .replace(
      /^# .*\n/,
      (title) =>
        `${title}\n> Web edition note: replace \`<svg data-icon="…">\` with the finished shapes in \`icons.md\`. Where this guide says "the bundler" does something (the Select arrow, the Checkbox check mark, MessageBar icons, Avatar initials and colors, the Tab reserved-space text, table classes and so on), write the result yourself as in the template's "Finished body example". For Avatar colors, use \`fui-Avatar--brand\` or copy a color from the example.\n`,
    );
  const license = (dir) => fs.readFileSync(path.join(fluentSkill, 'assets', dir, 'LICENSE'));
  return [
    { name: 'SKILL.md', content: fs.readFileSync(path.join(fluentSrc, 'web', 'SKILL.md')) },
    ...FLUENT_WEB_TYPES.map((entry) => ({
      name: `references/template-${entry.type}.md`,
      content: fluentTemplateMarkdown(entry, fluentTemplate(entry, assets)),
    })),
    { name: 'references/charts.md', content: fluentChartsMarkdown(assets) },
    { name: 'references/icons.md', content: fluentIconsMarkdown(assets) },
    { name: 'references/components.md', content: components },
    { name: 'LICENSES/fluent-tokens.txt', content: license('fluent-tokens') },
    { name: 'LICENSES/fluent-components.txt', content: license('fluent-components') },
    { name: 'LICENSES/fluent-charts.txt', content: license('fluent-charts') },
    { name: 'LICENSES/fluent-icons.txt', content: license('fluent-icons') },
  ];
}

function writeZip(fileName, entries) {
  const zipBuf = createZipBuffer(entries);
  const zipPath = path.join(outDir, fileName);
  fs.writeFileSync(zipPath, zipBuf);
  console.log(
    `Built ${path.relative(rootDir, zipPath)} (${(zipBuf.length / 1024).toFixed(1)} KB, ${entries.length} files, 0 scripts)`,
  );
}

main();
