#!/usr/bin/env node
/**
 * Carbon single-file HTML bundler. Zero dependencies.
 *
 * Runs from an installed skill (skills/carbon/scripts/bundle.mjs) and reads ../assets, which
 * `npm run build:skills` writes from vendor/ (official IBM Carbon assets, Apache-2.0) and src/carbon/.
 *
 * Usage:
 *   node bundle.mjs --type doc|dashboard|slides|mockup --input body.html --output out.html
 *     [--title "..."] [--theme white|g10|g90|g100] [--fonts google|none] [--script behavior.js] [--lang ja|en]
 *
 * --lang (default ja) is the document's language: it goes to <html lang>, and the words the
 * bundler writes itself (contents, deck controls, chart tables) are Japanese for ja, English otherwise.
 *
 * The body is plain HTML with official Carbon classes. The bundler draws icons and charts,
 * turns tables into Carbon data tables, lays out the document type, keeps only the CSS rules
 * the page uses, and prints [anti-slop] warnings to stderr.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expandCharts } from './charts.mjs';
import { classifyLists, expandIcons, layoutDoc, processTables } from './markup.mjs';
import { authorCss, commonSlop, shadowBlurs } from './shared/anti-slop.mjs';
import { kb, parseArgs, runIfMain } from './shared/cli.mjs';
import { checkLang, isJapanese, words } from './shared/i18n.mjs';
import { parseCss, shakeCss, stylesheetClasses } from './shared/css.mjs';
import { escapeHtml, layoutSlides as layoutSharedSlides, usedClasses } from './shared/html.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.resolve(__dirname, '..', 'assets');

export const TYPES = ['doc', 'dashboard', 'slides', 'mockup'];
export const THEMES = ['white', 'g10', 'g90', 'g100'];
const FONTS = ['google', 'none'];

// IBM Plex Sans JP is a large download, so only a Japanese page asks for it.
function googleFonts(lang) {
  const families = ['IBM+Plex+Mono:wght@400;600', 'IBM+Plex+Sans+Condensed:wght@400;600', ...(isJapanese(lang) ? ['IBM+Plex+Sans+JP:wght@300;400;600'] : []), 'IBM+Plex+Sans:wght@300;400;600'];
  return [
    '<link rel="preconnect" href="https://fonts.googleapis.com" />',
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
    `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap" />`,
  ];
}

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
    runtime: { disclosure: readAsset('runtime', 'disclosure.js'), deck: readAsset('runtime', 'deck.js'), screens: readAsset('runtime', 'screens.js'), carbon: readAsset('runtime', 'core.js') },
  };
  return cachedAssets;
}

const DS = {
  name: 'Carbon',
  surfaces: '--cds-layer-* and --cds-background tokens',
  tokens: '--cds-* tokens',
  palette: 'the official palette',
  icon: 'an official Carbon icon (<svg data-icon="…">)',
  prefixes: /^(cds|cj)-/,
  components: 'not in Carbon or the cj layer; see references/components.md',
  kpiDelta: 'cj-kpi__delta',
  arrow: '<svg data-icon="arrow--up" width="16" height="16"></svg>',
  iconSizes: ICON_SIZES,
};

/**
 * Warnings about the author's body HTML and script: decoration Carbon does not use, status shown
 * by color alone, classes that are not Carbon or cj, and markup the bundler cannot draw.
 */
