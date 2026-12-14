#!/usr/bin/env node
/**
 * Carbon single-file HTML bundler. Zero dependencies.
 *
 * Runs from an installed skill (skills/carbon/scripts/bundle.mjs) and reads ../assets, which
 * `npm run build:skills` writes from vendor/ (official IBM Carbon assets, Apache-2.0) and src/carbon/.
 *
 * Usage:
 *   node bundle.mjs --type doc|dashboard|slides|mockup --input body.html --output out.html
 *     [--title "..."] [--theme white|g10|g90|g100] [--fonts google|none] [--script behavior.js]
 *
 * The body is plain HTML with official Carbon classes. The bundler draws icons and charts,
 * turns tables into Carbon data tables, lays out the document type, keeps only the CSS rules
 * the page uses, and prints [anti-slop] warnings to stderr.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { expandCharts } from './charts.mjs';
import { parseCss, shakeCss, stylesheetClasses } from './css.mjs';
import { classifyLists, escapeHtml, expandIcons, layoutDoc, processTables, usedClasses } from './markup.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.resolve(__dirname, '..', 'assets');

export const TYPES = ['doc', 'dashboard', 'slides', 'mockup'];
export const THEMES = ['white', 'g10', 'g90', 'g100'];
const FONTS = ['google', 'none'];

const GOOGLE_FONTS = [
  '<link rel="preconnect" href="https://fonts.googleapis.com" />',
  '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
  '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&amp;family=IBM+Plex+Sans+Condensed:wght@400;600&amp;family=IBM+Plex+Sans+JP:wght@300;400;600&amp;family=IBM+Plex+Sans:wght@300;400;600&amp;display=swap" />',
];

// Classes the runtime adds after load, kept when the component that receives them is on the page.
const RUNTIME_CLASSES = {
  'cds--accordion__item': ['cds--accordion__item--active'],
  'cds--tabs__nav-item': ['cds--tabs__nav-item--selected'],
  'cds--content-switcher-btn': ['cds--content-switcher--selected'],
  'cds--side-nav': ['cds--side-nav--expanded'],
  'cds--side-nav__overlay': ['cds--side-nav__overlay-active'],
  'cds--header__menu-toggle': ['cds--header__action--active'],
  'cj-slide': ['cj-slide--current'],
  'cj-chart__table': ['cds--visually-hidden'],
};

const ICON_SIZES = new Set(['16', '20', '24', '32']);

// Classes @carbon/react writes into its markup that no Carbon CSS rule styles. They are official, so not unknown.
const MARKUP_ONLY_CLASSES = [
  'cds--btn--lg',
  'cds--content-switcher--md',
  'cds--data-table-header__content',
  'cds--date-picker__input--md',
  'cds--modal-tall',
  'cds--number--helpertext',
  'cds--progress-bar--default',
  'cds--search--lg',
  'cds--side-nav__icon--small',
  'cds--tag--md',
];

function readAsset(...parts) {
  return fs.readFileSync(path.join(ASSETS, ...parts), 'utf8');
}

let cachedAssets = null;
function loadAssets() {
  if (cachedAssets) return cachedAssets;
  const carbon = parseCss(readAsset('carbon-styles', 'styles.css'));
  const charts = parseCss(readAsset('carbon-charts', 'styles.css'));
  const tokens = parseCss(readAsset('cj', 'tokens.css'));
  const base = parseCss(readAsset('cj', 'base.css'));
  const types = Object.fromEntries(TYPES.map((type) => [type, parseCss(readAsset('cj', `${type}.css`))]));
  const known = new Set([
    ...MARKUP_ONLY_CLASSES,
    ...stylesheetClasses(carbon),
    ...stylesheetClasses(charts),
    ...stylesheetClasses(base),
    ...TYPES.flatMap((type) => [...stylesheetClasses(types[type])]),
  ]);
  cachedAssets = {
    carbon,
    charts,
    tokens,
    base,
    types,
    known,
    palettes: JSON.parse(readAsset('carbon-charts', 'palettes.json')),
    icons: JSON.parse(readAsset('carbon-icons', 'icons.json')).icons,
    runtime: { core: readAsset('runtime', 'core.js'), slides: readAsset('runtime', 'slides.js') },
  };
  return cachedAssets;
}

const textOf = (html) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Warnings about the author's body HTML and script: decoration Carbon does not use, status shown
 * by color alone, classes that are not Carbon or cj, and markup the bundler cannot draw.
 */
