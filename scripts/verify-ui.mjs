#!/usr/bin/env node
/**
 * Automated Playwright UI & Responsive Quality Gate for the live showcase.
 *
 * Checks across Desktop (1440x900) and Mobile (390x844, isMobile: true):
 *   - 0 console.error / pageerror
 *   - 0 <iframe> elements (Artifact Share CSP compliance)
 *   - 0 horizontal overflow (scrollWidth <= clientWidth) across ALL tabs & ALL slides
 *   - 0 card overflow outside slide boundaries on mobile
 *   - Desktop single-scroll check (no double scrollbar)
 *   - Install modal open/close & 7-palette switching
 * And every bundled sample (samples/<type>/sample-*.html and samples/<type>/en/sample-*.html) at 390px: 0 horizontal overflow.
 * And every carbon and fluent sample, Japanese and English (samples/carbon/sample-*.html, samples/carbon/en/sample-*.html,
 * and the same under samples/fluent/) at 1440, 768 and 390:
 *   - 0 console.error / pageerror, 0 iframes, 0 horizontal overflow
 *   - multi-column grids (dashboard tiles, slide columns, form rows) in 1 column at 768px and below
 *   - every slide (1 through N) fits its 1280x720 frame on desktop and the phone width on mobile
 *   - the dashboard switcher and filter, chart data tables, and the mockup search, form and menu work
 *   - an English sample is <html lang="en"> and shows no Japanese text, its own or the bundler's
 * And the tabbed showcase of each design-system skill, Japanese and English (samples/showcases/<skill>/index.html,
 * index.en.html) at 1440 and 390:
 *   - 0 console.error / pageerror, 0 iframes, the page never scrolls, no tab overflows sideways
 *   - #slides/3 opens slide 3, arrow keys move the deck only while the slides tab is shown
 *   - the mockup search, its screens and a table-of-contents link work inside their own tab
 *   - the page's <html lang> is its language, and the JA / EN switch (when links.json has the other page) keeps the tab
 * And text fit (scripts/fit-probe.mjs), Japanese and English, on the seven samples of each design-system skill and
 * each showcase, in every state (each slide, mockup screen, quarterly dashboard, showcase tab) at 1280, 900, 768 and 390:
 *   - no text cut off (ellipsis, line clamp, a box that hides overflow), no badge, tag, chip, button or tab label
 *     broken onto two lines, no chart labels drawn over each other
 * Google Fonts requests are answered locally with empty CSS so the audit runs offline.
 */

import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fitProbe, LABEL_SELECTOR, forEachSampleState, forEachShowcaseState } from './fit-probe.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const showcaseHtml = path.join(rootDir, 'samples', 'showcase', 'dist', 'index.html');

// What the behavior checks type and expect, per language of the sample documents.
const FIXTURES = {
  ja: { dept: '法人', search: '出張', newScreen: '新規申請', subject: '名古屋出張の交通費' },
  en: { dept: 'Enterprise', search: 'trip', newScreen: 'New request', subject: 'Train fare for Nagoya trip' },
};

// Kana and kanji: an English document shows none, in its text or in the labels a screen reader reads,
// outside a part marked lang="ja".
const JAPANESE = /[\u3040-\u30ff\u3400-\u9fff\uff66-\uff9f]/;
async function japaneseLeft(page, root = 'html') {
  return page.evaluate(
    ([selector, source]) => {
      const re = new RegExp(source);
      const el = document.querySelector(selector);
      const found = [];
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        // A part marked as Japanese (the language switch names Japanese in Japanese) is fine.
        if (n.parentElement.closest('script, style') || n.parentElement.closest('[lang]').lang.startsWith('ja')) continue;
        if (re.test(n.textContent)) found.push(n.textContent.trim().slice(0, 40));
      }
      for (const node of el.querySelectorAll('[aria-label], [aria-roledescription], [title], [placeholder], [alt]')) {
        if (node.closest('[lang]').lang.startsWith('ja')) continue;
        for (const name of ['aria-label', 'aria-roledescription', 'title', 'placeholder', 'alt']) {
          const value = node.getAttribute(name);
          if (value && re.test(value)) found.push(`${name}="${value.slice(0, 40)}"`);
        }
      }
      return found.slice(0, 3);
    },
    [root, JAPANESE.source],
  );
}

function loadPlaywright() {
  const require = createRequire(import.meta.url);
  const candidates = [
    'playwright',
    path.resolve(rootDir, '..', 'public', 'apps', 'web', 'node_modules', 'playwright'),
  ];
  for (const mod of candidates) {
    try {
      return require(mod);
    } catch {
      // try next
    }
  }
  console.error(
    'Playwright is not installed. Run with NODE_PATH pointing to a Playwright installation or install playwright.',
  );
  process.exit(1);
}

