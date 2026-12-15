#!/usr/bin/env node
/**
 * Fluent 2 single-file HTML bundler. Zero dependencies.
 *
 * Runs from an installed skill (skills/fluent/scripts/bundle.mjs) and reads ../assets, which
 * `npm run build:skills` writes from vendor/ (official Microsoft Fluent UI assets, MIT) and src/fluent/.
 *
 * --lang (default ja) is the document's language: it goes to <html lang>, and the words the
 * bundler writes itself (contents, deck controls, chart tables) are Japanese for ja, English otherwise.
 *
 * Usage:
 *   node bundle.mjs --type doc|dashboard|slides|mockup --input body.html --output out.html
 *     [--title "..."] [--theme light|dark] [--script behavior.js] [--lang ja|en]
 *
 * The body is plain HTML with the class names Fluent UI React renders (fui-Button, fui-Card …).
 * The bundler draws icons and charts, fills the slots Fluent UI fills on its own, turns tables into
 * Fluent tables, lays out the document type, keeps only the CSS the page uses, and prints
 * [anti-slop] warnings to stderr.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { expandCharts } from './charts.mjs';
import { bundleIcons, expandIcons, fillSlots, layoutDoc, processTables } from './markup.mjs';
import { authorCss, commonSlop, shadowBlurs } from './shared/anti-slop.mjs';
import { kb, parseArgs, runIfMain } from './shared/cli.mjs';
import { checkLang, words } from './shared/i18n.mjs';
import { parseCss, shakeCss, stylesheetClasses } from './shared/css.mjs';
import { escapeHtml, layoutSlides as layoutSharedSlides, usedClasses } from './shared/html.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.resolve(__dirname, '..', 'assets');

export const TYPES = ['doc', 'dashboard', 'slides', 'mockup'];
export const THEMES = ['light', 'dark'];

// Classes the runtime adds after load, kept when the element that receives them is on the page.
const RUNTIME_CLASSES = {
  'fj-slide': ['fj-slide--current'],
  'fj-chart__table': ['fj-visually-hidden'],
  'fj-shell': ['fj-shell--nav-open'],
};

// 12 for the Field validation icons; 1em draws the 20px design at the font size of its slot, as unsized
// @fluentui/react-icons do (Badge icons).
const ICON_SIZES = new Set(['12', '16', '20', '24', '1em']);

// Classes Fluent UI React writes into its markup that no style rule needs. They are official, so not unknown.
const MARKUP_ONLY_CLASSES = [
  'fui-Accordion',
  'fui-AccordionItem',
  'fui-Breadcrumb',
  'fui-CardPreview',
  'fui-Nav',
  'fui-NavCategory',
  'fui-ToolbarGroup',
  'fui-Text',
  // <Avatar color="colorful">: the bundler swaps it for the color Fluent UI picks from the name.
  'fui-Avatar--colorful',
];

function readAsset(...parts) {
  return fs.readFileSync(path.join(ASSETS, ...parts), 'utf8');
}

let cachedAssets = null;
function loadAssets() {
  if (cachedAssets) return cachedAssets;
  const components = parseCss(readAsset('fluent-components', 'components.css'));
  const tokens = parseCss(readAsset('fluent-tokens', 'tokens.css'));
  const base = parseCss(readAsset('fj', 'base.css'));
  const charts = parseCss(readAsset('fj', 'charts.css'));
  const types = Object.fromEntries(TYPES.map((type) => [type, parseCss(readAsset('fj', `${type}.css`))]));
  const known = new Set([
    ...MARKUP_ONLY_CLASSES,
    ...stylesheetClasses(components),
    ...stylesheetClasses(base),
    ...stylesheetClasses(charts),
    ...TYPES.flatMap((type) => [...stylesheetClasses(types[type])]),
  ]);
  const palette = JSON.parse(readAsset('fluent-charts', 'palette.json'));
  cachedAssets = {
    components,
    tokens,
    base,
    charts,
    types,
    known,
    palette,
    icons: JSON.parse(readAsset('fluent-icons', 'icons.json')).icons,
    runtime: { disclosure: readAsset('runtime', 'disclosure.js'), deck: readAsset('runtime', 'deck.js'), screens: readAsset('runtime', 'screens.js'), fluent: readAsset('runtime', 'core.js') },
  };
  return cachedAssets;
}

/** The DataVizPalette for one theme: 40 qualitative colors in order and the semantic status colors. */
export function themePalette(palette, theme) {
  const pick = (entry) => entry[theme];
  return {
    qualitative: palette.qualitative.map(pick),
    semantic: Object.fromEntries(Object.entries(palette.semantic).map(([key, entry]) => [key, pick(entry)])),
  };
}

