#!/usr/bin/env node
/**
 * Sync Microsoft Fluent UI assets (MIT) into vendor/:
 * 1. @fluentui/tokens      -> vendor/fluent-tokens/{LICENSE,package.json,tokens.css}
 *    webLightTheme and webDarkTheme as the CSS custom properties FluentProvider writes
 *    (--colorNeutralForeground1, --fontSizeBase300, --shadow4, …).
 * 2. @fluentui/react-*     -> vendor/fluent-components/{LICENSE,sources.json,components.css}
 *    The Fluent UI React v9 style hooks, translated to plain CSS on the fui-* class names by
 *    scripts/fluent-griffel.mjs, one component per scripts/fluent-components.mjs spec.
 * 3. @fluentui/react-charts -> vendor/fluent-charts/{LICENSE,package.json,palette.json}
 *    The data visualization palette (DataVizPalette: 40 qualitative colors and the semantic
 *    status colors, each for light and dark) from lib/utilities/colors.js.
 * 4. @fluentui/svg-icons   -> vendor/fluent-icons/{LICENSE,package.json,icons.json}
 *    The Fluent System Icons in ICONS only. The npm package carries no LICENSE file, so the
 *    MIT LICENSE comes from the microsoft/fluentui-system-icons tag of the same version.
 *
 * Downloaded packages are only read: style hooks and tokens are evaluated in an isolated vm
 * context with no Node.js globals (see scripts/fluent-griffel.mjs).
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createTranslator } from './fluent-griffel.mjs';
import { COMPONENTS } from './fluent-components.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const vendorDir = path.join(rootDir, 'vendor');

const TOKENS = { name: '@fluentui/tokens', version: '1.0.0-alpha.25' };
const CHARTS = { name: '@fluentui/react-charts', version: '9.3.30' };
const ICON_PACKAGE = { name: '@fluentui/svg-icons', version: '1.1.348' };
const ICON_LICENSE = 'https://raw.githubusercontent.com/microsoft/fluentui-system-icons/1.1.348/LICENSE';

// Every package a style hook in scripts/fluent-components.mjs reads, directly or through an import.
const STYLE_PACKAGES = {
  'react-accordion': '9.12.6',
  'react-avatar': '9.11.11',
  'react-badge': '9.5.9',
  'react-breadcrumb': '9.4.9',
  'react-button': '9.11.4',
  'react-card': '9.7.5',
  'react-checkbox': '9.6.7',
  'react-divider': '9.7.7',
  'react-drawer': '9.13.6',
  'react-field': '9.5.7',
  'react-input': '9.8.10',
  'react-label': '9.4.7',
  'react-link': '9.8.7',
  'react-message-bar': '9.7.10',
  'react-nav': '9.4.11',
  'react-progress': '9.5.8',
  'react-radio': '9.6.8',
  'react-select': '9.5.9',
  'react-switch': '9.7.8',
  'react-table': '9.20.0',
  'react-tabs': '9.12.7',
  'react-tabster': '9.26.20',
  'react-tags': '9.9.10',
  'react-text': '9.6.22',
  'react-textarea': '9.7.9',
  'react-toolbar': '9.8.8',
};

// Icons the skill references and the bundler can inline with <svg data-icon="name">
// (regular) or <svg data-icon="name_filled">. Regular icons come in 16, 20 and 24.
const REGULAR = [
  'add', 'airplane', 'alert', 'apps', 'approvals_app', 'arrow_clockwise', 'arrow_down', 'arrow_download',
  'arrow_export_ltr', 'arrow_left', 'arrow_right', 'arrow_sort_down', 'arrow_sort_up', 'arrow_sync', 'arrow_trending',
  'arrow_trending_down', 'arrow_up', 'arrow_upload', 'attach', 'board', 'book_open', 'briefcase', 'building',
  'calendar_clock', 'calendar_ltr', 'calendar_month', 'chat', 'checkmark', 'checkmark_circle', 'chevron_down',
  'chevron_left', 'chevron_right', 'chevron_up', 'clipboard_task', 'clipboard_text_ltr', 'clock', 'comment_multiple',
  'copy', 'data_bar_vertical', 'data_line', 'data_pie', 'data_trending', 'delete', 'dismiss', 'dismiss_circle',
  'document', 'document_bullet_list', 'document_checkmark', 'document_text', 'edit', 'error_circle', 'eye', 'filter',
  'flag', 'folder', 'globe', 'grid', 'home', 'hourglass_half', 'info', 'laptop', 'lightbulb', 'link', 'location',
  'lock_closed', 'mail', 'money', 'more_horizontal', 'more_vertical', 'navigation', 'note', 'open', 'panel_left',
  'people', 'people_team', 'person', 'phone', 'print', 'question_circle', 'receipt', 'search', 'send', 'settings',
  'shield_checkmark', 'star', 'subtract', 'table', 'target', 'task_list_ltr', 'text_bullet_list_ltr', 'timer',
  'vehicle_car', 'video', 'wallet', 'warning',
];
// Filled icons: what Fluent UI components render themselves (MessageBar intents, Checkbox,
// Switch, Field validation), and the filled half of icons that turn filled when selected (Nav, Tab).
const FILLED = {
  20: [
    'alert', 'apps', 'board', 'calendar_ltr', 'chat', 'checkmark_circle', 'circle', 'clipboard_task', 'data_bar_vertical',
    'diamond_dismiss', 'dismiss_circle', 'document', 'error_circle', 'folder', 'grid', 'home', 'info', 'money',
    'people', 'person', 'receipt', 'settings', 'star', 'task_list_ltr', 'warning',
  ],
  16: ['checkmark', 'checkmark_circle', 'diamond_dismiss', 'info', 'square', 'warning', 'presence_available', 'presence_away', 'presence_busy', 'presence_dnd'],
  12: ['checkmark', 'checkmark_circle', 'diamond_dismiss', 'square', 'warning'],
};
const PRESENCE_REGULAR = { 16: ['presence_offline', 'presence_oof', 'presence_unknown', 'presence_blocked'] };

function tarball({ name, version }) {
  return `https://registry.npmjs.org/${name}/-/${name.split('/')[1]}-${version}.tgz`;
}

function download(pkg) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fluent-sync-'));
  const file = path.join(dir, 'package.tgz');
  execFileSync('curl', ['-fsSL', tarball(pkg), '-o', file], { stdio: 'inherit' });
  return { dir, file };
}

function extract({ dir, file }, members) {
  const out = path.join(dir, 'package');
  fs.mkdirSync(out);
  execFileSync('tar', ['-xzf', file, '--strip-components=1', '-C', out, ...members.map((m) => `package/${m}`)], { stdio: 'inherit' });
  return out;
}

function fetchPackage(pkg, members = []) {
  const archive = download(pkg);
  return { dir: archive.dir, out: extract(archive, members) };
}

function resetDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function packageNote(pkgDir) {
  const { name, version, license, homepage, repository } = readJson(path.join(pkgDir, 'package.json'));
  return `${JSON.stringify({ name, version, license, homepage, repository }, null, 2)}\n`;
}

// The style hooks and tokens, all in one folder as scripts/fluent-griffel.mjs expects it.
function fetchSources() {
  const src = fs.mkdtempSync(path.join(os.tmpdir(), 'fluent-src-'));
  const place = (short, pkg) => {
    const { dir, out } = fetchPackage(pkg, ['LICENSE', 'package.json', 'lib']);
    fs.renameSync(out, path.join(src, short));
    fs.rmSync(dir, { recursive: true, force: true });
  };
  place('tokens', TOKENS);
  place('react-charts', CHARTS);
  for (const [short, version] of Object.entries(STYLE_PACKAGES)) place(short, { name: `@fluentui/${short}`, version });
  return src;
}

function syncTokens(src, translator) {
  console.log(`[1/4] ${TOKENS.name}@${TOKENS.version}`);
  const out = path.join(vendorDir, 'fluent-tokens');
  resetDir(out);
  const themes = {
    light: translator.loader.load(path.join(src, 'tokens', 'lib', 'themes', 'web', 'lightTheme.js')).webLightTheme,
    dark: translator.loader.load(path.join(src, 'tokens', 'lib', 'themes', 'web', 'darkTheme.js')).webDarkTheme,
  };
  const block = (theme) =>
    Object.entries(theme)
      .map(([name, value]) => `  --${name}: ${String(value).replace(/\s+/g, ' ')};`)
      .join('\n');
  const css = [
    `/* ${TOKENS.name}@${TOKENS.version} (MIT): webLightTheme and webDarkTheme, as the CSS custom properties FluentProvider writes. */`,
    `[data-fluent-theme="light"] {\n${block(themes.light)}\n}`,
    `[data-fluent-theme="dark"] {\n${block(themes.dark)}\n}`,
    '',
  ].join('\n');
  fs.writeFileSync(path.join(out, 'tokens.css'), css);
  fs.copyFileSync(path.join(src, 'tokens', 'LICENSE'), path.join(out, 'LICENSE'));
  fs.writeFileSync(path.join(out, 'package.json'), packageNote(path.join(src, 'tokens')));
  return Object.keys(themes.light).length;
}

function syncComponents(src, translator) {
  console.log(`[2/4] @fluentui/react-* style hooks (${Object.keys(STYLE_PACKAGES).length} packages)`);
  const out = path.join(vendorDir, 'fluent-components');
  resetDir(out);
  const css = COMPONENTS.map((spec) => translator.translate(spec, STYLE_PACKAGES)).join('\n');
  const header = [
    '/*',
    ' * Fluent UI React v9 component styles (MIT), translated from the Griffel style hooks to plain CSS',
    ' * on the static fui-* class names by scripts/fluent-griffel.mjs. Each block names its source file.',
    ' * Variants are classes (<root>--<value>); keyboard focus uses :focus-visible.',
    ' */',
    '',
  ].join('\n');
  fs.writeFileSync(path.join(out, 'components.css'), header + css);
  // Each package's LICENSE is its name over an MIT text that only a few packages format differently;
  // keep every distinct text once, under the names of the packages that carry it.
  const groups = new Map();
  for (const short of Object.keys(STYLE_PACKAGES)) {
    const text = fs.readFileSync(path.join(src, short, 'LICENSE'), 'utf8');
    const [name, ...rest] = text.split('\n');
    const body = rest.join('\n').trim();
    if (!/MIT License/.test(body)) throw new Error(`@fluentui/${short} LICENSE is not MIT`);
    if (!groups.has(body)) groups.set(body, []);
    groups.get(body).push(name.trim());
  }
  const license = [...groups].map(([body, names]) => `${names.join('\n')}\n\n${body}\n`).join(`\n${'-'.repeat(72)}\n\n`);
  fs.writeFileSync(path.join(out, 'LICENSE'), license);
  const sources = Object.fromEntries(Object.entries(STYLE_PACKAGES).map(([short, version]) => [`@fluentui/${short}`, version]));
  fs.writeFileSync(path.join(out, 'sources.json'), `${JSON.stringify({ license: 'MIT', packages: sources }, null, 2)}\n`);
  return css.length;
}

function syncCharts(src, translator) {
  console.log(`[3/4] ${CHARTS.name}@${CHARTS.version}`);
  const out = path.join(vendorDir, 'fluent-charts');
  resetDir(out);
  const colors = translator.loader.load(path.join(src, 'react-charts', 'lib', 'utilities', 'colors.js'));
  const pair = (list) => ({ light: list[0], dark: list[1] ?? list[0] });
  const qualitative = Object.keys(colors.QualitativePalette)
    .sort((a, b) => Number(a) - Number(b))
    .map((key) => pair(colors.QualitativePalette[key]));
  if (qualitative.length !== 40) throw new Error(`expected 40 qualitative colors, found ${qualitative.length}`);
  const semantic = Object.fromEntries(Object.entries(colors.SemanticPalette).map(([key, list]) => [key, pair(list)]));
  const palette = {
    source: `${CHARTS.name}@${CHARTS.version} lib/utilities/colors.js`,
    note: 'getNextColor(i) gives qualitative[i % 40]; semantic colors are for status only.',
    qualitative,
    semantic,
  };
  fs.writeFileSync(path.join(out, 'palette.json'), `${JSON.stringify(palette, null, 2)}\n`);
  fs.copyFileSync(path.join(src, 'react-charts', 'LICENSE'), path.join(out, 'LICENSE'));
  fs.writeFileSync(path.join(out, 'package.json'), packageNote(path.join(src, 'react-charts')));
}

// Regular icons in 16, 20 and 24 where the set has that size; every icon must have 20.
function iconFiles(members) {
  const has = (name, size, style) => members.has(`icons/${name}_${size}_${style}.svg`);
  const files = [];
  for (const name of REGULAR) {
    if (!has(name, 20, 'regular')) throw new Error(`no icon ${name}_20_regular`);
    for (const size of [16, 20, 24]) if (has(name, size, 'regular')) files.push([name, size, 'regular']);
  }
  const listed = [...Object.entries(FILLED).map(([size, names]) => [size, names, 'filled']), ...Object.entries(PRESENCE_REGULAR).map(([size, names]) => [size, names, 'regular'])];
  for (const [size, names, style] of listed) {
    for (const name of names) {
      if (!has(name, size, style)) throw new Error(`no icon ${name}_${size}_${style}`);
      files.push([name, Number(size), style]);
    }
  }
  return files;
}

function syncIcons() {
  console.log(`[4/4] ${ICON_PACKAGE.name}@${ICON_PACKAGE.version}`);
  const out = path.join(vendorDir, 'fluent-icons');
  resetDir(out);
  const archive = download(ICON_PACKAGE);
  const members = new Set(
    execFileSync('tar', ['-tzf', archive.file], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
      .split('\n')
      .map((line) => line.replace(/^package\//, '')),
  );
  const files = iconFiles(members);
  const pkgDir = extract(archive, ['package.json', ...files.map(([name, size, style]) => `icons/${name}_${size}_${style}.svg`)]);
  const icons = {};
  for (const [name, size, style] of files) {
    const svg = fs.readFileSync(path.join(pkgDir, 'icons', `${name}_${size}_${style}.svg`), 'utf8');
    const viewBox = svg.match(/viewBox="([^"]+)"/)[1];
    const body = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').trim();
    if (/<script|\son\w+=|href=/i.test(body)) throw new Error(`unexpected markup in ${name}_${size}_${style}.svg`);
    const key = style === 'filled' ? `${name}_filled` : name;
    icons[key] ??= {};
    icons[key][size] = { viewBox, body };
  }
  const sorted = Object.fromEntries(Object.keys(icons).sort().map((key) => [key, icons[key]]));
  fs.writeFileSync(path.join(out, 'icons.json'), `${JSON.stringify({ source: `${ICON_PACKAGE.name}@${ICON_PACKAGE.version} icons/`, icons: sorted }, null, 2)}\n`);
  fs.writeFileSync(path.join(out, 'package.json'), packageNote(pkgDir));
  execFileSync('curl', ['-fsSL', ICON_LICENSE, '-o', path.join(out, 'LICENSE')], { stdio: 'inherit' });
  if (!/MIT License/.test(fs.readFileSync(path.join(out, 'LICENSE'), 'utf8'))) throw new Error('fluentui-system-icons LICENSE is not MIT');
  fs.rmSync(archive.dir, { recursive: true, force: true });
  return Object.keys(sorted).length;
}

function main() {
  const src = fetchSources();
  try {
    const translator = createTranslator(src);
    const tokenCount = syncTokens(src, translator);
    const cssLength = syncComponents(src, translator);
    syncCharts(src, translator);
    const iconCount = syncIcons();
    console.log(`Synced ${tokenCount} tokens per theme, ${COMPONENTS.length} component styles (${Math.round(cssLength / 1024)} KB), the data visualization palette and ${iconCount} icons into vendor/fluent-*.`);
  } finally {
    fs.rmSync(src, { recursive: true, force: true });
  }
}

main();
