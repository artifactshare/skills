#!/usr/bin/env node
/**
 * Sync IBM Carbon Design System assets (Apache-2.0) into vendor/:
 * 1. @carbon/styles  -> vendor/carbon-styles/{LICENSE,package.json,css/styles.css}
 * 2. @carbon/charts  -> vendor/carbon-charts/{LICENSE.md,package.json,styles.css,palettes.json}
 * 3. @carbon/icons   -> vendor/carbon-icons/{LICENSE,package.json,icons.json} (the icons in ICONS only)
 *
 * palettes.json holds the official chart palettes read from the compiled @carbon/charts CSS:
 * categorical[n][option - 1] is the color list Carbon Charts uses for n series (n > 5 uses "14").
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const vendorDir = path.join(rootDir, 'vendor');

const PACKAGES = {
  styles: { name: '@carbon/styles', version: '1.121.0' },
  charts: { name: '@carbon/charts', version: '1.27.28' },
  icons: { name: '@carbon/icons', version: '11.93.0' },
};

// Icons the skill references and the bundler can inline with <svg data-icon="name">.
export const ICONS = [
  'add', 'arrow--down', 'arrow--down-right', 'arrow--left', 'arrow--right', 'arrow--up', 'arrow--up-right', 'attachment', 'calendar', 'caret--down',
  'caret--up', 'chart--bar', 'chart--line', 'checkmark', 'checkmark--filled', 'checkmark--outline',
  'chevron--down', 'chevron--left', 'chevron--right', 'chevron--up', 'circle-dash', 'close', 'dashboard',
  'data-table', 'document', 'download', 'edit', 'error', 'error--filled', 'filter', 'folder', 'help', 'home',
  'in-progress', 'incomplete', 'information', 'information--filled', 'launch', 'menu', 'misuse',
  'notification', 'overflow-menu--vertical', 'pending--filled', 'printer', 'renew', 'report', 'search', 'send',
  'settings', 'subtract', 'switcher', 'task', 'time', 'trash-can', 'upload', 'user--avatar', 'user--multiple',
  'undefined--filled', 'unknown--filled', 'view', 'warning', 'warning--alt', 'warning--alt--filled',
  'warning--alt-inverted--filled', 'warning--filled', 'warning-square--filled',
];

function fetchPackage({ name, version }, members = []) {
  const tarball = `https://registry.npmjs.org/${name}/-/${name.split('/')[1]}-${version}.tgz`;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'carbon-sync-'));
  const file = path.join(dir, 'package.tgz');
  execFileSync('curl', ['-fsSL', tarball, '-o', file], { stdio: 'inherit' });
  execFileSync('tar', ['-xzf', file, '--strip-components=1', '-C', dir, ...members.map((m) => `package/${m}`)], {
    stdio: 'inherit',
  });
  return dir;
}

function resetDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function copy(fromDir, files, toDir) {
  for (const [from, to] of files) {
    fs.mkdirSync(path.dirname(path.join(toDir, to)), { recursive: true });
    fs.copyFileSync(path.join(fromDir, from), path.join(toDir, to));
  }
}

function syncStyles() {
  const pkg = PACKAGES.styles;
  console.log(`[1/3] ${pkg.name}@${pkg.version}`);
  const src = fetchPackage(pkg, ['LICENSE', 'package.json', 'css/styles.css']);
  const out = path.join(vendorDir, 'carbon-styles');
  resetDir(out);
  copy(src, [['LICENSE', 'LICENSE'], ['package.json', 'package.json'], ['css/styles.css', 'css/styles.css']], out);
  fs.rmSync(src, { recursive: true, force: true });
}

// `--cds-charts-<key>: #hex;` declarations of one compiled rule, hovered variants left out.
function chartColors(css, selector) {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`@carbon/charts styles.css has no "${selector}" rule`);
  const body = css.slice(start, css.indexOf('}', start));
  return Object.fromEntries(
    [...body.matchAll(/--cds-charts-([a-z0-9-]+): (#[0-9a-f]{6});/g)].filter(([, key]) => !key.endsWith('-hovered')).map(([, key, hex]) => [key, hex]),
  );
}

function groupPalette(colors) {
  const categorical = {};
  const sequential = {};
  const diverging = {};
  for (const [key, hex] of Object.entries(colors)) {
    let m;
    if ((m = key.match(/^(\d+)-(\d+)-(\d+)$/))) {
      const [, count, option, index] = m.map(Number);
      ((categorical[count] ??= [])[option - 1] ??= [])[index - 1] = hex;
    } else if ((m = key.match(/^(mono|diverge)-(\d+)-(\d+)$/))) {
      const target = m[1] === 'mono' ? sequential : diverging;
      (target[`${m[1]}-${m[2]}`] ??= [])[Number(m[3]) - 1] = hex;
    }
  }
  return { categorical, sequential, diverging };
}

function syncCharts() {
  const pkg = PACKAGES.charts;
  console.log(`[2/3] ${pkg.name}@${pkg.version}`);
  const src = fetchPackage(pkg, ['LICENSE.md', 'package.json', 'dist/styles.css']);
  const out = path.join(vendorDir, 'carbon-charts');
  resetDir(out);
  copy(src, [['LICENSE.md', 'LICENSE.md'], ['package.json', 'package.json'], ['dist/styles.css', 'styles.css']], out);
  const css = fs.readFileSync(path.join(src, 'dist', 'styles.css'), 'utf8');
  const palettes = {
    source: `${pkg.name}@${pkg.version} dist/styles.css`,
    themes: { white: 'light', g10: 'light', g90: 'dark', g100: 'dark' },
    light: groupPalette(chartColors(css, '.cds--chart-holder')),
    dark: groupPalette(chartColors(css, '.cds--chart-holder[data-carbon-theme=g90],\n.cds--chart-holder[data-carbon-theme=g100]')),
  };
  for (const scheme of ['light', 'dark']) {
    const counts = Object.keys(palettes[scheme].categorical).map(Number).sort((a, b) => a - b);
    if (counts.join(',') !== '1,2,3,4,5,14') throw new Error(`unexpected ${scheme} categorical series counts: ${counts}`);
  }
  fs.writeFileSync(path.join(out, 'palettes.json'), `${JSON.stringify(palettes, null, 2)}\n`);
  fs.rmSync(src, { recursive: true, force: true });
}

function syncIcons() {
  const pkg = PACKAGES.icons;
  console.log(`[3/3] ${pkg.name}@${pkg.version} (${ICONS.length} icons)`);
  const src = fetchPackage(pkg, ['LICENSE', 'package.json', 'svg/16', 'svg/20', 'svg/32']);
  const out = path.join(vendorDir, 'carbon-icons');
  resetDir(out);
  copy(src, [['LICENSE', 'LICENSE'], ['package.json', 'package.json']], out);
  const icons = {};
  for (const name of ICONS) {
    for (const size of ['16', '20', '32']) {
      const file = path.join(src, 'svg', size, `${name}.svg`);
      if (!fs.existsSync(file)) continue;
      const svg = fs.readFileSync(file, 'utf8').trim();
      const m = svg.match(/^<svg[^>]*viewBox="([^"]+)"[^>]*>([\s\S]*)<\/svg>$/);
      if (!m) throw new Error(`cannot read ${file}`);
      (icons[name] ??= {})[size] = { viewBox: m[1], body: m[2].replace(/\s+/g, ' ').trim() };
    }
    if (!icons[name]?.['32']) throw new Error(`${pkg.name} has no 32px ${name}`);
  }
  fs.writeFileSync(path.join(out, 'icons.json'), `${JSON.stringify({ source: `${pkg.name}@${pkg.version} svg/`, icons }, null, 2)}\n`);
  fs.rmSync(src, { recursive: true, force: true });
}

syncStyles();
syncCharts();
syncIcons();
console.log('Done.');
