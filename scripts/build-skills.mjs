#!/usr/bin/env node
/**
 * Build self-contained portable skill packages under skills/<name>/ from src/ and vendor/
 * (dads: DADS tokens and components; carbon: IBM Carbon styles, charts and icons; fluent: Microsoft
 * Fluent UI tokens, component styles, chart palette and icons), and
 * validate SKILL.md frontmatter + internal links.
 *
 * Usage:
 *   node scripts/build-skills.mjs          # build/sync all skills
 *   node scripts/build-skills.mjs --check  # verify no drift & validate metadata
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const checkMode = process.argv.includes('--check');

// Hand-written starter skills. The build inlines src/starters/house-style.css into the <style> of every
// starter template (skills/<starter>/references/*.html) and showcase sample (samples/starters/*.html).
// Samples keep their own tokens block, which is how they show a company's rebrand.
export const STARTER_SKILLS = ['standard-doc', 'meeting-minutes', 'monthly-report'];
export const HOUSE_STYLE_PATH = path.join(rootDir, 'src', 'starters', 'house-style.css');
export const STARTER_SAMPLES_DIR = path.join(rootDir, 'samples', 'starters');
const TOKENS_BLOCK = /\/\* ===== 会社に合わせて変える所：ここから ===== \*\/\n[\s\S]*?\/\* ===== 会社に合わせて変える所：ここまで ===== \*\/\n/;

export function inlineHouseStyle(html, css, { keepTokens = false } = {}) {
  const style = html.match(/<style>\n([\s\S]*?)<\/style>/);
  if (!style) throw new Error('no <style> block to fill with house-style.css');
  let next = css;
  if (keepTokens) {
    const own = style[1].match(TOKENS_BLOCK);
    if (!own) throw new Error('sample <style> has no 会社に合わせて変える所 tokens block');
    next = css.replace(TOKENS_BLOCK, () => own[0]);
  }
  return html.replace(style[0], () => `<style>\n${next}</style>`);
}

export function houseStyleTargets() {
  const htmlIn = (dir) =>
    fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.html')).map((f) => path.join(dir, f)) : [];
  const templates = STARTER_SKILLS.flatMap((name) => htmlIn(path.join(rootDir, 'skills', name, 'references')))
    .filter((file) => fs.readFileSync(file, 'utf8').includes('<style>'))
    .map((file) => ({ file, keepTokens: false }));
  const samples = htmlIn(STARTER_SAMPLES_DIR).map((file) => ({ file, keepTokens: true }));
  return [...templates, ...samples];
}

const drifts = [];
const expected = new Set();

function syncFile(srcPath, destPath) {
  expected.add(destPath);
  const srcContent = fs.readFileSync(srcPath);
  if (checkMode) {
    if (!fs.existsSync(destPath) || !fs.readFileSync(destPath).equals(srcContent)) {
      drifts.push(path.relative(rootDir, destPath));
    }
    return;
  }
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, srcContent);
}

function syncText(content, destPath) {
  expected.add(destPath);
  const buf = Buffer.from(content, 'utf8');
  if (checkMode) {
    if (!fs.existsSync(destPath) || !fs.readFileSync(destPath).equals(buf)) {
      drifts.push(path.relative(rootDir, destPath));
    }
    return;
  }
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.writeFileSync(destPath, buf);
}

function readSpecSection(mdPath) {
  const [, afterHeading] = fs.readFileSync(mdPath, 'utf8').split(/^## 仕様\n/m);
  if (afterHeading === undefined) return '';
  return afterHeading
    .split(/^## /m)[0]
    .replace(/^(#{3,}) /gm, (_, hashes) => `${'#'.repeat(Math.min(hashes.length + 1, 6))} `)
    .replace(/\[([^\]]+)\]\((?!https?:\/\/)[^)]*\)/g, '$1')
    .trim();
}

function generateCatalogMarkdown(manifest, componentsSrcDir) {
  const lines = [
    '# DADS Component Catalog (Auto-generated)',
    '',
    'Below are all 43 components from `digital-go-jp/design-system-example-components-html` (MIT).',
    'Any `.dads-*` class used in your body HTML is automatically detected and tree-shaken into the single HTML output by `scripts/bundle.mjs`.',
    'The table lists the main classes. The `Attributes and markup` section below copies each component\'s upstream spec: the attributes it reads, such as `data-size` and `data-type`, their values, and its markup rules. Components without an upstream spec have no entry there.',
    '',
    '| Component | Primary CSS Classes |',
    '|---|---|',
  ];
  for (const comp of manifest) {
    const sampleClasses = comp.classes.slice(0, 4).map((c) => `\`.${c}\``).join(', ');
    lines.push(`| \`${comp.name}\` | ${sampleClasses || '—'} |`);
  }
  lines.push('', '## Attributes and markup', '');
  for (const comp of manifest) {
    const spec = readSpecSection(path.join(componentsSrcDir, comp.name, `${comp.name}.md`));
    if (spec) lines.push(`### \`${comp.name}\``, '', spec, '');
  }
  return lines.join('\n');
}

function requiredValues(name, css, attrs) {
  const ownCss = css.filter(({ file }) => !file.endsWith('.stories.css')).map(({ text }) => text).join('\n');
  return Object.fromEntries(
    attrs.map((attr) => {
      const selector = new RegExp(`\\.dads-${name}\\[${attr}="([^"]+)"\\]`, 'g');
      const values = [...new Set([...ownCss.matchAll(selector)].map((m) => m[1]))];
      if (!values.length) throw new Error(`component-requirements.json: ${name} CSS has no .dads-${name}[${attr}="..."] selector`);
      return [attr, values];
    }),
  );
}

function packComponents(manifest, componentsSrcDir, requirements) {
  const unknown = Object.keys(requirements).filter((name) => !manifest.some((comp) => comp.name === name));
  if (unknown.length) throw new Error(`component-requirements.json names unknown components: ${unknown.join(', ')}`);
  const packed = manifest.map((comp) => {
    const css = comp.css.map((file) => ({
      file,
      text: fs.readFileSync(path.join(componentsSrcDir, comp.name, file), 'utf8'),
    }));
    const required = requirements[comp.name] && requiredValues(comp.name, css, requirements[comp.name]);
    return { name: comp.name, classes: comp.classes, required, css };
  });
  return `${JSON.stringify(packed, null, 2)}\n`;
}

function listFiles(dir) {
  return fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'));
}

function validateSkillMd(skillDir, expectedName) {
  const skillMdPath = path.join(skillDir, 'SKILL.md');
  if (!fs.existsSync(skillMdPath)) {
    throw new Error(`Missing SKILL.md in ${skillDir}`);
  }
  const text = fs.readFileSync(skillMdPath, 'utf8');
  const fmMatch = text.match(/^---\n([\s\S]*?)\n---/);
  if (!fmMatch) {
    throw new Error(`Missing YAML frontmatter in ${skillMdPath}`);
  }
  const fm = fmMatch[1];
  const nameMatch = fm.match(/^name:\s*([a-z0-9-]+)\s*$/m);
  if (!nameMatch || nameMatch[1] !== expectedName) {
    throw new Error(`Frontmatter name mismatch in ${skillMdPath}: expected ${expectedName}`);
  }
  const descMatch = fm.match(/^description:\s*(.+)$/m);
  if (!descMatch || descMatch[1].trim().length < 20) {
    throw new Error(`Frontmatter description too short in ${skillMdPath}`);
  }
  // Check relative markdown links
  for (const m of text.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
    const href = m[1];
    if (href.startsWith('http://') || href.startsWith('https://') || href.startsWith('#')) {
      continue;
    }
    const target = path.resolve(skillDir, href);
    if (!fs.existsSync(target)) {
      throw new Error(`Broken relative link in ${skillMdPath}: ${href}`);
    }
  }
}

// dads: one bundler, the official DADS tokens and components, and the per-type CSS.
function dadsFiles() {
  const componentsSrcDir = path.join(rootDir, 'vendor', 'dads-components');
  const manifest = JSON.parse(fs.readFileSync(path.join(componentsSrcDir, 'manifest.json'), 'utf8'));
  const requirements = JSON.parse(fs.readFileSync(path.join(rootDir, 'src', 'component-requirements.json'), 'utf8'));
  return [
    { dest: 'scripts/bundle.mjs', src: path.join(rootDir, 'src', 'bundle.mjs') },
    { dest: 'assets/tokens.css', src: path.join(rootDir, 'vendor', 'dads-design-tokens', 'dist', 'tokens.css') },
    { dest: 'assets/dads-semantic.css', src: path.join(rootDir, 'src', 'dads-semantic.css') },
    { dest: 'assets/dads-viz.css', src: path.join(rootDir, 'src', 'dads-viz.css') },
    ...['doc', 'dashboard', 'slides', 'mockup'].map((type) => ({
      dest: `assets/type-${type}.css`,
      src: path.join(rootDir, 'src', 'types', `${type}.css`),
    })),
    { dest: 'assets/components.json', text: packComponents(manifest, componentsSrcDir, requirements) },
    { dest: 'references/components-catalog.md', text: generateCatalogMarkdown(manifest, componentsSrcDir) },
    { dest: 'references/component-snippets.md', src: path.join(rootDir, 'src', 'references', 'component-snippets.md') },
  ];
}

// The official @carbon/styles loads IBM Plex from s81c.com, which the Artifact Share CSP blocks.
// Dropping every @font-face is what Carbon's own `$css--font-face: false` setting does.
export function stripFontFaces(css) {
  return css.replace(/@font-face\s*\{[^}]*\}\s*/g, '');
}

