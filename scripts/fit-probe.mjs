/**
 * Text-fit probe shared by scripts/audit-fit.mjs (full matrix with screenshots) and scripts/verify-ui.mjs (gate).
 *
 * fitProbe runs inside the page (page.evaluate(fitProbe, { root, labels: LABEL_SELECTOR })) and returns what a reader would see as
 * clumsy fitting, for every visible element under the root:
 *   - clip:    text cut off by an ancestor with overflow hidden/clip (ellipsis, a fixed box, a line clamp)
 *   - wrap:    a badge, tag, chip, status, pill, button, tab or switch label broken onto more than one line
 *   - overlap: chart axis labels, legend items or other chart text drawn on top of each other
 * Text a component hides on purpose (visually hidden labels for screen readers) is skipped.
 */

// Classes of the label-like components that must stay on one line, across the three design systems and the
// showcase chrome. Generic class tokens (tag, badge, chip, pill, status, btn, button, tab) catch the rest.
export const LABEL_SELECTOR = [
  '.cds--tag', '.cds--btn', '.cds--content-switcher-btn', '.cds--tabs__nav-link', '.cds--progress-label',
  '.fui-Badge', '.fui-Button', '.fui-Tab', '.fui-Tag', '.fui-ToggleButton', '.fui-BreadcrumbButton',
  '.dads-chip-label', '.dads-button', '.dads-filter-btn', '.dads-chip',
  '.sc-tab', '.sc-switch a', '.sc-switch span', '.sc-use', '.sc-eyebrow', '.sc-copy',
  'button', '[role="tab"]',
].join(', ');

