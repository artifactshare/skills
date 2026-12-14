/**
 * Parse compiled CSS once into a small tree, then keep only what a page uses.
 * Shared by the design-system skills (src/shared/, copied into each skill's scripts/shared/).
 *
 * Node shapes:
 *   { type: 'rule', selectors: string[], decls: Decl[] }
 *   { type: 'group', prelude: '@media …' | '@supports …' | '@container …' | '@layer …', children: Node[] }
 *   { type: 'named', name, readers: RegExp, text }   // @keyframes x, @position-try --x: kept when a kept declaration names x
 *   { type: 'at', name: '--x' | '', text }        // @property --x (kept when read), @charset, @import …
 * Decl: { prop, value }
 */

const GROUP_AT = /^@(media|supports|container|layer|scope|starting-style|(-moz-)?document)\b/;
// Named at-rules, kept only when a kept declaration names them.
const NAMED_AT = [
  { at: /^@(?:-webkit-|-moz-)?keyframes\s+([\w-]+)/, readers: /^(-webkit-)?animation(-name)?$/ },
  { at: /^@position-try\s+(--[\w-]+)/, readers: /^position-try(-fallbacks)?$/ },
];
const SELECTOR_LIST_PSEUDO = new Set(['is', 'where', 'has', 'matches', '-webkit-any', '-moz-any']);

function stripComments(css) {
  let out = '';
  for (let i = 0; i < css.length; i += 1) {
    const ch = css[i];
    if (ch === '"' || ch === "'") {
      const end = skipString(css, i);
      out += css.slice(i, end);
      i = end - 1;
    } else if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end < 0 ? css.length : end + 1;
    } else {
      out += ch;
    }
  }
  return out;
}

function skipString(text, start) {
  const quote = text[start];
  let i = start + 1;
  while (i < text.length && text[i] !== quote) i += text[i] === '\\' ? 2 : 1;
  return i + 1;
}

// Split on `separator` where it is not inside (), [], or a string.
export function splitTopLevel(text, separator) {
  const parts = [];
  let depth = 0;
  let last = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '"' || ch === "'") i = skipString(text, i) - 1;
    else if (ch === '\\') i += 1;
    else if (ch === '(' || ch === '[') depth += 1;
    else if (ch === ')' || ch === ']') depth -= 1;
    else if (ch === separator && depth === 0) {
      parts.push(text.slice(last, i));
      last = i + 1;
    }
  }
  parts.push(text.slice(last));
  return parts.map((p) => p.trim()).filter(Boolean);
}

function matchingBrace(css, open) {
  let depth = 0;
  for (let i = open; i < css.length; i += 1) {
    const ch = css[i];
    if (ch === '"' || ch === "'") i = skipString(css, i) - 1;
    else if (ch === '{') depth += 1;
    else if (ch === '}' && (depth -= 1) === 0) return i;
  }
  throw new Error(`unbalanced "{" at offset ${open}`);
}

function parseDecls(text) {
  return splitTopLevel(text, ';').map((decl) => {
    const colon = decl.indexOf(':');
    return { prop: decl.slice(0, colon).trim(), value: collapseSpace(decl.slice(colon + 1)) };
  });
}

function collapseSpace(text) {
  let out = '';
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '"' || ch === "'") {
      const end = skipString(text, i);
      out += text.slice(i, end);
      i = end - 1;
    } else if (/\s/.test(ch)) {
      if (!out.endsWith(' ')) out += ' ';
    } else {
      out += ch;
    }
  }
  return out.trim();
}

function parseBlock(css) {
  const nodes = [];
  let i = 0;
  while (i < css.length) {
    const brace = css.indexOf('{', i);
    const semi = css.indexOf(';', i);
    if (brace < 0 && semi < 0) break;
    if (semi >= 0 && (brace < 0 || semi < brace) && css.slice(i, semi).trim().startsWith('@')) {
      nodes.push({ type: 'at', name: '', text: `${css.slice(i, semi).trim()};` });
      i = semi + 1;
      continue;
    }
    const prelude = collapseSpace(css.slice(i, brace));
    const close = matchingBrace(css, brace);
    const inner = css.slice(brace + 1, close);
    const named = NAMED_AT.find(({ at }) => at.test(prelude));
    if (GROUP_AT.test(prelude)) nodes.push({ type: 'group', prelude, children: parseBlock(inner) });
    else if (named) nodes.push({ type: 'named', name: prelude.match(named.at)[1], readers: named.readers, text: `${prelude}{${collapseSpace(inner)}}` });
    else if (prelude.startsWith('@')) {
      const name = prelude.match(/^@property\s+(--[\w-]+)/)?.[1] ?? '';
      nodes.push({ type: 'at', name, text: `${prelude}{${collapseSpace(inner)}}` });
    } else if (prelude) nodes.push({ type: 'rule', selectors: splitTopLevel(prelude, ','), decls: parseDecls(inner) });
    i = close + 1;
  }
  return nodes;
}

export function parseCss(css) {
  return parseBlock(stripComments(css));
}

