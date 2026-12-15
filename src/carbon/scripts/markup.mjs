/**
 * Carbon's bundle-time rewrites of the author's body HTML: official icons, Carbon data tables,
 * Carbon lists, and the document's table of contents on the Carbon 2x Grid. The string-level
 * machinery is shared with the other design-system skills (./shared/html.mjs).
 */

import { addClass, attr, escapeHtml, expandIcons as expandSharedIcons, numberSections, processTables as processSharedTables } from './shared/html.mjs';
import { words } from './shared/i18n.mjs';

/**
 * `<svg data-icon="warning--filled" width="20" height="20" class="…"></svg>` becomes the official
 * @carbon/icons glyph, drawn the way @carbon/icons-react draws it: the glyph for that size when one
 * exists, the 32px glyph scaled down otherwise.
 */
export function expandIcons(html, icons) {
  return expandSharedIcons(html, icons, { lead: 'focusable="false" preserveAspectRatio="xMidYMid meet" fill="currentColor"', fallback: '32' });
}

// Carbon header cells carry their text in .cds--table-header-label; numeric columns align right in cj-num.
const TABLE = {
  table: 'cds--data-table',
  num: 'cj-num',
  headerLabel: 'cds--table-header-label',
  region: 'cds--data-table-content',
  container: 'cds--data-table-container',
  containerTitle: 'cds--data-table-header__title',
};

/** Give every top-level <table> the Carbon data table classes and a keyboard-scrollable region. */
export function processTables(html, t = words('ja')) {
  return processSharedTables(html, TABLE, t.table);
}

/**
 * Document layout on the Carbon 2x Grid. With two or more `section.cj-section > h2`, a sticky
 * contents column sits on the left from the lg breakpoint and an accordion holds it below lg.
 */
export function layoutDoc(html, t = words('ja')) {
  const { html: withIds, sections } = numberSections(html, 'cj-section');
  const toc = sections.length >= 2;
  const mainCols = toc
    ? 'cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-11 cds--xlg:col-span-10 cds--lg:col-start-5'
    : 'cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-10 cds--lg:col-start-4';
  let out = withIds.replace(/<main\b[^>]*class="[^"]*\bcj-doc\b[^"]*"[^>]*>/, (tag) => addClass(tag, ...mainCols.split(' ')));
  if (!toc) return out.replace(/(<main\b[^>]*\bcj-doc\b[^>]*>)([\s\S]*<\/main>)/, '<div class="cds--css-grid cj-doc-grid">$1$2</div>');
  const links = sections.map(({ id, text }) => `<li class="cj-toc__item"><a class="cds--link" href="#${id}">${escapeHtml(text)}</a></li>`).join('');
  const nav = `<nav class="cj-toc cds--css-grid-column cds--lg:col-span-4" aria-label="${escapeHtml(t.toc)}"><p class="cj-toc__title">${escapeHtml(t.toc)}</p><ol class="cj-toc__list">${links}</ol></nav>`;
  const accordion = `<ul class="cds--accordion cds--accordion--end cj-toc-accordion"><li class="cds--accordion__item"><button type="button" class="cds--accordion__heading" aria-expanded="false" aria-controls="cj-toc-panel"><svg data-icon="chevron--right" width="16" height="16" class="cds--accordion__arrow"></svg><div class="cds--accordion__title">${escapeHtml(t.toc)}</div></button><div class="cds--accordion__wrapper"><div id="cj-toc-panel" class="cds--accordion__content"><ol class="cj-toc__list">${links}</ol></div></div></li></ul>`;
  out = out.replace(/(<header\b[^>]*class="[^"]*\bcj-doc__header\b[^"]*"[^>]*>[\s\S]*?<\/header>)/, `$1${accordion}`);
  return out.replace(/(<main\b[^>]*\bcj-doc\b[^>]*>)([\s\S]*<\/main>)/, `<div class="cds--css-grid cj-doc-grid">${nav}$1$2</div>`);
}

/**
 * Bare <ul>/<ol> become Carbon lists (cds--list--unordered / --ordered, nested lists get
 * cds--list--nested), and their bare <li> become cds--list__item. Lists that already carry a
 * class belong to a component and are left alone.
 */
export function classifyLists(html) {
  const stack = [];
  return html.replace(/<(\/?)(ul|ol|li)\b([^>]*)>/gi, (tag, close, name) => {
    const el = name.toLowerCase();
    if (close) {
      if (el !== 'li') stack.pop();
      return tag;
    }
    if (el === 'li') return stack.at(-1) && attr(tag, 'class') === undefined ? addClass(tag, 'cds--list__item') : tag;
    const bare = attr(tag, 'class') === undefined;
    const nested = bare && stack.at(-1) === true;
    stack.push(bare);
    if (!bare) return tag;
    const kind = el === 'ul' ? 'cds--list--unordered' : 'cds--list--ordered';
    return nested ? addClass(tag, kind, 'cds--list--nested') : addClass(tag, kind);
  });
}
