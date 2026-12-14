/**
 * Bundle-time rewrites of the author's body HTML: official icons, Carbon data tables,
 * and the document's table of contents. Everything is string-level and runs once per bundle.
 */

export function escapeHtml(text) {
  return String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

const stripTags = (html) => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

function attr(tag, name) {
  return tag.match(new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"`, 'i'))?.[1];
}

function addClass(tag, ...names) {
  const current = attr(tag, 'class');
  if (current === undefined) return tag.replace(/^<([a-z0-9]+)/i, `<$1 class="${names.join(' ')}"`);
  const merged = [...new Set([...current.split(/\s+/).filter(Boolean), ...names])].join(' ');
  return tag.replace(/\sclass\s*=\s*"[^"]*"/i, ` class="${merged}"`);
}

/**
 * `<svg data-icon="warning--filled" width="20" height="20" class="…"></svg>` becomes the official
 * @carbon/icons glyph, drawn the way @carbon/icons-react draws it: the glyph for that size when one
 * exists, the 32px glyph scaled down otherwise.
 */
export function expandIcons(html, icons) {
  const problems = [];
  const out = html.replace(/<svg\b([^>]*\bdata-icon="([^"]+)"[^>]*)>\s*<\/svg>/g, (full, attrs, name) => {
    const glyphs = icons[name];
    if (!glyphs) {
      problems.push(`data-icon="${name}" is not in the bundled icon set (${Object.keys(icons).length} icons, see references/components.md)`);
      return full;
    }
    const size = attr(`<svg${attrs}>`, 'width') ?? '16';
    const { viewBox, body } = glyphs[size] ?? glyphs['32'];
    const rest = attrs
      .replace(/\sdata-icon="[^"]*"/, '')
      .replace(/\s(width|height|viewBox|fill|focusable|aria-hidden|xmlns)="[^"]*"/g, '');
    const label = attr(`<svg${attrs}>`, 'aria-label');
    const a11y = label ? ' role="img"' : ' aria-hidden="true"';
    return `<svg focusable="false" preserveAspectRatio="xMidYMid meet" fill="currentColor" width="${size}" height="${size}" viewBox="${viewBox}"${a11y}${rest} xmlns="http://www.w3.org/2000/svg">${body}${label ? `<title>${escapeHtml(label)}</title>` : ''}</svg>`;
  });
  return { html: out, problems };
}

// A column is numeric when every filled body cell is a number with at most a short unit.
const NUMERIC_CELL = /^[+\-−±▲▼△]?\s*[¥$]?\s*\d[\d,]*(\.\d+)?\s*[^\s\d<>]{0,4}$/;

function rowsOf(section) {
  return [...section.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) => [...m[1].matchAll(/<(t[hd])\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((c) => stripTags(c[2])));
}

function describeTable(table) {
  const thead = table.match(/<thead\b[^>]*>([\s\S]*?)<\/thead>/i)?.[1] ?? '';
  const tbody = table.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i)?.[1] ?? '';
  const headRows = rowsOf(thead);
  const bodyRows = rowsOf(tbody);
  const headers = headRows[0] ?? [];
  const spans = /\s(colspan|rowspan)\s*=/i.test(table);
  const numeric = headers.map((_, col) => {
    const cells = bodyRows.map((row) => row[col]).filter((c) => c !== undefined && c !== '' && c !== '—' && c !== '-');
    return col > 0 && cells.length > 0 && cells.every((c) => NUMERIC_CELL.test(c));
  });
  return { headers, stackable: !spans && headRows.length === 1 && headers.length >= 3, numeric: spans ? [] : numeric };
}

// Carbon header cells carry their text in .cds--table-header-label; numeric columns align right;
// stackable tables copy each column header to data-label for the phone layout.
function decorateTable(table) {
  const { headers, stackable, numeric } = describeTable(table);
  let section = '';
  let col = 0;
  return table.replace(/<(\/?)(table|thead|tbody|tfoot|tr|th|td)\b([^>]*)>/gi, (tag, close, name) => {
    const el = name.toLowerCase();
    if (close) {
      if (el === 'thead' || el === 'tbody' || el === 'tfoot') section = '';
      return tag;
    }
    if (el === 'table') {
      let out = addClass(tag, 'cds--data-table');
      if (stackable) out = out.replace(/>$/, ' data-stack>');
      return out;
    }
    if (el === 'thead' || el === 'tbody' || el === 'tfoot') {
      section = el;
      return tag;
    }
    if (el === 'tr') {
      col = 0;
      return tag;
    }
    const index = col;
    col += Number(attr(tag, 'colspan') ?? 1);
    let out = numeric[index] ? addClass(tag, 'cj-num') : tag;
    if (section !== 'thead' && stackable) out = out.replace(/>$/, ` data-label="${escapeHtml(headers[index] ?? '')}">`);
    if (section === 'thead' && el === 'th' && !attr(out, 'scope')) out = out.replace(/>$/, ' scope="col">');
    return out;
  });
}

