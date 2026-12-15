/**
 * Fluent markup helpers: icons, the slot content Fluent UI React renders by default, data tables,
 * and the document layout. Design-system-agnostic string helpers come from ./shared/html.mjs.
 */

import { addClass, attr, escapeHtml, mapElements, numberSections, processTables as processSharedTables, stripTags } from './shared/html.mjs';
import { words } from './shared/i18n.mjs';

// ---- icons --------------------------------------------------------------------------------------

/**
 * `<svg data-icon="name" width="20"></svg>` becomes the Fluent System Icon, drawn the way
 * @fluentui/react-icons draws it: fill="currentColor", aria-hidden unless it has an aria-label.
 * `name_filled` is the filled style. width="1em" (used by the slots the bundler fills) draws the
 * 20px design at the slot's font size, as the unsized React icons do.
 */
export function expandIcons(html, icons) {
  const problems = [];
  const out = html.replace(/<svg\b([^>]*\bdata-icon="([^"]+)"[^>]*)>\s*<\/svg>/g, (full, attrs, name) => {
    const glyphs = icons[name];
    if (!glyphs) {
      problems.push(`data-icon="${name}" is not in the bundled icon set (see references/components.md)`);
      return full;
    }
    const width = attr(`<svg${attrs}>`, 'width') ?? '20';
    const design = width === '1em' ? '20' : width;
    const sizes = Object.keys(glyphs).map(Number);
    const nearest = String(sizes.reduce((best, s) => (Math.abs(s - Number(design)) < Math.abs(best - Number(design)) ? s : best), sizes[0]));
    const { viewBox, body } = glyphs[design] ?? glyphs[nearest];
    const rest = attrs.replace(/\sdata-icon="[^"]*"/, '').replace(/\s(width|height|viewBox|fill|focusable|aria-hidden|xmlns)="[^"]*"/g, '');
    const label = attr(`<svg${attrs}>`, 'aria-label');
    const a11y = label ? ' role="img"' : ' aria-hidden="true"';
    return `<svg fill="currentColor"${a11y} width="${width}" height="${width}" viewBox="${viewBox}"${rest} xmlns="http://www.w3.org/2000/svg">${body}${label ? `<title>${escapeHtml(label)}</title>` : ''}</svg>`;
  });
  return { html: out, problems };
}

/**
 * Nav items and tabs show the filled icon when selected (bundleIcon in @fluentui/react-icons):
 * an icon in their icon slot becomes the filled and regular pair, when the filled glyph exists.
 */
export function bundleIcons(html, icons) {
  return html.replace(
    /(<span\b[^>]*class="[^"]*\bfui-(?:NavItem|Tab)__icon\b[^"]*"[^>]*>\s*)(<svg\b[^>]*\bdata-icon="([^"_]+(?:_[a-z]+)*)"[^>]*>\s*<\/svg>)(\s*<\/span>)/g,
    (full, open, svg, name, close) => {
      if (name.endsWith('_filled') || !icons[`${name}_filled`]) return full;
      const tag = svg.match(/^<svg\b[^>]*>/)[0];
      const filled = addClass(tag.replace(`data-icon="${name}"`, `data-icon="${name}_filled"`), 'fui-Icon-filled');
      return `${open}${filled}</svg>${addClass(tag, 'fui-Icon-regular')}</svg>${close}`;
    },
  );
}

// ---- default slot content -----------------------------------------------------------------------

const EMPTY = (cls) => new RegExp(`(<(\\w+)\\b[^>]*class="[^"]*\\b${cls}\\b[^"]*"[^>]*>)\\s*(</\\2>)`, 'g');
const icon = (name, width = '1em') => `<svg data-icon="${name}" width="${width}"></svg>`;

// MessageBar's getIntentIcon and Field's validation icons (@fluentui/react-message-bar, react-field).
const INTENT_ICON = { info: 'info_filled', success: 'checkmark_circle_filled', warning: 'warning_filled', error: 'diamond_dismiss_filled' };
const VALIDATION_ICON = { success: 'checkmark_circle_filled', warning: 'warning_filled', error: 'diamond_dismiss_filled' };
const PRESENCE_ICON = {
  available: 'presence_available_filled',
  away: 'presence_away_filled',
  busy: 'presence_busy_filled',
  'do-not-disturb': 'presence_dnd_filled',
  offline: 'presence_offline',
  'out-of-office': 'presence_oof',
  unknown: 'presence_unknown',
  blocked: 'presence_blocked',
};

// useAvatar's 'colorful' colors and hash, so a name always gets the color Fluent UI gives it.
const AVATAR_COLORS = [
  'dark-red', 'cranberry', 'red', 'pumpkin', 'peach', 'marigold', 'gold', 'brass', 'brown', 'forest', 'seafoam', 'dark-green',
  'light-teal', 'teal', 'steel', 'blue', 'royal-blue', 'cornflower', 'navy', 'lavender', 'purple', 'grape', 'lilac', 'pink',
  'magenta', 'plum', 'beige', 'mink', 'platinum', 'anchor',
];
function hashCode(text) {
  let hash = 0;
  for (let i = text.length - 1; i >= 0; i -= 1) {
    const ch = text.charCodeAt(i);
    const shift = i % 8;
    hash ^= (ch << shift) + (ch >> (8 - shift));
  }
  return hash;
}