const failures = [];
function assertCheck(cond, msg) {
  if (!cond) {
    failures.push(msg);
    console.error(`FAIL: ${msg}`);
  }
}

async function auditViewport(browser, label, options) {
  const page = await browser.newPage(options);
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
  });

  await page.goto(pathToFileURL(showcaseHtml).href, { waitUntil: 'networkidle' });

  const base = await page.evaluate(() => ({
    iframes: document.querySelectorAll('iframe').length,
    demos: Array.from(document.querySelectorAll('[data-demo]')).map((b) =>
      b.getAttribute('data-demo'),
    ),
    docScrollH: document.documentElement.scrollHeight,
    docClientH: document.documentElement.clientHeight,
  }));

  assertCheck(base.iframes === 0, `[${label}] expected 0 iframes, found ${base.iframes}`);
  assertCheck(base.demos.length >= 6, `[${label}] expected >= 6 demos, found ${base.demos.length}`);

  if (!options.isMobile) {
    assertCheck(
      base.docScrollH === base.docClientH,
      `[${label}] desktop double-scroll detected (scrollHeight=${base.docScrollH} !== clientHeight=${base.docClientH})`,
    );
  }

  for (const demo of base.demos) {
    await page.evaluate((name) => {
      document.querySelector(`[data-demo="${name}"]`)?.click();
    }, demo);
    await page.waitForTimeout(80);

    const slideCount = await page.evaluate(
      (name) => document.querySelectorAll(`[data-demo-panel="${name}"] .dads-slide`).length,
      demo,
    );

    const steps = Math.max(1, slideCount);
    for (let s = 1; s <= steps; s += 1) {
      await page.waitForTimeout(60);
      const layout = await page.evaluate((name) => {
        const vw = document.documentElement.clientWidth;
        const docW = document.documentElement.scrollWidth;
        const cardClip = [];
        const activeSlide = document.querySelector(
          `[data-demo-panel="${name}"] .dads-slide.is-active`,
        );
        if (activeSlide) {
          const sr = activeSlide.getBoundingClientRect();
          for (const card of activeSlide.querySelectorAll('.dads-slide-card')) {
            const cr = card.getBoundingClientRect();
            if (cr.right > sr.right + 2) {
              cardClip.push({
                slideRight: Math.round(sr.right),
                cardRight: Math.round(cr.right),
              });
            }
          }
        }
        return { vw, docW, cardClip };
      }, demo);

      const stepTag = slideCount > 0 ? `${demo} slide ${s}/${slideCount}` : demo;
      assertCheck(
        layout.docW <= layout.vw,
        `[${label}] ${stepTag}: horizontal overflow (scrollWidth=${layout.docW} > clientWidth=${layout.vw})`,
      );
      assertCheck(
        layout.cardClip.length === 0,
        `[${label}] ${stepTag}: slide card overflows slide border (${JSON.stringify(layout.cardClip)})`,
      );

      if (s < steps) {
        await page.evaluate((name) => {
          document.querySelector(`[data-demo-panel="${name}"] [data-slide-next]`)?.click();
        }, demo);
      }
    }
  }

  // Palette switch check
  await page.evaluate(() => {
    document.querySelector('[data-switch-palette="orange"]')?.click();
  });
  const palette = await page.evaluate(() => document.documentElement.getAttribute('data-palette'));
  assertCheck(palette === 'orange', `[${label}] palette switch to orange failed (got ${palette})`);

  // Install modal check
  await page.click('#open-install-btn');
  await page.waitForTimeout(80);
  const modalState = await page.evaluate(() => ({
    open: Boolean(document.getElementById('install-dialog')?.open),
    vw: document.documentElement.clientWidth,
    docW: document.documentElement.scrollWidth,
  }));
  assertCheck(modalState.open, `[${label}] install modal failed to open`);
  assertCheck(
    modalState.docW <= modalState.vw,
    `[${label}] install modal caused horizontal overflow (${modalState.docW} > ${modalState.vw})`,
  );
  await page.click('#close-install-btn');

  assertCheck(errors.length === 0, `[${label}] console/page errors: ${errors.join('; ')}`);
  await page.close();
  console.log(`OK: [${label}] audited ${base.demos.length} demos (all slides, palette, modal)`);
}

