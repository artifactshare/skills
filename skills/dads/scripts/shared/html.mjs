/**
 * String-level HTML helpers shared by the design-system skills (src/shared/, copied into each
 * skill's scripts/shared/): escaping, class lists, official icons, data tables and their phone
 * layout, top-level elements, and the slide deck frame. Each skill passes its own class names.
 */

export function escapeHtml(text) {
  return String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export const stripTags = (html) => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

export const textOf = (html) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

export function attr(tag, name) {
  return tag.match(new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"`, 'i'))?.[1];
}

export function addClass(tag, ...names) {
  const add = names.filter(Boolean);
  if (!add.length) return tag;
  const current = attr(tag, 'class');
  if (current === undefined) return tag.replace(/^<([a-z0-9]+)/i, `<$1 class="${add.join(' ')}"`);
  const merged = [...new Set([...current.split(/\s+/).filter(Boolean), ...add])].join(' ');
  return tag.replace(/\sclass\s*=\s*"[^"]*"/i, ` class="${merged}"`);
}

/** Every class name used in the HTML. */
export function usedClasses(html) {
  const names = new Set();
  for (const m of html.matchAll(/\sclass\s*=\s*"([^"]*)"/gi)) for (const name of m[1].split(/\s+/)) if (name) names.add(name);
  return names;
}

/**
 * `<svg data-icon="name" width="20" height="20" class="…"></svg>` becomes the official glyph.
 * `icons[name][size]` is `{ viewBox, body }`; a size the set lacks draws the `fallback` glyph scaled.
 * `lead` is the attributes the design system's icon components write before the size.
 */
export function expandIcons(html, icons, { lead, fallback, defaultSize = '16' }) {
  const problems = [];
  const out = html.replace(/<svg\b([^>]*\bdata-icon="([^"]+)"[^>]*)>\s*<\/svg>/g, (full, attrs, name) => {
    const glyphs = icons[name];
    if (!glyphs) {
      problems.push(`data-icon="${name}" is not in the bundled icon set (${Object.keys(icons).length} icons, see references/components.md)`);
      return full;
    }
    const size = attr(`<svg${attrs}>`, 'width') ?? defaultSize;
    const { viewBox, body } = glyphs[size] ?? glyphs[fallback] ?? Object.values(glyphs)[0];
    const rest = attrs
      .replace(/\sdata-icon="[^"]*"/, '')
      .replace(/\s(width|height|viewBox|fill|focusable|aria-hidden|xmlns)="[^"]*"/g, '');
    const label = attr(`<svg${attrs}>`, 'aria-label');
    const a11y = label ? ' role="img"' : ' aria-hidden="true"';
    return `<svg ${lead} width="${size}" height="${size}" viewBox="${viewBox}"${a11y}${rest} xmlns="http://www.w3.org/2000/svg">${body}${label ? `<title>${escapeHtml(label)}</title>` : ''}</svg>`;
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

// The design system's classes on each part of the table; numeric columns get `num`;
// stackable tables copy each column header to data-label for the phone layout.
function decorateTable(table, names) {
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
      let out = addClass(tag, names.table);
      if (stackable) out = out.replace(/>$/, ' data-stack>');
      return out;
    }
    if (el === 'thead' || el === 'tbody' || el === 'tfoot') {
      section = el;
      return addClass(tag, names[el]);
    }
    if (el === 'tr') {
      col = 0;
      return addClass(tag, names.row);
    }
    const index = col;
    col += Number(attr(tag, 'colspan') ?? 1);
    let out = addClass(tag, section === 'thead' ? names.headerCell : names.cell, numeric[index] ? names.num : '');
    if (section !== 'thead' && stackable) out = out.replace(/>$/, ` data-label="${escapeHtml(headers[index] ?? '')}">`);
    if (section === 'thead' && el === 'th' && !attr(out, 'scope')) out = out.replace(/>$/, ' scope="col">');
    return out;
  });
}

function wrapHeaderLabels(table, label) {
  const thead = table.match(/<thead\b[^>]*>[\s\S]*?<\/thead>/i)?.[0];
  if (!thead || !label) return table;
  const labelled = thead.replace(/(<th\b[^>]*>)([\s\S]*?)(<\/th>)/gi, (full, open, inner, close) =>
    inner.includes(label) ? full : `${open}<div class="${label}">${inner}</div>${close}`,
  );
  return table.replace(thead, labelled);
}