export function fitProbe({ root: rootSelector, labels: labelSelector }) {
  const LABEL = /(^|[-_])(tag|tags|badge|chip|pill|status|btn|button|tab|tabs)($|[-_])/i;
  const root = document.querySelector(rootSelector || 'html');
  const out = [];
  if (!root) return out;

  const hiddenCache = new Map();
  const visuallyHidden = (el) => {
    if (hiddenCache.has(el)) return hiddenCache.get(el);
    let hidden = false;
    if (!el.checkVisibility({ visibilityProperty: true, opacityProperty: false })) hidden = true;
    else {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if ((cs.position === 'absolute' || cs.position === 'fixed') && (r.width <= 2 || r.height <= 2)) hidden = true;
      else if (cs.clip && cs.clip !== 'auto' && cs.position === 'absolute') hidden = true;
      else if (cs.clipPath && /inset\(50%\)|inset\(100%\)/.test(cs.clipPath)) hidden = true;
      else if (el.parentElement) hidden = visuallyHidden(el.parentElement);
    }
    hiddenCache.set(el, hidden);
    return hidden;
  };

  const path = (el) => {
    const parts = [];
    for (let n = el; n && n.nodeType === 1 && n !== document.documentElement; n = n.parentElement) {
      if (n.id && document.querySelectorAll(`#${CSS.escape(n.id)}`).length === 1) {
        parts.unshift(`#${CSS.escape(n.id)}`);
        return parts.join(' > ');
      }
      const tag = n.tagName.toLowerCase();
      const parent = n.parentElement;
      const same = parent ? [...parent.children].filter((c) => c.tagName === n.tagName) : [n];
      parts.unshift(same.length > 1 ? `${tag}:nth-of-type(${same.indexOf(n) + 1})` : tag);
    }
    return parts.join(' > ');
  };
  const cls = (el) => String(el.className?.baseVal ?? el.className ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 3).join('.');
  const label = (el) => `${el.tagName.toLowerCase()}${cls(el) ? `.${cls(el)}` : ''}`;
  const box = (r) => ({ x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });

  // Text rects of a text node, trimmed of surrounding white space.
  const textRects = (node) => {
    const t = node.textContent;
    const start = t.search(/\S/);
    if (start < 0) return [];
    const end = t.length - (t.length - t.trimEnd().length);
    const range = document.createRange();
    range.setStart(node, start);
    range.setEnd(node, end);
    return [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
  };

  // 1. Clipped text: walk every visible text node, then every ancestor that clips an axis.
  const clipSeen = new Set();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const parent = n.parentElement;
    if (!parent || parent.closest('script, style, template, noscript, title, desc')) continue;
    if (!n.textContent.trim()) continue;
    if (visuallyHidden(parent)) continue;
    const rects = textRects(n);
    if (!rects.length) continue;
    // Text inside a scroll container (a wide chart or table that scrolls sideways) can be reached, so
    // an outer box that clips the same axis does not hide it.
    let scrollX = false;
    let scrollY = false;
    for (let a = parent; a && a !== document.documentElement; a = a.parentElement) {
      const cs = getComputedStyle(a);
      const clipX = !scrollX && (cs.overflowX === 'hidden' || cs.overflowX === 'clip');
      const clipY = !scrollY && (cs.overflowY === 'hidden' || cs.overflowY === 'clip');
      if (cs.overflowX === 'auto' || cs.overflowX === 'scroll') scrollX = true;
      if (cs.overflowY === 'auto' || cs.overflowY === 'scroll') scrollY = true;
      const ellipsis = cs.textOverflow === 'ellipsis' && a.scrollWidth > a.clientWidth + 1;
      const clamp = cs.webkitLineClamp && cs.webkitLineClamp !== 'none' && a.scrollHeight > a.clientHeight + 1;
      if (!clipX && !clipY && !ellipsis && !clamp) continue;
      // A scroll container of the page (a slide frame, a showcase panel) is checked by the overflow audits.
      if (a.matches('[data-sc-panel], .sc-html, body')) break;
      const r = a.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) break;
      // A slide scaled to fit the window reports scaled rects but unscaled client sizes.
      const sx = a.offsetWidth ? r.width / a.offsetWidth : 1;
      const sy = a.offsetHeight ? r.height / a.offsetHeight : 1;
      const left = r.left + (parseFloat(cs.borderLeftWidth) || 0) * sx;
      const top = r.top + (parseFloat(cs.borderTopWidth) || 0) * sy;
      const right = left + a.clientWidth * sx;
      const bottom = top + a.clientHeight * sy;
      const tol = 1.5;
      const cutX = clipX && rects.some((t) => t.right > right + tol || t.left < left - tol);
      const cutY = clipY && rects.some((t) => t.bottom > bottom + tol || t.top < top - tol);
      if (cutX || cutY || ellipsis || clamp) {
        if (!clipSeen.has(a)) {
          clipSeen.add(a);
          out.push({
            kind: 'clip',
            how: ellipsis ? 'ellipsis' : clamp ? 'line-clamp' : cutX ? 'overflow-x' : 'overflow-y',
            component: label(a),
            textOf: label(parent),
            text: (a.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80),
            path: path(a),
            rect: box(r),
          });
        }
        break;
      }
    }
  }

  // 2. Label components broken onto more than one line.
  const candidates = new Set(root.querySelectorAll(labelSelector));
  for (const el of root.querySelectorAll('[class]')) {
    if (String(el.className?.baseVal ?? el.className).split(/\s+/).some((c) => LABEL.test(c))) candidates.add(el);
  }
  const wrapSeen = new Set();
  for (const el of candidates) {
    if (el.closest('script, style, svg') || visuallyHidden(el)) continue;
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    // A label is short; a longer button (an accordion question, a card link) may wrap like prose.
    if (!text || text.length > 32) continue;
    if (el.matches('fieldset, legend, [class*="accordion" i], [class*="group" i], [class*="wrapper" i], [class*="list" i]')) continue;
    // A component made of stacked parts (a progress step's label, date and status) is several lines by design.
    const parts = [...el.querySelectorAll('*')].filter((d) => !d.closest('svg') && /^(block|flex|grid|list-item|table)$/.test(getComputedStyle(d).display) && d.textContent.trim());
    if (parts.length > 1) continue;
    // Only report the outermost label component, once.
    if ([...wrapSeen].some((s) => s.contains(el))) continue;
    // Skip containers of several labels (a tab list, a button set).
    if (el.querySelectorAll('button, [role="tab"], a').length > 1) continue;
    const rects = [];
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let t = tw.nextNode(); t; t = tw.nextNode()) {
      if (visuallyHidden(t.parentElement)) continue;
      rects.push(...textRects(t));
    }
    if (!rects.length) continue;
    const tops = [];
    for (const r of rects.sort((p, q) => p.top - q.top)) {
      if (!tops.length || r.top - tops[tops.length - 1] > r.height / 2) tops.push(r.top);
    }
    if (tops.length > 1) {
      wrapSeen.add(el);
      out.push({ kind: 'wrap', how: `${tops.length} lines`, component: label(el), text: text.slice(0, 80), path: path(el), rect: box(el.getBoundingClientRect()) });
    }
  }

  // 3. Chart and legend text drawn over other chart text.
  const groups = new Set();
  for (const svg of root.querySelectorAll('svg')) if (svg.querySelector('text')) groups.add(svg);
  for (const lg of root.querySelectorAll('[class*="legend" i]')) {
    if (lg.parentElement && !lg.parentElement.closest('[class*="legend" i]')) groups.add(lg);
  }
  for (const g of groups) {
    if (visuallyHidden(g)) continue;
    const items = (g.tagName.toLowerCase() === 'svg' ? [...g.querySelectorAll('text')] : [...g.querySelectorAll('*')].filter((e) => [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())))
      .filter((e) => !visuallyHidden(e) && e.textContent.trim())
      .map((e) => ({ e, r: e.getBoundingClientRect() }))
      .filter(({ r }) => r.width > 0 && r.height > 0);
    for (let i = 0; i < items.length; i += 1) {
      for (let j = i + 1; j < items.length; j += 1) {
        const p = items[i].r;
        const q = items[j].r;
        if (items[i].e.contains(items[j].e) || items[j].e.contains(items[i].e)) continue;
        const ox = Math.min(p.right, q.right) - Math.max(p.left, q.left);
        const oy = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
        if (ox > 1 && oy > Math.min(p.height, q.height) * 0.2) {
          out.push({
            kind: 'overlap',
            how: 'text over text',
            component: label(g),
            text: `${items[i].e.textContent.trim().slice(0, 30)} / ${items[j].e.textContent.trim().slice(0, 30)}`,
            path: path(items[i].e),
            rect: box({ left: Math.min(p.left, q.left), top: Math.min(p.top, q.top), width: Math.max(p.right, q.right) - Math.min(p.left, q.left), height: Math.max(p.bottom, q.bottom) - Math.min(p.top, q.top) }),
          });
        }
      }
    }
  }
  return out;
}