function wrapHeaderLabels(table) {
  const thead = table.match(/<thead\b[^>]*>[\s\S]*?<\/thead>/i)?.[0];
  if (!thead) return table;
  const labelled = thead.replace(/(<th\b[^>]*>)([\s\S]*?)(<\/th>)/gi, (full, open, inner, close) =>
    inner.includes('cds--table-header-label') ? full : `${open}<div class="cds--table-header-label">${inner}</div>${close}`,
  );
  return table.replace(thead, labelled);
}

/** Give every top-level <table> the Carbon data table classes and a keyboard-scrollable region. */
export function processTables(html) {
  const wrapOpen = /<div\b[^>]*class="[^"]*\bcds--data-table-content\b[^"]*"[^>]*>\s*$/;
  let out = '';
  let last = 0;
  let depth = 0;
  let openAt = 0;
  for (const m of html.matchAll(/<(\/?)table\b[^>]*>/gi)) {
    if (!m[1]) {
      if (depth === 0) openAt = m.index;
      depth += 1;
      continue;
    }
    depth -= 1;
    if (depth !== 0) continue;
    const end = m.index + m[0].length;
    const before = html.slice(last, openAt);
    const table = wrapHeaderLabels(decorateTable(html.slice(openAt, end)));
    // The region is named by the table's caption, or else by the title of its Carbon table container.
    const head = html.slice(0, openAt);
    const container = head.lastIndexOf('cds--data-table-container');
    const inContainer = container >= 0 && !head.slice(container).includes('</table>');
    const containerTitle = inContainer ? head.slice(container).match(/class="cds--data-table-header__title"[^>]*>([\s\S]*?)<\//)?.[1] : undefined;
    const caption = stripTags(table.match(/<caption\b[^>]*>([\s\S]*?)<\/caption>/i)?.[1] ?? containerTitle ?? '') || '表';
    out += wrapOpen.test(before)
      ? before + table
      : `${before}<div class="cds--data-table-content" role="region" aria-label="${escapeHtml(caption)}" tabindex="0">${table}</div>`;
    last = end;
  }
  return out + html.slice(last);
}

/**
 * Document layout on the Carbon 2x Grid. With two or more `section.cj-section > h2`, a sticky
 * contents column sits on the left from the lg breakpoint and an accordion holds it below lg.
 */
export function layoutDoc(html) {
  const sections = [];
  const withIds = html.replace(/(<section\b[^>]*class="[^"]*\bcj-section\b[^"]*"[^>]*>\s*)<h2\b([^>]*)>([\s\S]*?)<\/h2>/g, (full, open, attrs, text) => {
    const id = attr(`<h2${attrs}>`, 'id') ?? `section-${sections.length + 1}`;
    sections.push({ id, text: stripTags(text) });
    return `${open}<h2${attrs.includes(' id=') ? attrs : `${attrs} id="${id}"`}>${text}</h2>`;
  });
  const toc = sections.length >= 2;
  const mainCols = toc
    ? 'cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-11 cds--xlg:col-span-10 cds--lg:col-start-5'
    : 'cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-10 cds--lg:col-start-4';
  let out = withIds.replace(/<main\b[^>]*class="[^"]*\bcj-doc\b[^"]*"[^>]*>/, (tag) => addClass(tag, ...mainCols.split(' ')));
  if (!toc) return out.replace(/(<main\b[^>]*\bcj-doc\b[^>]*>)([\s\S]*<\/main>)/, '<div class="cds--css-grid cj-doc-grid">$1$2</div>');
  const links = sections.map(({ id, text }) => `<li class="cj-toc__item"><a class="cds--link" href="#${id}">${escapeHtml(text)}</a></li>`).join('');
  const nav = `<nav class="cj-toc cds--css-grid-column cds--lg:col-span-4" aria-label="目次"><p class="cj-toc__title">目次</p><ol class="cj-toc__list">${links}</ol></nav>`;
  const accordion = `<ul class="cds--accordion cds--accordion--end cj-toc-accordion"><li class="cds--accordion__item"><button type="button" class="cds--accordion__heading" aria-expanded="false" aria-controls="cj-toc-panel"><svg data-icon="chevron--right" width="16" height="16" class="cds--accordion__arrow"></svg><div class="cds--accordion__title">目次</div></button><div class="cds--accordion__wrapper"><div id="cj-toc-panel" class="cds--accordion__content"><ol class="cj-toc__list">${links}</ol></div></div></li></ul>`;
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
  return html.replace(/<(\/?)(ul|ol|li)\b([^>]*)>/gi, (tag, close, name, rest) => {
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

/** Every class name used in the HTML, plus those a runtime adds later. */
export function usedClasses(html) {
  const names = new Set();
  for (const m of html.matchAll(/\sclass\s*=\s*"([^"]*)"/gi)) for (const name of m[1].split(/\s+/)) if (name) names.add(name);
  return names;
}