// getInitials of @fluentui/react-avatar: Latin names give one or two letters; a name that starts
// with kana or kanji gives none, and the Avatar shows the person icon instead.
const UNSUPPORTED = /[؀-ۿݐ-ݿࢠ-ࣿᄀ-ᇿ㄰-㆏ꥠ-꥿가-힯ힰ-퟿぀-ゟ゠-ヿ㐀-䶿一-鿿豈-﫿]/;
export function initialsOf(name) {
  const clean = name
    .replace(/[([{][^)\]}]*([)\]}]|$)/g, (m, closing) => (closing ? '' : m))
    .replace(/[\0-\u001F!-/:-@[-`{-¿ɐ-ͯ-￿]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean || UNSUPPORTED.test([...clean][0])) return '';
  const words = clean.split(' ');
  let out = [...words[0]][0].toUpperCase();
  if (words.length === 2) out += [...words[1]][0].toUpperCase();
  else if (words.length === 3) out += [...words[2]][0].toUpperCase();
  return out;
}

function fillAvatar(tag) {
  const name = attr(tag, 'aria-label') ?? attr(tag, 'data-name') ?? '';
  let open = tag;
  if (/\bfui-Avatar--colorful\b/.test(open)) {
    const color = AVATAR_COLORS[Math.abs(hashCode(name)) % AVATAR_COLORS.length];
    open = addClass(open.replace(/\s?\bfui-Avatar--colorful\b/, ''), `fui-Avatar--${color}`);
  }
  if (!/\s(role|aria-hidden)=/.test(open)) open = open.replace(/>$/, ' role="img">');
  const initials = attr(tag, 'data-initials') ?? initialsOf(name);
  const inner = initials
    ? `<span class="fui-Avatar__initials" aria-hidden="true">${escapeHtml(initials)}</span>`
    : `<span class="fui-Avatar__icon" aria-hidden="true">${icon('person')}</span>`;
  return { open: open.replace(/\sdata-initials="[^"]*"/, ''), inner };
}

const VOID = /^<(?:area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)\b/i;

// Fluent UI styles a Button or Badge with an icon by whether it also has content (useButtonStyles
// checks `state.root.children`). CSS cannot see a bare text node, so the text beside an icon goes in
// a <span>, which the translated `:has(> :not(.fui-Button__icon))` rules can see.
function wrapLooseText(part) {
  const open = part.match(/^<[^>]*>/)[0];
  const close = part.match(/<\/\w+>$/)[0];
  const inner = part.slice(open.length, part.length - close.length);
  if (!/<[a-z]/i.test(inner)) return part;
  let depth = 0;
  const tokens = inner.split(/(<[^>]+>)/);
  const out = tokens.map((token) => {
    if (token.startsWith('</')) depth -= 1;
    else if (token.startsWith('<')) {
      if (!VOID.test(token) && !token.endsWith('/>')) depth += 1;
    } else if (depth === 0 && token.trim()) {
      const lead = token.match(/^\s*/)[0];
      const trail = token.match(/\s*$/)[0];
      return `${lead}<span>${token.trim()}</span>${trail}`;
    }
    return token;
  });
  return open + out.join('') + close;
}

/**
 * Fill the slots that Fluent UI React fills on its own when the author leaves them empty:
 * the Checkbox checkmark, the Switch thumb, the Select and Accordion chevrons, the breadcrumb
 * divider, MessageBar and Field validation icons, PresenceBadge icons, Avatar initials, and the
 * reserved-space copy of each tab label. Text beside an icon in a Button or Badge goes in a <span>.
 */
export function fillSlots(html, t = words('ja')) {
  let out = html;
  for (const tag of ['button', 'a']) out = mapElements(out, tag, 'fui-Button', wrapLooseText);
  for (const tag of ['span', 'div']) out = mapElements(out, tag, 'fui-Badge', wrapLooseText);
  out = out.replace(EMPTY('fui-Checkbox__indicator'), (m, open, tag, close) => `${open}${icon('checkmark_filled', '12')}${close}`);
  out = out.replace(EMPTY('fui-Switch__indicator'), (m, open, tag, close) => `${open}${icon('circle_filled')}${close}`);
  out = out.replace(EMPTY('fui-Select__icon'), (m, open, tag, close) => `${open}${icon('chevron_down')}${close}`);
  out = out.replace(EMPTY('fui-AccordionHeader__expandIcon'), (m, open, tag, close) => `${open}${icon('chevron_right')}${close}`);
  out = out.replace(EMPTY('fui-BreadcrumbDivider'), (m, open, tag, close) => `${open}${icon('chevron_right')}${close}`);
  out = mapElements(out, 'div', 'fui-MessageBar', (part) => {
    const intent = part.match(/^<div\b[^>]*class="[^"]*\bfui-MessageBar--(success|warning|error)\b/)?.[1] ?? 'info';
    return part.replace(EMPTY('fui-MessageBar__icon'), (m, open, tag, close) => `${open}${icon(INTENT_ICON[intent])}${close}`);
  });
  out = mapElements(out, 'div', 'fui-Field', (part) => {
    const state = part.match(/^<div\b[^>]*class="[^"]*\bfui-Field--(success|warning|error)\b/)?.[1];
    if (!state) return part;
    return part.replace(EMPTY('fui-Field__validationMessageIcon'), (m, open, tag, close) => `${open}${icon(VALIDATION_ICON[state], '12')}${close}`);
  });
  out = out.replace(EMPTY('fui-PresenceBadge'), (m, open, tag, close) => {
    const status = open.match(/\bfui-PresenceBadge--([a-z-]+)\b/)?.[1];
    const name = PRESENCE_ICON[status] ?? PRESENCE_ICON.available;
    const label = attr(open, 'aria-label') ? open : open.replace(/>$/, ` role="img" aria-label="${escapeHtml(t.presence)}">`);
    return `${label}${icon(name)}${close}`;
  });
  out = out.replace(/(<span\b[^>]*class="[^"]*\bfui-Avatar\b[^"]*"[^>]*>)\s*(<\/span>)/g, (m, open, close) => {
    const filled = fillAvatar(open);
    return `${filled.open}${filled.inner}${close}`;
  });
  out = out.replace(/(<span\b[^>]*class="[^"]*\bfui-Tab__content\b(?![-\w])[^"]*"[^>]*>)([\s\S]*?)(<\/span>)(?!\s*<span\b[^>]*fui-Tab__content--reserved-space)/g, (m, open, text, close) => {
    return `${open}${text}${close}<span class="fui-Tab__content--reserved-space" aria-hidden="true">${text}</span>`;
  });
  return out;
}

// ---- tables -------------------------------------------------------------------------------------

const TABLE = {
  table: 'fui-Table',
  thead: 'fui-TableHeader',
  tbody: 'fui-TableBody',
  tfoot: 'fj-table__foot',
  row: 'fui-TableRow',
  headerCell: 'fui-TableHeaderCell',
  cell: 'fui-TableCell',
  num: 'fj-num',
  headerLabel: 'fui-TableHeaderCell__button',
  region: 'fj-table',
  container: '',
  containerTitle: '',
};

/**
 * Every <table> becomes a Fluent Table (fui-Table, fui-TableRow, fui-TableCell …) in a
 * keyboard-scrollable region. `<table data-size="small">` uses the small rows (34px), as
 * `<Table size="small">` does.
 */
export function processTables(html, t = words('ja')) {
  const out = processSharedTables(html, TABLE, t.table);
  return out.replace(/<table\b[^>]*\bdata-size="(small|extra-small)"[^>]*>[\s\S]*?<\/table>/g, (table, size) =>
    table.replace(/class="([^"]*)\b(fui-TableRow|fui-TableCell)\b(?!-)/g, (m, before, name) => `class="${before}${name} ${name}--${size}`),
  );
}

// ---- document layout ----------------------------------------------------------------------------

/**
 * A document reads in one centered column. With two sections or more it gets a table of contents:
 * a sticky list of links beside the text on wide screens, and a Fluent Accordion under the header
 * on narrower ones.
 */
export function layoutDoc(html, t = words('ja')) {
  const { html: withIds, sections } = numberSections(html, 'fj-section');
  if (sections.length < 2) return withIds.replace(/(<main\b[^>]*\bfj-doc\b[^>]*>[\s\S]*<\/main>)/, '<div class="fj-doc-layout">$1</div>');
  const links = sections.map(({ id, text }) => `<li><a class="fui-Link fui-Link--subtle" href="#${id}">${escapeHtml(text)}</a></li>`).join('');
  const nav = `<nav class="fj-toc" aria-label="${escapeHtml(t.toc)}"><p class="fj-toc__title">${escapeHtml(t.toc)}</p><ol class="fj-toc__list">${links}</ol></nav>`;
  const accordion = [
    '<div class="fui-Accordion fj-toc-accordion"><div class="fui-AccordionItem">',
    `<div class="fui-AccordionHeader" role="heading" aria-level="2"><button type="button" class="fui-AccordionHeader__button" aria-expanded="false" aria-controls="fj-toc-panel"><span class="fui-AccordionHeader__expandIcon"></span>${escapeHtml(t.toc)}</button></div>`,
    `<div class="fui-AccordionPanel" id="fj-toc-panel" role="region" hidden><ol class="fj-toc__list">${links}</ol></div>`,
    '</div></div>',
  ].join('');
  const out = withIds.replace(/(<header\b[^>]*class="[^"]*\bfj-doc__header\b[^"]*"[^>]*>[\s\S]*?<\/header>)/, `$1${accordion}`);
  return out.replace(/(<main\b[^>]*\bfj-doc\b[^>]*>)([\s\S]*<\/main>)/, `<div class="fj-doc-layout fj-doc-layout--toc">${nav}$1$2</div>`);
}

export { stripTags };
