#!/usr/bin/env node
/**
 * Build self-contained portable skill packages under skills/<name>/
 * from src/ and vendor/, generate per-skill references/components-catalog.md,
 * and validate SKILL.md frontmatter + internal links.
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

const SKILLS = [
  { name: 'dads', types: ['doc', 'dashboard', 'slides', 'mockup'] },
];

// Hand-written starter skills: no build step, only SKILL.md frontmatter & link validation.
export const STARTER_SKILLS = ['standard-doc', 'meeting-minutes', 'monthly-report'];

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

function main() {
  const tokensPath = path.join(rootDir, 'vendor', 'dads-design-tokens', 'dist', 'tokens.css');
  const semanticPath = path.join(rootDir, 'src', 'dads-semantic.css');
  const vizPath = path.join(rootDir, 'src', 'dads-viz.css');
  const bundlerPath = path.join(rootDir, 'src', 'bundle.mjs');
  const componentsSrcDir = path.join(rootDir, 'vendor', 'dads-components');
  const manifestPath = path.join(componentsSrcDir, 'manifest.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const requirements = JSON.parse(fs.readFileSync(path.join(rootDir, 'src', 'component-requirements.json'), 'utf8'));
  const catalogMd = generateCatalogMarkdown(manifest, componentsSrcDir);

  for (const skill of SKILLS) {
    const skillDir = path.join(rootDir, 'skills', skill.name);
    const assetsDir = path.join(skillDir, 'assets');
    if (!checkMode) fs.rmSync(assetsDir, { recursive: true, force: true });
    syncFile(bundlerPath, path.join(skillDir, 'scripts', 'bundle.mjs'));
    syncFile(tokensPath, path.join(skillDir, 'assets', 'tokens.css'));
    syncFile(semanticPath, path.join(skillDir, 'assets', 'dads-semantic.css'));
    syncFile(vizPath, path.join(skillDir, 'assets', 'dads-viz.css'));
    for (const type of skill.types) {
      syncFile(
        path.join(rootDir, 'src', 'types', `${type}.css`),
        path.join(skillDir, 'assets', `type-${type}.css`),
      );
    }
    syncText(packComponents(manifest, componentsSrcDir, requirements), path.join(skillDir, 'assets', 'components.json'));
    if (checkMode && fs.existsSync(assetsDir)) {
      for (const file of listFiles(assetsDir)) {
        const full = path.join(assetsDir, file);
        if (!expected.has(full)) drifts.push(`${path.relative(rootDir, full)} (stale)`);
      }
    }
    syncText(catalogMd, path.join(skillDir, 'references', 'components-catalog.md'));
    syncFile(
      path.join(rootDir, 'src', 'references', 'component-snippets.md'),
      path.join(skillDir, 'references', 'component-snippets.md'),
    );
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

  console.log(
    checkMode
      ? `Validated ${SKILLS.length + STARTER_SKILLS.length} standalone skill packages (0 drift, all frontmatter & links OK).`
      : `Built ${SKILLS.length} standalone skill packages (each with ${manifest.length} official DADS components).`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) main();
