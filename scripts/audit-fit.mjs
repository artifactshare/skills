#!/usr/bin/env node
/**
 * Full text-fit audit: every sample of the three design-system skills (7 documents each, Japanese and English)
 * and every showcase tab, in every state (slides, mockup screens, quarterly dashboard), at eight widths.
 * Reports clipped text, label components broken onto two lines, and overlapping chart text (scripts/fit-probe.mjs).
 *
 *   npm run audit:fit -- --out <dir>                       # write findings.json and one screenshot per finding
 *   node scripts/audit-fit.mjs --out <dir> --spots <json>  # screenshot the spots listed in an earlier findings.json
 *   options: --lang en|ja (default both), --widths 1920,390
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { fitProbe, LABEL_SELECTOR, forEachSampleState, forEachShowcaseState } from './fit-probe.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const outDir = arg('out') ?? path.join(os.tmpdir(), 'fit-audit');
const spotsFile = arg('spots');
const langs = arg('lang') ? [arg('lang')] : ['en', 'ja'];
const widths = (arg('widths') ?? '1920,1440,1280,1024,900,768,600,390').split(',').map(Number);
const DOCS = ['report', 'proposal', 'guide', 'minutes', 'slides', 'dashboard', 'mockup'];
const SKILLS = ['carbon', 'fluent', 'dads'];

const targets = [];
for (const lang of langs) {
  for (const skill of SKILLS) {
    for (const doc of DOCS) {
      targets.push({ lang, skill, doc, kind: 'sample', file: path.join(rootDir, 'samples', skill, lang === 'en' ? 'en' : '', `sample-${doc}.html`) });
    }
    targets.push({ lang, skill, doc: 'showcase', kind: 'showcase', file: path.join(rootDir, 'samples', 'showcases', skill, lang === 'en' ? 'index.en.html' : 'index.html') });
  }
}

const viewport = (w) => (w === 390 ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: w, height: w >= 1280 ? 900 : 1024 } });

async function open(browser, t, width) {
  const page = await browser.newPage({ deviceScaleFactor: 1, ...viewport(width) });
  await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) => route.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.goto(pathToFileURL(t.file).href, { waitUntil: 'load' });
  return page;
}

async function shoot(page, spotPath, file) {
  const rect = await page.evaluate((p) => {
    const el = document.querySelector(p);
    if (!el) return null;
    el.scrollIntoView({ block: 'center', inline: 'nearest' });
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  }, spotPath);
  if (!rect) return false;
  const vp = page.viewportSize();
  const pad = 48;
  const x = Math.max(0, rect.x - pad);
  const y = Math.max(0, rect.y - pad);
  const w = Math.min(vp.width - x, rect.w + pad * 2);
  const h = Math.min(vp.height - y, Math.max(rect.h + pad * 2, 80));
  if (w < 4 || h < 4) return false;
  await page.screenshot({ path: file, clip: { x, y, width: w, height: h } });
  return true;
}

const slug = (s) => s.replace(/[^\w-]+/g, '_');

async function audit(browser) {
  const findings = [];
  for (const t of targets) {
    if (!fs.existsSync(t.file)) continue;
    for (const width of widths) {
      const page = await open(browser, t, width);
      const each = t.kind === 'showcase' ? forEachShowcaseState : forEachSampleState;
      const seen = new Set();
      await each(page, async (state) => {
        const found = await page.evaluate(fitProbe, { root: 'body', labels: LABEL_SELECTOR });
        for (const f of found) {
          const key = `${f.kind}|${f.path}|${f.text}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const entry = { lang: t.lang, skill: t.skill, doc: t.doc, state, width, ...f };
          entry.shot = `${t.skill}-${t.lang}-${t.doc}-${slug(state)}-${width}-${findings.length}.png`;
          if (!(await shoot(page, f.path, path.join(outDir, entry.shot)))) entry.shot = null;
          findings.push(entry);
        }
      });
      await page.close();
    }
    console.log(`${t.skill} ${t.lang} ${t.doc}: ${findings.filter((f) => f.skill === t.skill && f.lang === t.lang && f.doc === t.doc).length} findings`);
  }
  fs.writeFileSync(path.join(outDir, 'findings.json'), `${JSON.stringify(findings, null, 1)}\n`);
  return findings;
}

// Re-shoot the spots of an earlier run (same document, state, width and element).
async function reshoot(browser) {
  const spots = JSON.parse(fs.readFileSync(spotsFile, 'utf8')).filter((s) => s.shot);
  const byPage = new Map();
  for (const s of spots) {
    const k = `${s.lang}|${s.skill}|${s.doc}|${s.width}`;
    if (!byPage.has(k)) byPage.set(k, []);
    byPage.get(k).push(s);
  }
  let done = 0;
  for (const list of byPage.values()) {
    const { lang, skill, doc, width } = list[0];
    const t = targets.find((x) => x.lang === lang && x.skill === skill && x.doc === doc);
    if (!t) continue;
    const page = await open(browser, t, width);
    const each = t.kind === 'showcase' ? forEachShowcaseState : forEachSampleState;
    await each(page, async (state) => {
      for (const s of list.filter((x) => x.state === state)) if (await shoot(page, s.path, path.join(outDir, s.shot))) done += 1;
    });
    await page.close();
  }
  console.log(`re-shot ${done} of ${spots.length} spots`);
}

fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
try {
  if (spotsFile) await reshoot(browser);
  else {
    const findings = await audit(browser);
    const count = {};
    for (const f of findings) {
      const k = `${f.lang} ${f.kind}`;
      count[k] = (count[k] ?? 0) + 1;
    }
    console.log(JSON.stringify(count, null, 1));
  }
} finally {
  await browser.close();
}