/**
 * Give every top-level <table> the design system's table classes and a keyboard-scrollable region.
 * names: { table, thead, tbody, tfoot, row, headerCell, cell, num, headerLabel, region, container, containerTitle }
 * The region is named by the table's caption, or else by the title of its table container, or else
 * by `fallbackLabel` (表 in Japanese).
 */
export function processTables(html, names, fallbackLabel = '表') {
  const wrapOpen = new RegExp(`<div\\b[^>]*class="[^"]*\\b${names.region}\\b[^"]*"[^>]*>\\s*$`);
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
    const table = wrapHeaderLabels(decorateTable(html.slice(openAt, end), names), names.headerLabel);
    const head = html.slice(0, openAt);
    const container = names.container ? head.lastIndexOf(names.container) : -1;
    const inContainer = container >= 0 && !head.slice(container).includes('</table>');
    const containerTitle = inContainer ? head.slice(container).match(new RegExp(`class="${names.containerTitle}"[^>]*>([\\s\\S]*?)<\\/`))?.[1] : undefined;
    const caption = stripTags(table.match(/<caption\b[^>]*>([\s\S]*?)<\/caption>/i)?.[1] ?? containerTitle ?? '') || fallbackLabel;
    out += wrapOpen.test(before)
      ? before + table
      : `${before}<div class="${names.region}" role="region" aria-label="${escapeHtml(caption)}" tabindex="0">${table}</div>`;
    last = end;
  }
  return out + html.slice(last);
}

/** Each top-level element `<tag … class="…name…">…</tag>`, with its nesting respected, passed through fn. */
export function mapElements(html, tag, className, fn) {
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
  let out = '';
  let last = 0;
  let depth = 0;
  let start = -1;
  let index = 0;
  for (const m of html.matchAll(re)) {
    if (!m[1]) {
      if (depth === 0 && new RegExp(`class="[^"]*\\b${className}\\b`).test(m[0])) start = m.index;
      if (start >= 0) depth += 1;
      continue;
    }
    if (start < 0) continue;
    depth -= 1;
    if (depth > 0) continue;
    const end = m.index + m[0].length;
    out += html.slice(last, start) + fn(html.slice(start, end), index);
    index += 1;
    last = end;
    start = -1;
  }
  return out + html.slice(last);
}

/**
 * Give each `section.<sectionClass> > h2` an id (kept when the author wrote one) and list them,
 * for a document's table of contents.
 */
export function numberSections(html, sectionClass) {
  const sections = [];
  const re = new RegExp(`(<section\\b[^>]*class="[^"]*\\b${sectionClass}\\b[^"]*"[^>]*>\\s*)<h2\\b([^>]*)>([\\s\\S]*?)<\\/h2>`, 'g');
  const out = html.replace(re, (full, open, attrs, text) => {
    const id = attr(`<h2${attrs}>`, 'id') ?? `section-${sections.length + 1}`;
    sections.push({ id, text: stripTags(text) });
    return `${open}<h2${attrs.includes(' id=') ? attrs : `${attrs} id="${id}"`}>${text}</h2>`;
  });
  return { html: out, sections };
}

/**
 * Number each `section.<p>-slide`, give it a footer (not the cover), wrap the slides in
 * `main.<p>-deck`, and add the deck controls that `nav(total)` returns. `slideLabel` is the
 * aria-roledescription of a slide in the page's language (スライド in Japanese).
 */
export function layoutSlides(html, title, { prefix, nav, slideLabel = 'スライド' }) {
  const slide = `${prefix}-slide`;
  const total = (html.match(new RegExp(`<section\\b[^>]*class="[^"]*\\b${slide}\\b`, 'gi')) ?? []).length;
  let body = mapElements(html, 'section', slide, (part, i) => {
    let open = part.match(/^<section\b[^>]*>/)[0];
    const inner = part.slice(open.length, -'</section>'.length);
    if (!/\saria-roledescription=/.test(open)) open = open.replace(/>$/, ` aria-roledescription="${escapeHtml(slideLabel)}">`);
    if (!/\saria-label=/.test(open)) open = open.replace(/>$/, ` aria-label="${i + 1} / ${total}">`);
    const cover = new RegExp(`\\b${slide}--cover\\b`).test(open);
    const footer = cover ? '' : `<footer class="${slide}__footer"><span>${escapeHtml(title)}</span><span>${i + 1}</span></footer>`;
    return open + inner + footer + '</section>';
  });
  if (!new RegExp(`\\b${prefix}-deck\\b`).test(body)) body = `<main class="${prefix}-deck" aria-label="${escapeHtml(title)}">${body}</main>`;
  return `${body}\n${nav(total)}`;
}