// @carbon/styles defines its spacing and type tokens only inside component blocks, never on :root.
// Lift the static ones (not the fluid, display or quotation sets) out of the .cds--guidebanner block.
export function carbonTokens(css) {
  const at = css.indexOf('.cds--guidebanner {');
  if (at < 0) throw new Error('@carbon/styles has no .cds--guidebanner block to read spacing and type tokens from');
  const block = css.slice(at, css.indexOf('}', at));
  const decls = [...block.matchAll(/^\s*(--cds-[\w-]+):\s*([^;]+);/gm)].filter(
    ([, name]) =>
      /^--cds-spacing-\d+$/.test(name) ||
      (/-(font-size|font-weight|line-height|letter-spacing|font-family)$/.test(name) && !/^--cds-(fluid|display|quotation)/.test(name)),
  );
  if (!decls.some(([, name]) => name === '--cds-body-02-font-size')) throw new Error('@carbon/styles token block has no body-02 type token');
  const lines = decls.map(([, name, value]) => `  ${name}: ${value.trim()};`);
  return `/* Spacing and type tokens of @carbon/styles (Apache-2.0), on :root so every element can read them. Generated by scripts/build-skills.mjs. */\n:root {\n${lines.join('\n')}\n}\n`;
}

const listDir = (from) => fs.readdirSync(from, { withFileTypes: true }).filter((entry) => entry.isFile() && !entry.name.startsWith('.')).map((entry) => entry.name).sort();