export function antiSlop(body, { type, script = '', known, lang = 'ja' }) {
  const out = commonSlop(body, { type, script, known, ds: DS, lang });
  const { css } = authorCss(body, script);
  for (const m of css.matchAll(/box-shadow\s*:\s*([^;"]+)/gi)) {
    if (shadowBlurs(m[1]).some((blur) => blur >= 16)) out.push(`heavy shadow "${m[1].trim()}": Carbon uses no blur of 16px or more`);
  }
  if (/drop-shadow\s*\(/i.test(css)) out.push('drop-shadow(): Carbon has no glow or drop shadows');
  if (/border-radius\s*:/i.test(css)) out.push('border-radius: Carbon corners are square; components that round their corners already do so');
  for (const m of css.matchAll(/border-(?:left|right|top|bottom|inline-start|inline-end|block-start|block-end)(?:-width)?\s*:\s*(\d+(?:\.\d+)?)px/gi)) {
    if (Number(m[1]) >= 3) out.push(`thick one-side border (${m[0]}): use a Carbon component (tile, notification, tag) instead of an accent bar`);
  }
  if (/var\(\s*--cds-(?:support|text-error|status)-/i.test(css)) {
    out.push('status color set by style: show status with cds--icon-indicator or a Carbon Tag, which pair the color with an icon or text');
  }
  return out;
}

const DECK_NAV = (t) => (total) =>
  [
    `<nav class="cj-deck__nav" aria-label="${escapeHtml(t.deckNav)}">`,
    `<div class="cds--progress-bar cds--progress-bar--small cj-deck__progress"><div class="cds--progress-bar__track" role="progressbar" aria-label="${escapeHtml(t.deckPosition)}" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="1"><div class="cds--progress-bar__bar" data-slide-progress></div></div></div>`,
    `<button type="button" class="cds--btn cds--btn--ghost cds--btn--md cds--btn--icon-only" aria-label="${escapeHtml(t.prevSlide)}" data-slide-prev><svg data-icon="chevron--left" width="16" height="16" class="cds--btn__icon"></svg></button>`,
    `<span class="cj-deck__counter" data-slide-counter aria-live="polite">1 / ${total}</span>`,
    `<button type="button" class="cds--btn cds--btn--ghost cds--btn--md cds--btn--icon-only" aria-label="${escapeHtml(t.nextSlide)}" data-slide-next><svg data-icon="chevron--right" width="16" height="16" class="cds--btn__icon"></svg></button>`,
    '</nav>',
  ].join('');

/** Number each slide, give it a footer, wrap the slides in a deck and add the deck controls. */
export function layoutSlides(html, title, t = words('ja')) {
  return layoutSharedSlides(html, title, { prefix: 'cj', nav: DECK_NAV(t), slideLabel: t.slide });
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
export function bundle({ type = 'doc', theme = 'white', title, body, script = '', fonts = 'google', lang = 'ja' }) {
  checkLang(lang);
  const t = words(lang);
  title ??= t.title;
  if (!TYPES.includes(type)) throw new Error(`--type must be one of ${TYPES.join(', ')}`);
  if (!THEMES.includes(theme)) throw new Error(`--theme must be one of ${THEMES.join(', ')}`);
  if (!FONTS.includes(fonts)) throw new Error(`--fonts must be one of ${FONTS.join(', ')}`);
  const assets = loadAssets();
  const warnings = antiSlop(body, { type, script, known: assets.known, lang });

  let html = body;
  if (type === 'doc' && !/<main\b[^>]*\bcj-doc\b/.test(html)) html = `<main class="cj-doc">${html}</main>`;
  html = classifyLists(html);
  html = processTables(html, t);
  const charts = expandCharts(html, { type, theme, palettes: assets.palettes, lang });
  html = charts.html;
  warnings.push(...charts.problems.map((p) => `chart: ${p}`));
  if (type === 'doc') html = layoutDoc(html, t);
  if (type === 'slides') html = layoutSlides(html, title, t);
  const icons = expandIcons(html, assets.icons);
  html = icons.html;
  warnings.push(...icons.problems.map((p) => `icon: ${p}`));

  const bodyClass = `cj-body cj-body--${type}`;
  const classes = runtimeClasses(new Set([...usedClasses(html), `cds--${theme}`, 'cj-body', `cj-body--${type}`]), script);
  const runtime = [assets.runtime.disclosure, ...(type === 'slides' ? [assets.runtime.deck, "cjDeck('cj');"] : []), ...(type === 'mockup' ? [assets.runtime.screens, "cjScreens({ menuLink: '.cds--side-nav__link', currentClass: 'cds--side-nav__link--current' });"] : []), assets.runtime.carbon];
  const sheets = [assets.carbon, ...(classes.has('cds--chart-holder') ? [assets.charts] : []), assets.tokens, assets.base, assets.types[type]];
  const css = shakeCss(sheets, { classes, theme, themeAttribute: 'data-carbon-theme', pageText: html + script }).filter(Boolean).join('\n');

  const doc = `<!doctype html>
<html lang="${escapeHtml(lang)}" class="cds--${theme}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="${theme === 'g90' || theme === 'g100' ? 'dark' : 'light'}" />
<title>${escapeHtml(title)}</title>
${fonts === 'google' ? `${googleFonts(lang).join('\n')}\n` : ''}<style>
/* IBM Carbon Design System: @carbon/styles and @carbon/charts (Apache-2.0), only the rules this page uses. */
${css}
</style>
</head>
<body class="${bodyClass}">
${html}
<script>
(() => {
${runtime.join('\n')}
})();
</script>
${script ? `<script>\n${script}\n</script>\n` : ''}</body>
</html>
`;
  return { html: doc, warnings, bytes: Buffer.byteLength(doc), cssBytes: Buffer.byteLength(css) };
}

const USAGE = 'Usage: node bundle.mjs --type doc|dashboard|slides|mockup --input body.html --output out.html [--title "…"] [--theme white|g10|g90|g100] [--fonts google|none] [--script behavior.js] [--lang ja|en]';

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2), { type: 'doc', theme: 'white', title: '', fonts: 'google', input: '', output: '', script: '', lang: 'ja' }, ['input', 'output']);
  } catch (err) {
    console.error(`${err.message}\n${USAGE}`);
    process.exit(1);
  }
  const result = bundle({
    type: args.type,
    theme: args.theme,
    title: args.title || undefined,
    fonts: args.fonts,
    lang: args.lang,
    body: fs.readFileSync(args.input, 'utf8'),
    script: args.script ? fs.readFileSync(args.script, 'utf8') : '',
  });
  for (const w of result.warnings) console.error(`[anti-slop] ${w}`);
  fs.mkdirSync(path.dirname(path.resolve(args.output)), { recursive: true });
  fs.writeFileSync(args.output, result.html, 'utf8');
  console.log(`Bundled carbon ${args.type} (theme ${args.theme}) -> ${args.output}: ${kb(result.bytes)} total, CSS ${kb(result.cssBytes)}`);
}

runIfMain(import.meta.url, main);