async function auditSamples(browser) {
  const files = fs
    .readdirSync(path.join(rootDir, 'samples'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((dir) =>
      fs
        .readdirSync(path.join(rootDir, 'samples', dir.name), { withFileTypes: true })
        .flatMap((entry) => (entry.isDirectory() && entry.name === 'en' ? fs.readdirSync(path.join(rootDir, 'samples', dir.name, 'en')).map((name) => path.join('en', name)) : [entry.name]))
        .filter((name) => /^sample-.+\.html$/.test(path.basename(name)))
        .map((name) => path.join(rootDir, 'samples', dir.name, name)),
    );
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true });
  for (const file of files) {
    await page.goto(pathToFileURL(file).href);
    const { docW, vw } = await page.evaluate(() => ({
      docW: document.documentElement.scrollWidth,
      vw: document.documentElement.clientWidth,
    }));
    assertCheck(
      docW <= vw,
      `[mobile-390] ${path.relative(rootDir, file)}: horizontal overflow (scrollWidth=${docW} > clientWidth=${vw})`,
    );
    // A mockup shows one screen at a time, so each of its other screens (the request form, its
    // button set, the settings) is opened through the hash and checked for overflow too.
    const screens = await page.evaluate(() => [...document.querySelectorAll('[data-screen]')].map((s) => s.id).filter(Boolean));
    for (const id of screens) {
      const overflow = await page.evaluate(async (screenId) => {
        location.hash = `#${screenId}`;
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const shown = !document.getElementById(screenId).hidden;
        return { shown, docW: document.documentElement.scrollWidth, vw: document.documentElement.clientWidth };
      }, id);
      assertCheck(overflow.shown, `[mobile-390] ${path.relative(rootDir, file)}#${id}: the screen does not open from its hash`);
      assertCheck(
        overflow.docW <= overflow.vw,
        `[mobile-390] ${path.relative(rootDir, file)}#${id}: horizontal overflow (scrollWidth=${overflow.docW} > clientWidth=${overflow.vw})`,
      );
    }
  }
  await page.close();
  console.log(`OK: [mobile-390] audited ${files.length} bundled samples`);
}

// The design-system skills (carbon, fluent) share one audit. Each entry names its samples folder,
// its class prefix and the parts its behavior checks click; each runs in Japanese and in English.
const DESIGN_SYSTEM_SKILLS = [
  {
    name: 'carbon',
    dir: path.join(rootDir, 'samples', 'carbon'),
    prefix: 'cj',
    grids: '.cj-dash__grid, .cj-cols, .cj-form__row--2',
    hidden: 'cds--visually-hidden',
    switcher: '.cds--content-switcher-btn:nth-child(2)',
    menu: {
      open: '.cds--header__menu-toggle',
      panel: '.cds--side-nav',
      close: '.cds--side-nav__overlay',
      wait: 400, // Carbon animates the side nav width
    },
  },
  {
    name: 'fluent',
    dir: path.join(rootDir, 'samples', 'fluent'),
    prefix: 'fj',
    grids: '.fj-dash__grid, .fj-cols, .fj-form__row--2, .fj-cards',
    hidden: 'fj-visually-hidden',
    switcher: '.fj-dash__toolbar .fui-Tab:nth-child(2)',
    menu: {
      open: '.fj-shell__menu',
      panel: '.fj-shell__nav',
      close: '.fj-shell__backdrop',
      wait: 0,
    },
  },
];
const DESIGN_SYSTEMS = DESIGN_SYSTEM_SKILLS.flatMap((ds) => [
  { ...ds, lang: 'ja' },
  { ...ds, name: `${ds.name} en`, lang: 'en', dir: path.join(ds.dir, 'en') },
]);

async function samplePage(browser, file, options) {
  const page = await browser.newPage({ deviceScaleFactor: 1, ...options });
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
  });
  await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) =>
    route.fulfill({ status: 200, contentType: 'text/css', body: '' }),
  );
  await page.goto(pathToFileURL(file).href, { waitUntil: 'load' });
  return { page, errors };
}

// Overflow, iframes, and the columns of every multi-column grid (one column at 768px and below).
async function sampleLayout(page, ds) {
  return page.evaluate((selector) => {
    const vw = document.documentElement.clientWidth;
    const grids = [...document.querySelectorAll(selector)].map((grid) => {
      const lefts = new Set(
        [...grid.children]
          .filter((child) => child.getClientRects().length && getComputedStyle(child).display !== 'none')
          .map((child) => Math.round(child.getBoundingClientRect().left)),
      );
      return { name: grid.className, columns: lefts.size };
    });
    return { vw, docW: document.documentElement.scrollWidth, iframes: document.querySelectorAll('iframe').length, grids };
  }, ds.grids);
}