// src/shared: the design-system-agnostic bundler modules and page runtime. Every generated design-system
// skill gets its own copy (scripts/shared/, assets/runtime/), so each installed skill stays self-contained.
function sharedFiles() {
  const shared = (...parts) => path.join(rootDir, 'src', 'shared', ...parts);
  return [
    ...listDir(shared()).map((name) => ({ dest: `scripts/shared/${name}`, src: shared(name) })),
    ...listDir(shared('runtime')).map((name) => ({ dest: `assets/runtime/${name}`, src: shared('runtime', name) })),
  ];
}

// carbon: the bundler and its modules, official Carbon assets with their licenses, the cj layer, the runtime and references.
function carbonFiles() {
  const src = (...parts) => path.join(rootDir, 'src', 'carbon', ...parts);
  const vendor = (...parts) => path.join(rootDir, 'vendor', ...parts);
  const stylesCss = fs.readFileSync(vendor('carbon-styles', 'css', 'styles.css'), 'utf8');
  const dir = (from) => fs.readdirSync(from).filter((name) => !name.startsWith('.')).sort();
  return [
    ...dir(src('scripts')).map((name) => ({ dest: `scripts/${name}`, src: src('scripts', name) })),
    ...sharedFiles(),
    { dest: 'assets/carbon-styles/LICENSE', src: vendor('carbon-styles', 'LICENSE') },
    { dest: 'assets/carbon-styles/styles.css', text: stripFontFaces(stylesCss) },
    { dest: 'assets/carbon-charts/LICENSE.md', src: vendor('carbon-charts', 'LICENSE.md') },
    { dest: 'assets/carbon-charts/styles.css', src: vendor('carbon-charts', 'styles.css') },
    { dest: 'assets/carbon-charts/palettes.json', src: vendor('carbon-charts', 'palettes.json') },
    { dest: 'assets/carbon-icons/LICENSE', src: vendor('carbon-icons', 'LICENSE') },
    { dest: 'assets/carbon-icons/icons.json', src: vendor('carbon-icons', 'icons.json') },
    { dest: 'assets/cj/tokens.css', text: carbonTokens(stylesCss) },
    ...dir(src('css')).map((name) => ({ dest: `assets/cj/${name}`, src: src('css', name) })),
    ...dir(src('runtime')).map((name) => ({ dest: `assets/runtime/${name}`, src: src('runtime', name) })),
    ...dir(src('references')).map((name) => ({ dest: `references/${name}`, src: src('references', name) })),
  ];
}