const DS = {
  name: 'Fluent',
  surfaces: '--colorNeutralBackground* tokens',
  tokens: '--color* tokens',
  palette: 'the DataVizPalette',
  icon: 'a Fluent System Icon (<svg data-icon="…">)',
  prefixes: /^(fui|fj)-/,
  components: 'not in Fluent UI or the fj layer; see references/components.md',
  kpiDelta: 'fj-kpi__delta',
  arrow: '<svg data-icon="arrow_trending" width="16"></svg>',
  iconSizes: ICON_SIZES,
};

/**
 * Warnings about the author's body HTML and script: decoration outside the Fluent tokens, brand
 * color on large surfaces, status shown by color alone, classes that are not Fluent UI or fj, and
 * markup the bundler cannot draw.
 */
export function antiSlop(body, { type, script = '', known, lang = 'ja' }) {
  const out = commonSlop(body, { type, script, known, ds: DS, lang });
  const { css } = authorCss(body, script);
  for (const m of css.matchAll(/box-shadow\s*:\s*([^;"]+)/gi)) {
    const value = m[1].trim();
    if (!/^(none|var\(--shadow\d+(Brand)?\))$/.test(value) && shadowBlurs(value).some((blur) => blur > 0)) {
      out.push(`box-shadow "${value}": Fluent elevation is one of the shadow tokens (var(--shadow2) … var(--shadow64)); a Card already has var(--shadow4)`);
    }
  }
  if (/drop-shadow\s*\(/i.test(css)) out.push('drop-shadow(): Fluent has no glow; use a shadow token on a Card');
  for (const m of css.matchAll(/border-(?:[a-z-]*-)?radius\s*:\s*([^;"]+)/gi)) {
    if (!/^(0|var\(--borderRadius\w+\))$/.test(m[1].trim())) out.push(`border-radius "${m[1].trim()}": use a radius token (var(--borderRadiusMedium) …)`);
  }
  for (const m of css.matchAll(/border-(?:left|right|top|bottom|inline-start|inline-end|block-start|block-end)(?:-width)?\s*:\s*(\d+(?:\.\d+)?)px/gi)) {
    if (Number(m[1]) >= 3) out.push(`thick one-side border (${m[0]}): use a Fluent component (Card, MessageBar, Badge) instead of an accent bar`);
  }
  if (/background(?:-color)?\s*:\s*var\(\s*--colorBrandBackground(?:Hover|Pressed|Selected)?\s*\)/i.test(css)) {
    out.push('brand background set by style: Fluent keeps the brand color for primary buttons, selection and small accents, not large surfaces');
  }
  if (/var\(\s*--color(?:Palette(?:Red|Green|DarkOrange|Yellow|Berry|Marigold)|Status)\w*/i.test(css)) {
    out.push('status color set by style: show status with a Fluent Badge, MessageBar or the Field validation message, which pair the color with an icon or text');
  }
  if (/font-family\s*:/i.test(css)) out.push('font-family: the page uses the Fluent font stack (--fontFamilyBase); do not set another');
  return out;
}

const DECK_NAV = (t) => (total) =>
  [
    `<nav class="fj-deck__nav" aria-label="${escapeHtml(t.deckNav)}">`,
    `<div class="fui-ProgressBar fui-ProgressBar--square fj-deck__progress" role="progressbar" aria-label="${escapeHtml(t.deckPosition)}" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="1"><div class="fui-ProgressBar__bar" data-slide-progress></div></div>`,
    `<button type="button" class="fui-Button fui-Button--subtle fj-deck__button" aria-label="${escapeHtml(t.prevSlide)}" data-slide-prev><span class="fui-Button__icon"><svg data-icon="chevron_left" width="20"></svg></span></button>`,
    `<span class="fj-deck__counter" data-slide-counter aria-live="polite">1 / ${total}</span>`,
    `<button type="button" class="fui-Button fui-Button--subtle fj-deck__button" aria-label="${escapeHtml(t.nextSlide)}" data-slide-next><span class="fui-Button__icon"><svg data-icon="chevron_right" width="20"></svg></span></button>`,
    '</nav>',
  ].join('');

/** Number each slide, give it a footer, wrap the slides in a deck and add the deck controls. */
export function layoutSlides(html, title, t = words('ja')) {
  return layoutSharedSlides(html, title, { prefix: 'fj', nav: DECK_NAV(t), slideLabel: t.slide });
}

function runtimeClasses(classes, script) {
  const out = new Set(classes);
  for (const [trigger, added] of Object.entries(RUNTIME_CLASSES)) if (classes.has(trigger)) added.forEach((c) => out.add(c));
  // A behavior script can add Fluent classes too; keep the ones it names as string literals.
  for (const m of script.matchAll(/['"`]((?:fui|fj)-[\w-]+)['"`]/g)) out.add(m[1]);
  return out;
}

/**
 * Build one HTML document. Returns the HTML, the warnings, and the sizes of the page and its CSS.
 */
export function bundle({ type = 'doc', theme = 'light', title, body, script = '', lang = 'ja' }) {
  checkLang(lang);
  const t = words(lang);
  title ??= t.title;
  if (!TYPES.includes(type)) throw new Error(`--type must be one of ${TYPES.join(', ')}`);
  if (!THEMES.includes(theme)) throw new Error(`--theme must be one of ${THEMES.join(', ')}`);
  const assets = loadAssets();
  const warnings = antiSlop(body, { type, script, known: assets.known, lang });

  let html = body;
  if (type === 'doc' && !/<main\b[^>]*\bfj-doc\b/.test(html)) html = `<main class="fj-doc">${html}</main>`;
  const charts = expandCharts(html, { type, theme, palette: themePalette(assets.palette, theme), lang });
  html = charts.html;
  warnings.push(...charts.problems.map((p) => `chart: ${p}`));
  html = processTables(html, t);
  if (type === 'doc') html = layoutDoc(html, t);
  if (type === 'slides') html = layoutSlides(html, title, t);
  html = fillSlots(html, t);
  html = bundleIcons(html, assets.icons);
  const icons = expandIcons(html, assets.icons);
  html = icons.html;
  warnings.push(...icons.problems.map((p) => `icon: ${p}`));

  const classes = runtimeClasses(new Set([...usedClasses(html), 'fj-body', `fj-body--${type}`]), script);
  const runtime = [assets.runtime.disclosure, ...(type === 'slides' ? [assets.runtime.deck, "cjDeck('fj');"] : []), ...(type === 'mockup' ? [assets.runtime.screens, "cjScreens({ menuLink: '.fui-NavItem' });"] : []), assets.runtime.fluent];
  // A nested data-fluent-theme (a dark cover on a light deck) needs both themes' tokens.
  const nested = [...html.matchAll(/\sdata-fluent-theme="(light|dark)"/g)].some((m) => m[1] !== theme);
  const sheets = [assets.tokens, assets.components, assets.base, assets.charts, assets.types[type]];
  const css = shakeCss(sheets, { classes, theme, themeAttribute: nested ? '' : 'data-fluent-theme', pageText: html + script }).filter(Boolean).join('\n');

  const doc = `<!doctype html>
<html lang="${escapeHtml(lang)}" data-fluent-theme="${theme}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="${theme}" />
<title>${escapeHtml(title)}</title>
<style>
/* Microsoft Fluent 2: @fluentui/tokens and the Fluent UI React v9 component styles (MIT), only the rules this page uses. */
${css}
</style>
</head>
<body class="fj-body fj-body--${type}">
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

const USAGE = 'Usage: node bundle.mjs --type doc|dashboard|slides|mockup --input body.html --output out.html [--title "…"] [--theme light|dark] [--script behavior.js] [--lang ja|en]';

function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2), { type: 'doc', theme: 'light', title: '', input: '', output: '', script: '', lang: 'ja' }, ['input', 'output']);
  } catch (err) {
    console.error(`${err.message}\n${USAGE}`);
    process.exit(1);
  }
  const result = bundle({
    type: args.type,
    theme: args.theme,
    title: args.title || undefined,
    lang: args.lang,
    body: fs.readFileSync(args.input, 'utf8'),
    script: args.script ? fs.readFileSync(args.script, 'utf8') : '',
  });
  for (const w of result.warnings) console.error(`[anti-slop] ${w}`);
  fs.mkdirSync(path.dirname(path.resolve(args.output)), { recursive: true });
  fs.writeFileSync(args.output, result.html, 'utf8');
  console.log(`Bundled fluent ${args.type} (theme ${args.theme}) -> ${args.output}: ${kb(result.bytes)} total, CSS ${kb(result.cssBytes)}`);
}

runIfMain(import.meta.url, main);