// A slide's content stays inside the slide: nothing past its right or bottom edge.
async function slideOverflow(page, ds, index) {
  return page.evaluate(
    ([i, prefix, hidden]) => {
      const slide = document.querySelectorAll(`.${prefix}-slide`)[i];
      const box = slide.getBoundingClientRect();
      const scale = box.width / slide.offsetWidth || 1;
      const out = [...slide.querySelectorAll('*')]
        .filter((el) => el.getClientRects().length && !el.closest(`.${hidden}`))
        .map((el) => ({ el, r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.width > 0 && (r.right > box.right + 1 || r.bottom > box.bottom + 1 || r.left < box.left - 1))
        .map(({ el, r }) => `${el.tagName.toLowerCase()}.${String(el.className.baseVal ?? el.className).split(' ')[0]} (${Math.round(r.right - box.right)}, ${Math.round(r.bottom - box.bottom)})`);
      return {
        width: Math.round(box.width / scale),
        height: Math.round(box.height / scale),
        scroll: slide.scrollHeight > slide.clientHeight + 1 || slide.scrollWidth > slide.clientWidth + 1,
        out: out.slice(0, 3),
      };
    },
    [index, ds.prefix, ds.hidden],
  );
}

async function auditDesignSystem(browser, ds) {
  const files = fs.existsSync(ds.dir) ? fs.readdirSync(ds.dir).filter((name) => /^sample-.+\.html$/.test(name)) : [];
  assertCheck(files.length >= 8, `[${ds.name}] expected >= 8 samples, found ${files.length}`);
  const viewports = [
    ['desktop-1440', { viewport: { width: 1440, height: 900 } }],
    ['tablet-768', { viewport: { width: 768, height: 1024 }, isMobile: true }],
    ['mobile-390', { viewport: { width: 390, height: 844 }, isMobile: true }],
  ];
  const slideClass = `${ds.prefix}-slide`;
  let slideChecks = 0;
  for (const name of files) {
    for (const [label, options] of viewports) {
      const tag = `[${ds.name} ${label}] ${name}`;
      const { page, errors } = await samplePage(browser, path.join(ds.dir, name), options);
      const layout = await sampleLayout(page, ds);
      assertCheck(layout.iframes === 0, `${tag}: ${layout.iframes} iframes`);
      assertCheck(layout.docW <= layout.vw, `${tag}: horizontal overflow (scrollWidth=${layout.docW} > clientWidth=${layout.vw})`);
      if (label === 'desktop-1440') {
        const lang = await page.evaluate(() => document.documentElement.lang);
        assertCheck(lang === ds.lang, `${tag}: <html lang="${lang}">, expected ${ds.lang}`);
        if (ds.lang !== 'ja') {
          const left = await japaneseLeft(page);
          assertCheck(!left.length, `${tag}: Japanese text in an English document: ${left.join(' | ')}`);
        }
      }
      if (options.viewport.width <= 768) {
        for (const grid of layout.grids) assertCheck(grid.columns <= 1, `${tag}: ${grid.name} has ${grid.columns} columns at ${options.viewport.width}px`);
      }

      const slides = await page.evaluate((cls) => document.querySelectorAll(`.${cls}`).length, slideClass);
      for (let i = 0; i < slides; i += 1) {
        if (!options.isMobile) {
          await page.keyboard.press(i === 0 ? 'Home' : 'ArrowRight');
          const shown = await page.evaluate((cls) => [...document.querySelectorAll(`.${cls}`)].findIndex((s) => s.classList.contains(`${cls}--current`)), slideClass);
          assertCheck(shown === i, `${tag}: arrow key showed slide ${shown + 1}, expected ${i + 1}`);
        }
        const fit = await slideOverflow(page, ds, i);
        if (!options.isMobile) assertCheck(fit.width === 1280 && fit.height === 720, `${tag} slide ${i + 1}: frame is ${fit.width}x${fit.height}, expected 1280x720`);
        assertCheck(!fit.scroll && fit.out.length === 0, `${tag} slide ${i + 1}/${slides}: content overflows the slide ${fit.out.join(', ')}`);
        slideChecks += 1;
      }
      if (slides && !options.isMobile) {
        const single = await page.evaluate(() => document.documentElement.scrollHeight <= document.documentElement.clientHeight);
        assertCheck(single, `${tag}: desktop deck scrolls the page (double scroll)`);
      }

      if (label === 'desktop-1440') await sampleBehavior(page, ds, name, tag);
      if (label === 'mobile-390' && name === 'sample-mockup.html') {
        const width = (selector) => page.evaluate((s) => document.querySelector(s).getBoundingClientRect().width, selector);
        await page.click(ds.menu.open);
        if (ds.menu.wait) await page.waitForTimeout(ds.menu.wait);
        assertCheck((await width(ds.menu.panel)) > 200, `${tag}: the menu button does not open the navigation`);
        await page.click(ds.menu.close, { position: { x: 360, y: 400 } });
        if (ds.menu.wait) await page.waitForTimeout(ds.menu.wait);
        assertCheck((await width(ds.menu.panel)) < 1, `${tag}: the backdrop does not close the navigation`);
        if (await page.locator('[data-screen]').count()) {
          // Choosing a screen in the opened menu shows it and closes the menu.
          await page.click(ds.menu.open);
          if (ds.menu.wait) await page.waitForTimeout(ds.menu.wait);
          await page.locator('nav a[href="#screen-approvals"]').click();
          await page.waitForTimeout(ds.menu.wait + 100);
          const moved = await page.evaluate(() => !document.getElementById('screen-approvals').hidden);
          assertCheck(moved && (await width(ds.menu.panel)) < 1, `${tag}: a menu link does not open its screen and close the menu`);
        }
      }
      assertCheck(errors.length === 0, `${tag}: console/page errors: ${errors.join('; ')}`);
      await page.close();
    }
  }
  console.log(`OK: [${ds.name}] audited ${files.length} samples at 1440, 768 and 390 (${slideChecks} slide checks)`);
}

async function sampleBehavior(page, ds, name, tag) {
  const fx = FIXTURES[ds.lang];
  const toggle = page.locator('[data-table-toggle]:visible').first();
  if (await toggle.count()) {
    await toggle.click();
    const shown = await toggle.evaluate((button, hidden) => {
      const table = document.getElementById(button.getAttribute('aria-controls'));
      return button.getAttribute('aria-expanded') === 'true' && !table.classList.contains(hidden);
    }, ds.hidden);
    assertCheck(shown, `${tag}: the data table button does not show the chart's table`);
  }
  if (name.startsWith('sample-dashboard')) {
    await page.click(ds.switcher);
    const switched = await page.evaluate(() => !document.getElementById('trend-month').checkVisibility() && document.getElementById('trend-quarter').checkVisibility());
    assertCheck(switched, `${tag}: the month / quarter switcher does not swap the panels`);
    await page.selectOption('#dept', fx.dept);
    const rows = await page.evaluate(() => [...document.querySelectorAll('#people tr')].filter((row) => !row.hidden).length);
    assertCheck(rows === 2, `${tag}: the department filter shows ${rows} rows, expected 2`);
  }
  if (name === 'sample-mockup.html') {
    await page.fill('#search', fx.search);
    const found = await page.evaluate(() => [...document.querySelectorAll('#rows tr')].filter((row) => !row.hidden).length);
    assertCheck(found === 2, `${tag}: searching ${fx.search} shows ${found} rows, expected 2`);
    await page.fill('#search', '');
    if (await page.locator('[data-screen]').count()) {
      // Every link goes somewhere, and every menu item opens its own screen and marks itself current.
      const screens = await page.evaluate(() => {
        const dead = [...document.querySelectorAll('a[href="#"]')].length;
        const visits = [...document.querySelectorAll('nav a[href^="#screen-"]')].map((link) => {
          link.click();
          return link.getAttribute('href');
        });
        return { dead, visits };
      });
      assertCheck(screens.dead === 0, `${tag}: ${screens.dead} links go nowhere (href="#")`);
      for (const href of new Set(screens.visits)) {
        await page.evaluate((h) => document.querySelector(`nav a[href="${h}"]`).click(), href);
        await page.waitForTimeout(30);
        const shown = await page.evaluate((h) => {
          const visible = [...document.querySelectorAll('[data-screen]')].filter((s) => !s.hidden);
          const current = [...document.querySelectorAll('nav a[aria-current="page"]')].map((a) => a.getAttribute('href'));
          return visible.length === 1 && `#${visible[0].id}` === h && visible[0].querySelector('h1') && current.includes(h);
        }, href);
        assertCheck(shown, `${tag}: the menu link ${href} does not open its screen`);
      }
      await page.evaluate(() => document.querySelector('nav a[href="#screen-requests"]').click());
      await page.waitForTimeout(30);
      await page.click('a[href="#screen-new"]');
    } else {
      await page.click('#tab-new');
    }
    await page.click('#form [type="submit"]');
    const invalid = await page.evaluate(() => ['subject', 'amount'].every((id) => document.getElementById(`${id}-error`).checkVisibility()));
    assertCheck(invalid, `${tag}: an empty form does not show both errors`);
    await page.fill('#subject', fx.subject);
    await page.fill('#amount', '12800');
    await page.click('#form [type="submit"]');
    await page.waitForTimeout(30);
    const added = await page.evaluate(() => ({
      list: document.getElementById('rows').checkVisibility(),
      notice: document.getElementById('notice').checkVisibility(),
      first: document.querySelector('#rows tr td:nth-child(2)')?.textContent,
    }));
    assertCheck(added.list && added.notice && added.first === fx.subject, `${tag}: submitting the form does not add the row (${JSON.stringify(added)})`);
  }
}

const SHOWCASES = ['carbon', 'fluent', 'dads'].flatMap((name) => [
  { name, lang: 'ja', file: path.join(rootDir, 'samples', 'showcases', name, 'index.html') },
  { name: `${name} en`, lang: 'en', file: path.join(rootDir, 'samples', 'showcases', name, 'index.en.html') },
]);

async function auditShowcase(browser, sc) {
  if (!fs.existsSync(sc.file)) {
    assertCheck(false, `[showcase ${sc.name}] ${path.relative(rootDir, sc.file)} is not built (run npm run build:samples once every sample exists)`);
    return;
  }
  const fx = FIXTURES[sc.lang];
  const viewports = [
    ['desktop-1440', { viewport: { width: 1440, height: 900 } }],
    ['mobile-390', { viewport: { width: 390, height: 844 }, isMobile: true }],
  ];
  for (const [label, options] of viewports) {
    const tag = `[showcase ${sc.name} ${label}]`;
    const page = await browser.newPage({ deviceScaleFactor: 1, ...options });
    const errors = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
    });
    await page.route(/^https:\/\/fonts\.(googleapis|gstatic)\.com\//, (route) => route.fulfill({ status: 200, contentType: 'text/css', body: '' }));
    await page.goto(`${pathToFileURL(sc.file).href}#slides/3`, { waitUntil: 'load' });
    const counter = () => page.evaluate(() => document.querySelector('[data-sc-panel="slides"] [data-slide-counter]')?.textContent.trim());
    assertCheck((await counter())?.startsWith('3 /'), `${tag}: #slides/3 shows ${await counter()}`);
    assertCheck((await page.locator('iframe').count()) === 0, `${tag}: has iframes`);
    const lang = await page.evaluate(() => document.documentElement.lang);
    assertCheck(lang === sc.lang, `${tag}: <html lang="${lang}">, expected ${sc.lang}`);
    if (sc.lang !== 'ja') {
      const left = await japaneseLeft(page, '.sc-chrome');
      assertCheck(!left.length, `${tag}: Japanese text in the English page's header: ${left.join(' | ')}`);
    }
    await page.evaluate(() => {
      location.hash = '#slides/5';
    });
    await page.waitForTimeout(50);
    assertCheck((await counter())?.startsWith('5 /'), `${tag}: changing the hash to #slides/5 shows ${await counter()}`);

    const tabs = await page.$$eval('.sc-tab', (list) => list.map((t) => t.dataset.scTab));
    for (const tab of tabs) {
      await page.click(`[data-sc-tab="${tab}"]`);
      const state = await page.evaluate((id) => {
        const html = document.querySelector(`[data-sc-panel="${id}"]:not([hidden]) > .sc-html`);
        return {
          hash: location.hash,
          shown: Boolean(html),
          inner: html ? html.scrollWidth - html.clientWidth : 0,
          docW: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          docH: document.documentElement.scrollHeight - document.documentElement.clientHeight,
        };
      }, tab);
      assertCheck(state.shown && state.hash.startsWith(`#${tab}`), `${tag} ${tab}: tab not shown (${state.hash})`);
      assertCheck(state.inner <= 0 && state.docW <= 0, `${tag} ${tab}: horizontal overflow (${state.inner}, ${state.docW})`);
      assertCheck(state.docH <= 0, `${tag} ${tab}: the page itself scrolls (double scroll)`);
      // The language switch and the skill switch go to the same tab of the other page.
      const links = await page.$$eval('[data-sc-link]', (list) => list.map((a) => a.getAttribute('href')));
      const stale = links.filter((href) => !new URL(href).hash.startsWith(`#${tab}`));
      assertCheck(!stale.length, `${tag} ${tab}: switch links do not keep the tab: ${stale.join(', ')}`);
    }

    if (!options.isMobile) {
      await page.click('[data-sc-tab="slides"]');
      const total = Number((await counter()).split('/')[1]);
      // Arrow keys on the tab bar switch tabs, so put the focus in the deck first.
      await page.click('[data-sc-panel="slides"]', { position: { x: 700, y: 300 } });
      await page.keyboard.press('Home');
      for (let i = 2; i <= total; i += 1) {
        await page.keyboard.press('ArrowRight');
        assertCheck((await counter())?.startsWith(`${i} /`), `${tag}: ArrowRight showed ${await counter()}, expected slide ${i}`);
      }
      await page.click('[data-sc-tab="dashboard"]');
      await page.click('[data-sc-panel="dashboard"] h1');
      await page.keyboard.press('Home');
      assertCheck((await counter())?.startsWith(`${total} /`), `${tag}: keys move the deck while another tab is shown`);
    }

    await page.click('[data-sc-tab="mockup"]');
    await page.locator('[data-sc-panel="mockup"] input[id$="search"]').fill(fx.search);
    const found = await page.evaluate(() => [...document.querySelectorAll('[data-sc-panel="mockup"] :is(#rows, #mockup--rows) tr')].filter((row) => !row.hidden).length);
    assertCheck(found === 2, `${tag}: mockup search for ${fx.search} shows ${found} rows, expected 2`);
    // The mockup's own screens switch inside its tab, and the URL names the screen.
    await page.locator('[data-sc-panel="mockup"] a[href="#screen-new"]').click();
    const screen = await page.evaluate(() => ({
      hash: location.hash,
      heading: [...document.querySelectorAll('[data-sc-panel="mockup"] [data-screen]')].find((s) => !s.hidden)?.querySelector('h1')?.textContent,
    }));
    assertCheck(screen.hash === '#mockup/screen-new' && screen.heading?.trim() === fx.newScreen, `${tag}: the mockup's ${fx.newScreen} link does not open its screen (${JSON.stringify(screen)})`);
    await page.locator('[data-sc-panel="mockup"] [data-screen]:not([hidden]) a[href="#screen-requests"]').first().click();
    // A drawer opened as a modal dialog stays inside the mockup's tab, not over the showcase's header.
    const opener = page.locator('[data-sc-panel="mockup"] [aria-haspopup="dialog"]:visible');
    if (await opener.count()) {
      await opener.first().click();
      const inside = await page.evaluate(() => {
        const d = document.querySelector('[data-sc-panel="mockup"] dialog[open]');
        if (!d) return 'did not open';
        const panel = d.closest('[data-sc-panel]').getBoundingClientRect();
        const box = d.getBoundingClientRect();
        return box.top >= panel.top - 1 && box.bottom <= panel.bottom + 1 && box.left >= panel.left - 1 ? '' : `at ${Math.round(box.top)}-${Math.round(box.bottom)}, panel ${Math.round(panel.top)}-${Math.round(panel.bottom)}`;
      });
      assertCheck(!inside, `${tag}: the mockup's drawer opens outside its tab (${inside})`);
      await page.keyboard.press('Escape');
      const closed = await page.evaluate(() => !document.querySelector('[data-sc-panel="mockup"] dialog[open]'));
      assertCheck(closed, `${tag}: Escape does not close the mockup's drawer`);
    }

    await page.click('[data-sc-tab="report"]');
    const link = page.locator('[data-sc-panel="report"] a[href^="#"]:visible').nth(2);
    if (await link.count()) {
      await link.click();
      await page.waitForTimeout(100);
      const scrolled = await page.evaluate(() => document.querySelector('[data-sc-panel="report"] > .sc-html').scrollTop);
      assertCheck(scrolled > 0, `${tag}: the table of contents does not scroll the report`);
    }

    if (!options.isMobile) {
      // A slide's data table opens as a popover beside its chart: inside the slide, clear of the
      // plot it describes, and closed again by Escape.
      await page.click('[data-sc-tab="slides"]');
      for (let i = 1; ; i += 1) {
        await page.evaluate((n) => {
          location.hash = `#slides/${n}`;
        }, i);
        await page.waitForTimeout(30);
        const toggles = page.locator('[data-sc-panel="slides"] [data-table-toggle]:visible');
        for (let k = 0; k < (await toggles.count()); k += 1) {
          await toggles.nth(k).click();
          const problem = await page.evaluate((k) => {
            const slide = [...document.querySelectorAll('[data-sc-panel="slides"] :is(.cj-slide, .fj-slide, .dads-slide)')].find((s) => s.checkVisibility());
            const button = [...slide.querySelectorAll('[data-table-toggle]')].filter((b) => b.checkVisibility())[k];
            const table = document.getElementById(button.getAttribute('aria-controls')).getBoundingClientRect();
            const box = slide.getBoundingClientRect();
            const plot = button.closest('figure').querySelector('.cj-chart__plot, .fj-chart__plot')?.getBoundingClientRect();
            if (table.bottom > box.bottom + 1 || table.right > box.right + 1 || table.left < box.left - 1) return 'runs past the slide';
            if (plot && table.left < plot.right - 1 && table.right > plot.left + 1 && table.top < plot.bottom - 1 && table.bottom > plot.top + 1) return 'covers its chart';
            return '';
          }, k);
          assertCheck(!problem, `${tag}: slide ${i} data table ${k + 1} ${problem}`);
          await page.keyboard.press('Escape');
          const closed = await toggles.nth(k).getAttribute('aria-expanded');
          assertCheck(closed === 'false', `${tag}: slide ${i} data table ${k + 1} does not close on Escape`);
        }
        const total = Number((await counter()).split('/')[1]);
        if (i >= total) break;
      }
    }

    await page.click('.sc-use');
    assertCheck(await page.locator('.sc-dialog').isVisible(), `${tag}: the use-this-skill button does not open the dialog`);
    await page.click('.sc-close');
    assertCheck(!(await page.locator('.sc-dialog').isVisible()), `${tag}: the dialog does not close`);

    assertCheck(errors.length === 0, `${tag}: console/page errors: ${errors.join('; ')}`);
    await page.close();
  }
  console.log(`OK: [showcase ${sc.name}] audited every tab at 1440 and 390`);
}

// Text fit: no clipped text, no label broken onto two lines, no overlapping chart text, in every state of every
// sample and showcase. Four pages run at once to keep the audit short.
const FIT_WIDTHS = [1280, 900, 768, 390];
const FIT_DOCS = ['report', 'proposal', 'guide', 'minutes', 'slides', 'dashboard', 'mockup'];

async function auditFit(browser) {
  const jobs = [];
  for (const skill of ['carbon', 'fluent', 'dads']) {
    for (const lang of ['ja', 'en']) {
      const dir = path.join(rootDir, 'samples', skill, lang === 'en' ? 'en' : '');
      for (const doc of FIT_DOCS) jobs.push({ name: `${skill} ${lang} ${doc}`, file: path.join(dir, `sample-${doc}.html`), each: forEachSampleState });
      jobs.push({ name: `showcase ${skill} ${lang}`, file: path.join(rootDir, 'samples', 'showcases', skill, lang === 'en' ? 'index.en.html' : 'index.html'), each: forEachShowcaseState });
    }
  }
  const runs = jobs.filter((job) => fs.existsSync(job.file)).flatMap((job) => FIT_WIDTHS.map((width) => ({ ...job, width })));
  let states = 0;
  const before = failures.length;
  const worker = async () => {
    for (let run = runs.shift(); run; run = runs.shift()) {
      const options = run.width === 390 ? { viewport: { width: 390, height: 844 }, isMobile: true } : { viewport: { width: run.width, height: run.width >= 1280 ? 900 : 1024 } };
      const { page } = await samplePage(browser, run.file, options);
      const seen = new Set();
      await run.each(page, async (state) => {
        states += 1;
        for (const f of await page.evaluate(fitProbe, { root: 'body', labels: LABEL_SELECTOR })) {
          const key = `${f.kind}|${f.path}|${f.text}`;
          if (seen.has(key)) continue;
          seen.add(key);
          assertCheck(false, `[fit ${run.width}] ${run.name} ${state}: ${f.kind} (${f.how}) ${f.component} "${f.text.slice(0, 50)}"`);
        }
      });
      await page.close();
    }
  };
  await Promise.all([1, 2, 3, 4].map(worker));
  if (failures.length === before) console.log(`OK: [fit] audited text fit in ${states} states at ${FIT_WIDTHS.join(', ')}`);
}

async function main() {
  if (!fs.existsSync(showcaseHtml)) {
    console.error('Missing showcase build. Run `npm run build:samples` first.');
    process.exit(1);
  }
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  try {
    await auditViewport(browser, 'desktop-1440', { viewport: { width: 1440, height: 900 } });
    await auditViewport(browser, 'mobile-390', {
      viewport: { width: 390, height: 844 },
      isMobile: true,
    });
    await auditSamples(browser);
    for (const ds of DESIGN_SYSTEMS) await auditDesignSystem(browser, ds);
    for (const sc of SHOWCASES) await auditShowcase(browser, sc);
    await auditFit(browser);
  } finally {
    await browser.close();
  }

  if (failures.length > 0) {
    console.error(`\nUI verification failed with ${failures.length} issue(s).`);
    process.exit(1);
  }
  console.log('\nAll Playwright UI & responsive checks passed (0 issues).');
}

main();