// fluent: the bundler and its modules, the official Fluent UI assets with their licenses (vendor/, written by
// `npm run sync:fluent`), the fj layer, the runtime and references.
function fluentFiles() {
  const src = (...parts) => path.join(rootDir, 'src', 'fluent', ...parts);
  const vendor = (...parts) => path.join(rootDir, 'vendor', ...parts);
  const dir = (from) => fs.readdirSync(from).filter((name) => !name.startsWith('.')).sort();
  return [
    ...dir(src('scripts')).map((name) => ({ dest: `scripts/${name}`, src: src('scripts', name) })),
    ...sharedFiles(),
    ...['LICENSE', 'tokens.css'].map((name) => ({ dest: `assets/fluent-tokens/${name}`, src: vendor('fluent-tokens', name) })),
    ...['LICENSE', 'components.css', 'sources.json'].map((name) => ({ dest: `assets/fluent-components/${name}`, src: vendor('fluent-components', name) })),
    ...['LICENSE', 'palette.json'].map((name) => ({ dest: `assets/fluent-charts/${name}`, src: vendor('fluent-charts', name) })),
    ...['LICENSE', 'icons.json'].map((name) => ({ dest: `assets/fluent-icons/${name}`, src: vendor('fluent-icons', name) })),
    ...dir(src('css')).map((name) => ({ dest: `assets/fj/${name}`, src: src('css', name) })),
    ...dir(src('runtime')).map((name) => ({ dest: `assets/runtime/${name}`, src: src('runtime', name) })),
    ...dir(src('references')).map((name) => ({ dest: `references/${name}`, src: src('references', name) })),
  ];
}

// Generated skills. `managed` folders are written only by this build: they are cleared before a build
// and `--check` reports any file in them that the build would not write.
export const SKILLS = [
  { name: 'dads', managed: ['assets'], files: dadsFiles },
  { name: 'carbon', managed: ['assets', 'scripts', 'references'], files: carbonFiles },
  { name: 'fluent', managed: ['assets', 'scripts', 'references'], files: fluentFiles },
];

function main() {
  for (const skill of SKILLS) {
    const skillDir = path.join(rootDir, 'skills', skill.name);
    const files = skill.files();
    if (!checkMode) for (const dir of skill.managed) fs.rmSync(path.join(skillDir, dir), { recursive: true, force: true });
    for (const file of files) {
      const dest = path.join(skillDir, ...file.dest.split('/'));
      if ('text' in file) syncText(file.text, dest);
      else syncFile(file.src, dest);
    }
    if (!checkMode) continue;
    for (const dir of skill.managed) {
      const managedDir = path.join(skillDir, dir);
      if (!fs.existsSync(managedDir)) continue;
      for (const file of listFiles(managedDir)) {
        const full = path.join(managedDir, file);
        if (!expected.has(full)) drifts.push(`${path.relative(rootDir, full)} (stale)`);
      }
    }
  }

  const houseStyle = fs.readFileSync(HOUSE_STYLE_PATH, 'utf8');
  for (const { file, keepTokens } of houseStyleTargets()) {
    syncText(inlineHouseStyle(fs.readFileSync(file, 'utf8'), houseStyle, { keepTokens }), file);
  }

  if (checkMode && drifts.length > 0) {
    console.error(`Skill package drift detected (${drifts.length} files):`);
    for (const d of drifts.slice(0, 20)) console.error(`  - ${d}`);
    console.error('Run `npm run build:skills` to synchronize.');
    process.exit(1);
  }

  for (const skill of SKILLS) {
    validateSkillMd(path.join(rootDir, 'skills', skill.name), skill.name);
  }
  for (const name of STARTER_SKILLS) {
    validateSkillMd(path.join(rootDir, 'skills', name), name);
  }

  const names = SKILLS.map((skill) => skill.name).join(', ');
  console.log(
    checkMode
      ? `Validated ${SKILLS.length + STARTER_SKILLS.length} standalone skill packages (0 drift, all frontmatter & links OK).`
      : `Built ${SKILLS.length} standalone skill packages (${names}).`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) main();