// Node side: open each state a reader can reach in a sample or a showcase, and run fn(stateName) in it.
// A sample's states are its slides, its mockup screens (through the hash) and its dashboard's quarterly view;
// a showcase's are its tabs, every slide (#slides/N), every mockup screen (#mockup/<screen>) and the quarterly view.
const QUARTER = '[aria-controls*="trend-quarter"], [data-unit="quarter"]';
const SLIDE = '.cj-slide, .fj-slide, .dads-slide';
const settle = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

export async function forEachSampleState(page, fn) {
  await fn('page');
  const slides = await page.locator(SLIDE).count();
  if (slides > 1) {
    await page.keyboard.press('Home');
    for (let i = 2; i <= slides; i += 1) {
      await page.keyboard.press('ArrowRight');
      await settle(page);
      await fn(`slide-${i}`);
    }
  }
  const screens = await page.evaluate(() => [...document.querySelectorAll('[data-screen][id]')].map((s) => s.id).slice(1));
  for (const id of screens) {
    await page.evaluate((h) => {
      location.hash = `#${h}`;
    }, id);
    await settle(page);
    await fn(id);
  }
  const quarter = page.locator(QUARTER).first();
  if (await quarter.count()) {
    await quarter.click();
    await settle(page);
    await fn('quarterly');
  }
}

export async function forEachShowcaseState(page, fn) {
  const tabs = await page.$$eval('.sc-tab', (list) => list.map((t) => t.dataset.scTab));
  for (const tab of tabs) {
    await page.click(`[data-sc-tab="${tab}"]`);
    await settle(page);
    await fn(tab);
    const panel = `[data-sc-panel="${tab}"]`;
    const slides = await page.locator(`${panel} :is(${SLIDE})`).count();
    for (let i = 2; i <= slides; i += 1) {
      await page.evaluate((n) => {
        location.hash = `#slides/${n}`;
      }, i);
      await settle(page);
      await fn(`${tab}/${i}`);
    }
    const screens = await page.evaluate((p) => [...document.querySelectorAll(`${p} [data-screen][id]`)].map((s) => s.id).slice(1), panel);
    for (const id of screens) {
      await page.evaluate(([t, h]) => {
        location.hash = `#${t}/${h.replace(/^.*--/, '')}`;
      }, [tab, id]);
      await settle(page);
      await fn(`${tab}/${id}`);
    }
    const quarter = page.locator(`${panel} :is(${QUARTER})`).first();
    if (await quarter.count()) {
      await quarter.click();
      await settle(page);
      await fn(`${tab}/quarterly`);
    }
  }
}