export function antiSlop(body, { type, script = '', known }) {
  const out = [];
  const styles = [...body.matchAll(/\sstyle\s*=\s*"([^"]*)"/gi)].map((m) => m[1]);
  const styleBlocks = [...body.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);
  const css = [...styles, ...styleBlocks, script].join('\n');
  if (/(?:linear|radial|conic)-gradient\s*\(/i.test(css)) out.push('gradient: Carbon surfaces are flat. Use --cds-layer-* and --cds-background tokens');
  for (const m of css.matchAll(/box-shadow\s*:\s*([^;"]+)/gi)) {
    // Each shadow is "x y blur …"; a bare 0 counts as a length.
    const blurs = m[1].split(/,(?![^(]*\))/).map((shadow) => shadow.trim().split(/\s+/).filter((t) => /^-?\d*\.?\d+(px)?$/.test(t)).map(Number.parseFloat)[2] ?? 0);
    if (blurs.some((blur) => blur >= 16)) out.push(`heavy shadow "${m[1].trim()}": Carbon uses no blur of 16px or more`);
  }
  if (/text-shadow\s*:/i.test(css)) out.push('text-shadow: Carbon type has no shadows');
  if (/drop-shadow\s*\(/i.test(css)) out.push('drop-shadow(): Carbon has no glow or drop shadows');
  if (/border-radius\s*:/i.test(css)) out.push('border-radius: Carbon corners are square; components that round their corners already do so');
  for (const m of css.matchAll(/border-(?:left|right|top|bottom|inline-start|inline-end|block-start|block-end)(?:-width)?\s*:\s*(\d+(?:\.\d+)?)px/gi)) {
    if (Number(m[1]) >= 3) out.push(`thick one-side border (${m[0]}): use a Carbon component (tile, notification, tag) instead of an accent bar`);
  }
  if (/#[0-9a-f]{3,8}\b|\b(?:rgb|hsl)a?\s*\(/i.test(styles.join(' ') + styleBlocks.join(' '))) {
    out.push('hardcoded color: use --cds-* tokens for UI color; chart series take their color from the official palette');
  }
  if (/var\(\s*--cds-(?:support|text-error|status)-/i.test(css)) {
    out.push('status color set by style: show status with cds--icon-indicator or a Carbon Tag, which pair the color with an icon or text');
  }
  if (/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(body)) out.push('emoji: use an official Carbon icon (<svg data-icon="…">) instead');
  for (const m of body.matchAll(/<(p|span|div|small)\b[^>]*>([^<]{2,40})<\/\1>\s*<h[1-3]\b/gi)) {
    const text = m[2].trim();
    if (/^[\x20-\x7e]+$/.test(text) && /[A-Za-z]{2}/.test(text)) out.push(`English kicker "${text}" above a heading: write the heading in Japanese and drop the kicker`);
  }
  for (const m of body.matchAll(/<p\b[^>]*class="[^"]*\bcj-kpi__delta\b[^"]*"[^>]*>([\s\S]*?)<\/p>/gi)) {
    if (!/data-icon=/.test(m[1])) out.push(`KPI change "${textOf(m[1])}" has no arrow icon: add <svg data-icon="arrow--up" width="16" height="16"></svg>`);
  }
  for (const m of body.matchAll(/<table\b[\s\S]*?<\/table>/gi)) {
    if (!/<thead\b/i.test(m[0])) out.push(`table without <thead>: "${textOf(m[0]).slice(0, 30)}…" needs a header row of <th>`);
  }
  if (type !== 'slides') {
    const h1 = (body.match(/<h1\b/gi) ?? []).length;
    if (h1 !== 1) out.push(`${h1} <h1> elements: a ${type} has exactly one page title`);
  }
  const unknown = [...usedClasses(body)].filter((name) => /^(cds|cj)-/.test(name) && !known.has(name));
  if (unknown.length) out.push(`unknown class: ${unknown.join(', ')} (not in Carbon or the cj layer; see references/components.md)`);
  for (const m of body.matchAll(/<svg\b[^>]*\bdata-icon="[^"]*"[^>]*>/g)) {
    const size = m[0].match(/\swidth="(\d+)"/)?.[1];
    if (!size || !ICON_SIZES.has(size)) out.push(`icon ${m[0].slice(0, 60)}… needs width="16" | "20" | "24" | "32"`);
  }
  return out;
}

// Each top-level element `<tag … class="…name…">…</tag>`, with its nesting respected.
function mapElements(html, tag, className, fn) {
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
  let out = '';
  let last = 0;
  let depth = 0;
  let start = -1;
  let index = 0;
  for (const m of html.matchAll(re)) {
    if (!m[1]) {
      if (depth === 0 && new RegExp(`class="[^"]*\\b${className}\\b`).test(m[0])) start = m.index;
      if (start >= 0) depth += 1;
      continue;
    }
    if (start < 0) continue;
    depth -= 1;
    if (depth > 0) continue;
    const end = m.index + m[0].length;
    out += html.slice(last, start) + fn(html.slice(start, end), index);
    index += 1;
    last = end;
    start = -1;
  }
  return out + html.slice(last);
}

/** Number each slide, give it a footer, wrap the slides in a deck and add the deck controls. */
export function layoutSlides(html, title) {
  const total = (html.match(/<section\b[^>]*class="[^"]*\bcj-slide\b/gi) ?? []).length;
  let body = mapElements(html, 'section', 'cj-slide', (slide, i) => {
    let open = slide.match(/^<section\b[^>]*>/)[0];
    if (!/\saria-roledescription=/.test(open)) open = open.replace(/>$/, ' aria-roledescription="スライド">');
    if (!/\saria-label=/.test(open)) open = open.replace(/>$/, ` aria-label="${i + 1} / ${total}">`);
    const cover = /\bcj-slide--cover\b/.test(open);
    const footer = cover ? '' : `<footer class="cj-slide__footer"><span>${escapeHtml(title)}</span><span>${i + 1}</span></footer>`;
    return open + slide.slice(slide.match(/^<section\b[^>]*>/)[0].length, -'</section>'.length) + footer + '</section>';
  });
  if (!/\bcj-deck\b/.test(body)) body = `<main class="cj-deck" aria-label="${escapeHtml(title)}">${body}</main>`;
  const nav = [
    '<nav class="cj-deck__nav" aria-label="スライドの操作">',
    `<div class="cds--progress-bar cds--progress-bar--small cj-deck__progress"><div class="cds--progress-bar__track" role="progressbar" aria-label="スライドの位置" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="1"><div class="cds--progress-bar__bar" data-slide-progress></div></div></div>`,
    '<button type="button" class="cds--btn cds--btn--ghost cds--btn--md cds--btn--icon-only" aria-label="前のスライド" data-slide-prev><svg data-icon="chevron--left" width="16" height="16" class="cds--btn__icon"></svg></button>',
    `<span class="cj-deck__counter" data-slide-counter aria-live="polite">1 / ${total}</span>`,
    '<button type="button" class="cds--btn cds--btn--ghost cds--btn--md cds--btn--icon-only" aria-label="次のスライド" data-slide-next><svg data-icon="chevron--right" width="16" height="16" class="cds--btn__icon"></svg></button>',
    '</nav>',
  ].join('');
  return `${body}\n${nav}`;
}

function runtimeClasses(classes, script) {
  const out = new Set(classes);
  for (const [trigger, added] of Object.entries(RUNTIME_CLASSES)) if (classes.has(trigger)) added.forEach((c) => out.add(c));
  // A behavior script can add Carbon classes too; keep the ones it names as string literals.
  for (const m of script.matchAll(/['"`]((?:cds|cj)--?[\w-]+)['"`]/g)) out.add(m[1]);
  return out;
}

/**
 * Build one HTML document. Returns the HTML, the warnings, and the sizes of the page and its CSS.
 */
export function bundle({ type = 'doc', theme = 'white', title = '文書', body, script = '', fonts = 'google' }) {
  if (!TYPES.includes(type)) throw new Error(`--type must be one of ${TYPES.join(', ')}`);
  if (!THEMES.includes(theme)) throw new Error(`--theme must be one of ${THEMES.join(', ')}`);
  if (!FONTS.includes(fonts)) throw new Error(`--fonts must be one of ${FONTS.join(', ')}`);
  const assets = loadAssets();
  const warnings = antiSlop(body, { type, script, known: assets.known });

  let html = body;
  if (type === 'doc' && !/<main\b[^>]*\bcj-doc\b/.test(html)) html = `<main class="cj-doc">${html}</main>`;
  html = classifyLists(html);
  html = processTables(html);
  const charts = expandCharts(html, { type, theme, palettes: assets.palettes });
  html = charts.html;
  warnings.push(...charts.problems.map((p) => `chart: ${p}`));
  if (type === 'doc') html = layoutDoc(html);
  if (type === 'slides') html = layoutSlides(html, title);
  const icons = expandIcons(html, assets.icons);
  html = icons.html;
  warnings.push(...icons.problems.map((p) => `icon: ${p}`));

  const bodyClass = `cj-body cj-body--${type}`;
  const classes = runtimeClasses(new Set([...usedClasses(html), `cds--${theme}`, 'cj-body', `cj-body--${type}`]), script);
  const runtime = [assets.runtime.core, type === 'slides' ? assets.runtime.slides : ''].filter(Boolean);
  const sheets = [assets.carbon, ...(classes.has('cds--chart-holder') ? [assets.charts] : []), assets.tokens, assets.base, assets.types[type]];
  const css = shakeCss(sheets, { classes, theme, pageText: html + script }).filter(Boolean).join('\n');

  const doc = `<!doctype html>
<html lang="ja" class="cds--${theme}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="${theme === 'g90' || theme === 'g100' ? 'dark' : 'light'}" />
<title>${escapeHtml(title)}</title>
${fonts === 'google' ? `${GOOGLE_FONTS.join('\n')}\n` : ''}<style>
/* IBM Carbon Design System: @carbon/styles and @carbon/charts (Apache-2.0), only the rules this page uses. */
${css}
</style>
</head>
<body class="${bodyClass}">
${html}
<script>
${runtime.join('\n')}
</script>
${script ? `<script>\n${script}\n</script>\n` : ''}</body>
</html>
`;
  return { html: doc, warnings, bytes: Buffer.byteLength(doc), cssBytes: Buffer.byteLength(css) };
}

function parseArgs(argv) {
  const args = { type: 'doc', theme: 'white', title: '文書', fonts: 'google', input: '', output: '', script: '' };
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i].replace(/^--/, '');
    if (!(key in args) || argv[i + 1] === undefined) throw new Error(`unknown or empty option ${argv[i]}`);
    args[key] = argv[i + 1];
    i += 1;
  }
  if (!args.input || !args.output) throw new Error('--input and --output are required');
  return args;
}

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`${err.message}\nUsage: node bundle.mjs --type doc|dashboard|slides|mockup --input body.html --output out.html [--title "…"] [--theme white|g10|g90|g100] [--fonts google|none] [--script behavior.js]`);
    process.exit(1);
  }
  const result = bundle({
    type: args.type,
    theme: args.theme,
    title: args.title,
    fonts: args.fonts,
    body: fs.readFileSync(args.input, 'utf8'),
    script: args.script ? fs.readFileSync(args.script, 'utf8') : '',
  });
  for (const w of result.warnings) console.error(`[anti-slop] ${w}`);
  fs.mkdirSync(path.dirname(path.resolve(args.output)), { recursive: true });
  fs.writeFileSync(args.output, result.html, 'utf8');
  const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
  console.log(`Bundled carbon ${args.type} (theme ${args.theme}) -> ${args.output}: ${kb(result.bytes)} total, CSS ${kb(result.cssBytes)}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  try {
    main();
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