// What a selector needs from the page to match anything.
function selectorNeeds(selector, used) {
  let i = 0;
  while (i < selector.length) {
    const ch = selector[i];
    if (ch === '"' || ch === "'") {
      i = skipString(selector, i);
    } else if (ch === '[') {
      const end = selector.indexOf(']', i);
      const attr = used.themeAttribute && selector.slice(i + 1, end).match(/^([\w-]+)\s*=\s*["']?([\w-]+)/);
      if (attr && attr[1] === used.themeAttribute && attr[2] !== used.theme) return false;
      i = end + 1;
    } else if (ch === '.') {
      const m = selector.slice(i + 1).match(/^(?:[\w-]|\\.)+/);
      const name = m[0].replace(/\\(.)/g, '$1');
      if (!used.classes.has(name)) return false;
      i += 1 + m[0].length;
    } else if (ch === ':') {
      const m = selector.slice(i).match(/^::?([\w-]+)(\()?/);
      i += m[0].length;
      if (!m[2]) continue;
      let depth = 1;
      let j = i;
      while (depth > 0) {
        if (selector[j] === '(') depth += 1;
        else if (selector[j] === ')') depth -= 1;
        j += 1;
      }
      const arg = selector.slice(i, j - 1);
      if (SELECTOR_LIST_PSEUDO.has(m[1]) && !splitTopLevel(arg, ',').some((alt) => selectorNeeds(alt.replace(/^[>+~]\s*/, ''), used))) {
        return false;
      }
      i = j;
    } else {
      i += 1;
    }
  }
  return true;
}

function filterNodes(nodes, used) {
  return nodes.flatMap((node) => {
    if (node.type === 'rule') {
      const selectors = node.selectors.filter((s) => selectorNeeds(s, used));
      return selectors.length ? [{ ...node, selectors }] : [];
    }
    if (node.type === 'group') {
      const children = filterNodes(node.children, used);
      return children.length ? [{ ...node, children }] : [];
    }
    return [node];
  });
}

function* rules(nodes) {
  for (const node of nodes) {
    if (node.type === 'rule') yield node;
    else if (node.type === 'group') yield* rules(node.children);
  }
}

const VAR_REF = /var\(\s*(--[\w-]+)/g;

// Custom properties that some kept declaration, or the page itself, reads through var().
function referencedProps(sheets, pageText) {
  const definitions = new Map();
  const wanted = new Set([...pageText.matchAll(VAR_REF)].map((m) => m[1]));
  for (const rule of sheets.flatMap((nodes) => [...rules(nodes)])) {
    for (const { prop, value } of rule.decls) {
      const refs = [...value.matchAll(VAR_REF)].map((m) => m[1]);
      if (prop.startsWith('--')) definitions.set(prop, [...(definitions.get(prop) ?? []), ...refs]);
      else refs.forEach((ref) => wanted.add(ref));
    }
  }
  const queue = [...wanted];
  while (queue.length) {
    for (const ref of definitions.get(queue.pop()) ?? []) {
      if (!wanted.has(ref)) {
        wanted.add(ref);
        queue.push(ref);
      }
    }
  }
  return wanted;
}

function serialize(nodes, keep) {
  return nodes
    .flatMap((node) => {
      if (node.type === 'rule') {
        const decls = node.decls.filter(({ prop }) => !prop.startsWith('--') || keep.props.has(prop));
        return decls.length ? [`${node.selectors.join(',')}{${decls.map(({ prop, value }) => `${prop}:${value}`).join(';')}}`] : [];
      }
      if (node.type === 'group') {
        const inner = serialize(node.children, keep);
        return inner ? [`${node.prelude}{\n${inner}\n}`] : [];
      }
      if (node.type === 'named') return keep.names(node) ? [node.text] : [];
      return !node.name || keep.props.has(node.name) ? [node.text] : [];
    })
    .join('\n');
}

/**
 * Keep the parts of each parsed sheet that can apply to the page.
 * A selector stays when every class it names is in `classes` (classes inside :not() do not count,
 * and :is()/:where()/:has() need one matching alternative) and any [<themeAttribute>=x] it names has x = `theme`.
 * Custom properties stay when something reads them (a kept declaration, a kept @keyframes or the page);
 * @keyframes and @position-try stay when a kept declaration names them.
 * `pageText` is the body and scripts, which can read custom properties too.
 */
export function shakeCss(sheets, { classes, theme, themeAttribute = '', pageText = '' }) {
  const used = { classes, theme, themeAttribute };
  const kept = sheets.map((nodes) => filterNodes(nodes, used));
  const decls = kept.flatMap((nodes) => [...rules(nodes)]).flatMap((rule) => rule.decls);
  const names = ({ name, readers }) =>
    decls.some(({ prop, value }) => readers.test(prop) && (value.match(/[\w-]+/g) ?? []).includes(name));
  // A kept @keyframes can read custom properties too (a color that animates in).
  const named = (nodes) => nodes.flatMap((node) => (node.type === 'group' ? named(node.children) : node.type === 'named' && names(node) ? [node.text] : []));
  const props = referencedProps(kept, pageText + kept.flatMap(named).join('\n'));
  return kept.map((nodes) => serialize(nodes, { props, names }));
}

// Every class name a stylesheet can style, for checking that a page names only real design-system classes.
export function stylesheetClasses(nodes) {
  const names = new Set();
  for (const rule of rules(nodes)) {
    for (const selector of rule.selectors) {
      for (const m of selector.matchAll(/\.((?:[\w-]|\\.)+)/g)) names.add(m[1].replace(/\\(.)/g, '$1'));
    }
  }
  return names;
}
