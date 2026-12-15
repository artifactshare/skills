#!/usr/bin/env node
// Builds one showcase page per design-system skill: the same seven documents (report, proposal,
// minutes, guide, dashboard, slides, mockup) that build-samples.mjs bundles, in one HTML file with
// tabs. Artifact Share blocks nested frames, so every document lives in the one DOM:
// - each document's stylesheet is wrapped in @scope, with html, body and :root rewritten to the
//   panel's stand-ins, so documents of different types never style each other or the frame;
// - each panel is its own viewport: a transformed box that fixed-position parts anchor to, and a
//   scrolling .sc-html inside it;
// - each document's scripts run against that panel's document, window, location and history.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'samples', 'showcases');

const DOCS = [
  { id: 'dashboard', label: 'ダッシュボード' },
  { id: 'slides', label: 'スライド' },
  { id: 'report', label: '報告書' },
  { id: 'proposal', label: '提案書' },
  { id: 'minutes', label: '議事録' },
  { id: 'guide', label: '手引き' },
  { id: 'mockup', label: '業務画面' },
];

export const SKILLS = [
  { id: 'carbon', name: 'Carbon', title: 'Carbon Design System', maker: 'IBM', blurb: '数字と表が読みやすい、IBM のデザインシステムの見た目' },
  { id: 'fluent', name: 'Fluent 2', title: 'Fluent 2 Design System', maker: 'Microsoft', blurb: 'Microsoft 365 になじむ、Microsoft のデザインシステムの見た目' },
  { id: 'dads', name: 'デジタル庁', title: 'デジタル庁デザインシステム', maker: 'デジタル庁', blurb: '行政の標準に沿った、デジタル庁のデザインシステムの見た目' },
];

// Where each showcase is published, so a page can link to the same tab of the other two.
const linksFile = path.join(outDir, 'links.json');
const LINKS = fs.existsSync(linksFile) ? JSON.parse(fs.readFileSync(linksFile, 'utf8')) : {};

const SETTINGS_URL = 'https://artifactshare.com/settings/skills';
const SITE_URL = 'https://artifactshare.com/';

// ---------- CSS ----------

function stripComments(css) {
  let out = '';
  for (let i = 0; i < css.length; i += 1) {
    const c = css[i];
    if (c === '"' || c === "'") {
      const end = skipString(css, i);
      out += css.slice(i, end);
      i = end - 1;
    } else if (c === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end === -1 ? css.length : end + 1;
    } else out += c;
  }
  return out;
}

function skipString(css, i) {
  const q = css[i];
  let j = i + 1;
  while (j < css.length && css[j] !== q) j += css[j] === '\\' ? 2 : 1;
  return j + 1;
}

// Top-level rules of a block: { prelude, body } for blocks, { statement } for `@x ...;`.
function splitRules(css) {
  const rules = [];
  let start = 0;
  let i = 0;
  while (i < css.length) {
    const c = css[i];
    if (c === '"' || c === "'") {
      i = skipString(css, i);
      continue;
    }
    if (c === ';') {
      const statement = css.slice(start, i + 1).trim();
      if (statement !== ';') rules.push({ statement });
      start = i + 1;
    } else if (c === '{') {
      let depth = 1;
      let j = i + 1;
      while (j < css.length && depth > 0) {
        const d = css[j];
        if (d === '"' || d === "'") {
          j = skipString(css, j);
          continue;
        }
        if (d === '{') depth += 1;
        else if (d === '}') depth -= 1;
        j += 1;
      }
      rules.push({ prelude: css.slice(start, i).trim(), body: css.slice(i + 1, j - 1) });
      start = j;
      i = j;
      continue;
    }
    i += 1;
  }
  return rules;
}

const HOISTED = new Set(['keyframes', '-webkit-keyframes', 'font-face', 'property', 'counter-style', 'font-feature-values', 'page']);
const GROUPING = new Set(['media', 'supports', 'container', 'layer', 'starting-style', '-moz-document']);

function rewriteSelectors(prelude, ids) {
  let s = prelude
    .replace(/:root(?![\w-])/g, '.sc-html')
    .replace(/(?<![\w.#:\-[="'\\])html(?![\w-])/g, ':where(.sc-html)')
    .replace(/(?<![\w.#:\-[="'\\])body(?![\w-])/g, ':where(.sc-body)');
  for (const [from, to] of ids) s = s.replace(new RegExp(`#${escapeRe(from)}(?![\\w-])`, 'g'), `#${to}`);
  return s;
}

// The panel is the viewport: 100vh is the panel's height, not the window's.
function rewriteDeclarations(body) {
  return body.replace(/(?<![\w.-])(\d*\.?\d+)[dsl]?vh(?![\w-])/g, (_, n) => `calc(${n} * var(--sc-vh))`);
}

function scopeBlock(css, ids, hoisted) {
  return splitRules(css)
    .map((rule) => {
      if (rule.statement) {
        if (!/^@charset/i.test(rule.statement)) hoisted.push(rule.statement);
        return '';
      }
      const at = /^@([\w-]+)/.exec(rule.prelude);
      if (at && HOISTED.has(at[1].toLowerCase())) {
        hoisted.push(`${rule.prelude}{${rule.body}}`);
        return '';
      }
      if (at && GROUPING.has(at[1].toLowerCase())) return `${rule.prelude}{${scopeBlock(rule.body, ids, hoisted)}}`;
      if (at) throw new Error(`build-showcases: unexpected at-rule ${rule.prelude}`);
      if (rule.body.includes('{')) throw new Error(`build-showcases: nested rule in ${rule.prelude}`);
      return `${rewriteSelectors(rule.prelude, ids)}{${rewriteDeclarations(rule.body)}}`;
    })
    .join('');
}

function scopeCss(css, panelId, ids) {
  const hoisted = [];
  const inner = scopeBlock(stripComments(css), ids, hoisted);
  return { hoisted, scoped: `@scope ([data-sc-panel="${panelId}"]) {${inner}}` };
}

// ---------- HTML ----------

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function attrsOf(tag) {
  const attrs = {};
  for (const m of Array.from(tag.matchAll(/([\w:-]+)(?:="([^"]*)")?/g)).slice(1)) attrs[m[1]] = m[2] ?? '';
  return attrs;
}

function readSample(skill, doc) {
  const file = path.join(rootDir, 'samples', skill, `sample-${doc}.html`);
  const html = fs.readFileSync(file, 'utf8');
  const styles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
  const links = [...html.matchAll(/<link [^>]*>/g)].map((m) => m[0]);
  const htmlAttrs = attrsOf(/<html[^>]*>/.exec(html)[0]);
  const bodyMatch = /<body([^>]*)>([\s\S]*)<\/body>/.exec(html);
  const bodyAttrs = attrsOf(`<body${bodyMatch[1]}>`);
  const scripts = [...bodyMatch[2].matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].map((m) => {
    if (m[1].trim()) throw new Error(`build-showcases: ${file} has a script with attributes`);
    return m[2];
  });
  const headScripts = [...html.slice(0, bodyMatch.index).matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const content = bodyMatch[2].replace(/<script[^>]*>[\s\S]*?<\/script>/g, '').trim();
  return { styles, links, htmlAttrs, bodyAttrs, scripts: [...headScripts, ...scripts], content };
}

const ID_ATTRS = /(\s(?:id|for|headers|list|form|aria-[a-z]+)=")([^"]*)"/g;

function renameIds(content, ids) {
  if (!ids.size) return content;
  return content
    .replace(ID_ATTRS, (_, head, value) => `${head}${value.split(/(\s+)/).map((t) => ids.get(t) ?? t).join('')}"`)
    .replace(/(\shref=")#([^"]+)"/g, (all, head, id) => (ids.has(id) ? `${head}#${ids.get(id)}"` : all))
    .replace(/url\(#([\w-]+)\)/g, (all, id) => (ids.has(id) ? `url(#${ids.get(id)})` : all));
}

function htmlAttrString(attrs, extraClass) {
  const out = { ...attrs };
  out.class = [extraClass, attrs.class].filter(Boolean).join(' ');
  return Object.entries(out)
    .map(([k, v]) => ` ${k}="${escapeHtml(v)}"`)
    .join('');
}

// ---------- the frame ----------

const FRAME_CSS = `
*,*::before,*::after{box-sizing:border-box}
html,body{margin:0;height:100%}
body{overflow:hidden;background:#fbfaf8;color:#37352f;font-family:"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP",Meiryo,system-ui,sans-serif;font-size:14px;line-height:1.5;-webkit-text-size-adjust:100%}
.sc-shell{display:flex;flex-direction:column;height:100dvh}
.sc-chrome{flex:none;position:relative;z-index:2;background:#fbfaf8;border-bottom:1px solid rgba(55,53,47,.12)}
.sc-bar{display:flex;align-items:center;gap:16px;padding:10px 20px 0;min-width:0}
.sc-id{display:flex;align-items:baseline;gap:10px;min-width:0;flex:1}
.sc-eyebrow{flex:none;font-size:12px;color:rgba(55,53,47,.72);text-decoration:none}
.sc-eyebrow:hover{color:#37352f;text-decoration:underline}
.sc-title{margin:0;font-size:17px;font-weight:650;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sc-note{margin:0;font-size:12px;color:rgba(55,53,47,.72);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.sc-actions{display:flex;align-items:center;gap:12px;flex:none}
.sc-switch{display:flex;align-items:center;gap:2px;padding:2px;border-radius:8px;background:rgba(55,53,47,.06)}
.sc-switch a,.sc-switch span{display:block;padding:4px 10px;border-radius:6px;font-size:12px;line-height:20px;color:rgba(55,53,47,.86);text-decoration:none;white-space:nowrap}
.sc-switch a:hover{background:rgba(55,53,47,.08);color:#37352f}
.sc-switch [aria-current]{background:#fff;color:#37352f;font-weight:650;box-shadow:0 0 0 1px rgba(55,53,47,.12)}
.sc-use{appearance:none;border:0;border-radius:6px;padding:6px 12px;background:#1766ad;color:#fff;font:inherit;font-size:13px;font-weight:650;line-height:20px;cursor:pointer;white-space:nowrap}
.sc-use:hover{background:#125892}
.sc-tabs{display:flex;gap:4px;padding:6px 14px 0;overflow-x:auto;scrollbar-width:none;width:100%;max-width:100%;min-width:0}
.sc-tabs::-webkit-scrollbar{display:none}
@media (max-width:768px){.sc-tabs{-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 24px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 24px),transparent)}}
.sc-tab{appearance:none;flex:none;border:0;background:none;padding:8px 8px 10px;margin:0;font:inherit;font-size:14px;line-height:20px;color:rgba(55,53,47,.72);cursor:pointer;border-bottom:2px solid transparent;white-space:nowrap}
.sc-tab:hover{color:#37352f}
.sc-tab[aria-selected="true"]{color:#37352f;font-weight:650;border-bottom-color:#37352f}
.sc-chrome :focus-visible,.sc-dialog :focus-visible{outline:2px solid #116bb1;outline-offset:2px;border-radius:4px}
.sc-stage{flex:1;min-height:0;position:relative}
[data-sc-panel]{position:absolute;inset:0;overflow:hidden;transform:translateZ(0);background:#fff;--sc-vh:calc(var(--sc-stage-h, 100dvh) / 100)}
[data-sc-panel][hidden]{display:none!important}
[data-sc-panel]>.sc-html{height:100%!important;overflow:auto!important;overscroll-behavior:contain}
[data-sc-panel] dialog[data-sc-modal]{position:fixed;inset:0 auto 0 0;z-index:100;height:auto;max-height:none;box-shadow:0 0 0 100vmax rgba(0,0,0,.32)}
[data-sc-panel] dialog[data-sc-modal][data-placement=right]{inset:0 0 0 auto}
.sc-dialog{width:min(520px,calc(100vw - 32px));max-height:calc(100dvh - 32px);padding:0;border:1px solid rgba(55,53,47,.12);border-radius:12px;background:#fff;color:#37352f;box-shadow:0 12px 40px rgba(15,15,15,.18)}
.sc-dialog::backdrop{background:rgba(15,15,15,.32)}
.sc-dialog-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:20px 20px 4px}
.sc-dialog h2{margin:0;font-size:22px;line-height:1.35}
.sc-close{appearance:none;border:0;background:none;width:32px;height:32px;margin:-4px -6px 0 0;border-radius:6px;font:inherit;font-size:20px;line-height:1;color:rgba(55,53,47,.72);cursor:pointer}
.sc-close:hover{background:rgba(55,53,47,.08);color:#37352f}
.sc-dialog-body{padding:4px 20px 20px}
.sc-dialog-body>p{margin:0 0 16px;color:rgba(55,53,47,.86)}
.sc-way{padding:14px 0;border-top:1px solid rgba(55,53,47,.1)}
.sc-way h3{margin:0 0 4px;font-size:14px}
.sc-way p{margin:0 0 10px;color:rgba(55,53,47,.86)}
.sc-way p:last-child{margin-bottom:0}
.sc-link-button{display:inline-block;border-radius:6px;padding:6px 12px;background:#1766ad;color:#fff;font-weight:650;text-decoration:none}
.sc-link-button:hover{background:#125892}
.sc-cmd{display:flex;align-items:center;gap:8px;min-width:0}
.sc-cmd code{flex:1;min-width:0;overflow-x:auto;padding:7px 10px;border-radius:6px;background:#f7f6f3;font:13px/20px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:nowrap}
.sc-copy{appearance:none;flex:none;border:1px solid rgba(55,53,47,.18);border-radius:6px;padding:6px 10px;background:#fff;font:inherit;font-size:13px;line-height:20px;color:#37352f;cursor:pointer}
.sc-copy:hover{background:#f7f6f3}
.sc-dialog a:not(.sc-link-button){color:#116bb1}
.sc-dialog a:not(.sc-link-button):hover{color:#125892}
@media (max-width:1100px){.sc-note{display:none}}
@media (max-width:768px){
  .sc-bar{flex-wrap:wrap;gap:8px 12px;padding:10px 16px 0}
  .sc-id{flex-basis:100%;flex-direction:column;gap:0}
  .sc-actions{flex:1;justify-content:space-between;min-width:0}
  .sc-tabs{padding:4px 8px 0}
  .sc-tab{padding:8px 8px 9px}
}
@media (prefers-reduced-motion:no-preference){.sc-tab,.sc-switch a,.sc-use,.sc-copy{transition:color .15s,background-color .15s,border-color .15s}}
`;

// The panel environment: what each document's own scripts see as document, window, location and
// history. Queries stay inside the panel, listeners fire only while the panel is shown, and the
// panel's hash lives after a slash in the page's hash (#slides/3).
const FRAME_ENV_JS = `
(() => {
  const panels = new Map();
  const shown = () => [...panels.values()].find((p) => p.active);
  const byId = (root, id) => (id ? root.querySelector('[id="' + CSS.escape(id) + '"]') : null);
  const inFrame = (e) => e.target instanceof Element && e.target.closest('.sc-chrome, .sc-dialog');
  const syncUrl = () => {
    const p = shown();
    if (p) history.replaceState(null, '', '#' + p.id + (p.sub ? '/' + p.sub : ''));
  };
  const hash = location.hash.slice(1);
  const [first, ...rest] = hash.split('/');

  // One environment per panel, shared by all of that document's scripts: a second script must add
  // its listeners to the same panel state, not replace it.
  const envs = new Map();
  window.__scEnv = (id) => envs.get(id) || envs.set(id, makeEnv(id)).get(id);
  const makeEnv = (id) => {
    const section = document.querySelector('[data-sc-panel="' + id + '"]');
    const html = section.querySelector(':scope > .sc-html');
    const body = html.querySelector(':scope > .sc-body');
    const p = { id, section, html, body, active: false, sub: '', prefix: id + '--', hashchange: [], resize: [] };
    if (first === id) p.sub = rest.join('/');
    else if (/^\\d+$/.test(first) && id === 'slides') p.sub = first;
    panels.set(id, p);
    const gate = (fn, keys) =>
      function (e) {
        if (!p.active || (keys && inFrame(e))) return;
        return fn.call(this, e);
      };
    const doc = {
      querySelector: (s) => html.querySelector(s),
      querySelectorAll: (s) => html.querySelectorAll(s),
      getElementById: (x) => byId(html, p.prefix + x) || byId(html, x),
      getElementsByClassName: (c) => html.getElementsByClassName(c),
      getElementsByTagName: (t) => html.getElementsByTagName(t),
      createElement: (t, o) => document.createElement(t, o),
      createElementNS: (n, t, o) => document.createElementNS(n, t, o),
      createTextNode: (t) => document.createTextNode(t),
      createDocumentFragment: () => document.createDocumentFragment(),
      addEventListener: (t, fn, o) => document.addEventListener(t, gate(fn, /^key/.test(t)), o),
      dispatchEvent: (e) => document.dispatchEvent(e),
      // A document's own title (a mockup names its screen there) stays with its panel.
      title: '',
      removeEventListener: () => {},
      get activeElement() {
        return document.activeElement;
      },
      get documentElement() {
        return html;
      },
      get body() {
        return body;
      },
    };
    const loc = {
      get hash() {
        return p.sub ? '#' + p.sub : '';
      },
      set hash(v) {
        setHash('#' + String(v).replace(/^#/, ''));
        p.hashchange.forEach((fn) => fn.call(window, new Event('hashchange')));
      },
      get search() {
        return location.search;
      },
      get href() {
        return location.href;
      },
      get pathname() {
        return location.pathname;
      },
    };
    const setHash = (url) => {
      if (typeof url !== 'string' || !url.startsWith('#')) return;
      p.sub = url.slice(1);
      if (p.active) syncUrl();
    };
    const hist = { replaceState: (s, t, url) => setHash(url), pushState: (s, t, url) => setHash(url) };
    const addListener = (t, fn, o) => {
      if (t === 'hashchange') p.hashchange.push(fn);
      else if (t === 'scroll') html.addEventListener('scroll', fn, o);
      else if (t === 'resize') {
        p.resize.push(fn);
        window.addEventListener('resize', gate(fn), o);
      } else window.addEventListener(t, gate(fn, /^key/.test(t)), o);
    };
    const win = new Proxy(window, {
      get(target, key) {
        switch (key) {
          case 'document':
            return doc;
          case 'location':
            return loc;
          case 'history':
            return hist;
          case 'scrollY':
          case 'pageYOffset':
            return html.scrollTop;
          case 'innerHeight':
            return html.clientHeight;
          case 'scrollTo':
            return (x, y) => html.scrollTo(typeof x === 'object' ? x : { left: x, top: y });
          case 'addEventListener':
            return addListener;
          case 'removeEventListener':
            return () => {};
          default: {
            const v = target[key];
            return typeof v === 'function' ? v.bind(target) : v;
          }
        }
      },
    });
    return [doc, win, loc, hist];
  };

  // A document's modal dialog (the DADS drawer) opens inside its own tab. The browser's top layer
  // would put it over the showcase's header and tabs, sized to the whole frame. Inside a panel it
  // opens as a non-modal dialog that the transformed panel contains, and keeps a modal's manners: a
  // backdrop (CSS), focus moves in, and Escape or a click outside closes it without reaching the page.
  const showModal = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.showModal = function () {
    if (!this.closest('[data-sc-panel]')) return showModal.call(this);
    this.setAttribute('data-sc-modal', '');
    this.show();
    (this.querySelector('[autofocus]') || this.querySelector('a[href], button, input, select, textarea'))?.focus();
  };
  const openModals = () => [...document.querySelectorAll('[data-sc-panel] dialog[data-sc-modal][open]')];
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !openModals().length) return;
    e.preventDefault();
    e.stopPropagation();
    openModals().forEach((d) => d.close());
  }, true);
  document.addEventListener('click', (e) => {
    openModals().forEach((d) => {
      if (!(e.target instanceof Node) || d.contains(e.target)) return;
      d.close();
      if (d.closest('[data-sc-panel]').contains(e.target)) {
        e.preventDefault();
        e.stopPropagation();
      }
    });
  }, true);

  window.__scPanels = panels;
  window.__scSyncUrl = syncUrl;
  window.__scById = byId;
  window.__scInitial = /^\\d+$/.test(first) ? 'slides' : first;
})();
`;

const FRAME_JS = `
(() => {
  const panels = window.__scPanels;
  const tabs = Array.from(document.querySelectorAll('.sc-tab'));
  const switches = Array.from(document.querySelectorAll('[data-sc-skill-link]'));
  const shell = document.querySelector('.sc-shell');
  const chrome = document.querySelector('.sc-chrome');

  const measure = () => {
    const stage = document.querySelector('.sc-stage');
    shell.style.setProperty('--sc-stage-h', stage.clientHeight + 'px');
  };
  new ResizeObserver(measure).observe(chrome);
  window.addEventListener('resize', measure);
  measure();

  const select = (id, focus) => {
    const p = panels.get(id) || panels.get(tabs[0].dataset.scTab);
    tabs.forEach((tab) => {
      const on = tab.dataset.scTab === p.id;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      if (on) {
        if (focus) tab.focus();
        tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    });
    panels.forEach((q) => {
      q.active = q === p;
      q.section.hidden = !q.active;
    });
    p.resize.forEach((fn) => fn.call(window, new Event('resize')));
    p.html.dispatchEvent(new Event('scroll'));
    window.__scSyncUrl();
    const tail = location.hash;
    switches.forEach((a) => {
      a.href = a.dataset.scSkillLink + tail;
    });
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab.dataset.scTab, false));
    tab.addEventListener('keydown', (e) => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      select(tabs[(to + tabs.length) % tabs.length].dataset.scTab, true);
    });
  });

  // In-page links (tables of contents) scroll inside their own panel.
  document.addEventListener('click', (e) => {
    const a = e.target instanceof Element && e.target.closest('[data-sc-panel] a[href^="#"]');
    if (!a || e.defaultPrevented) return;
    const p = panels.get(a.closest('[data-sc-panel]').dataset.scPanel);
    const id = decodeURIComponent(a.getAttribute('href').slice(1));
    const target = window.__scById(p.html, p.prefix + id) || window.__scById(p.html, id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ block: 'start' });
    p.sub = id.startsWith(p.prefix) ? id.slice(p.prefix.length) : id;
    window.__scSyncUrl();
    p.hashchange.forEach((fn) => fn.call(window, new Event('hashchange')));
  });

  window.addEventListener('hashchange', () => {
    const [id, ...rest] = location.hash.slice(1).split('/');
    const p = panels.get(id);
    if (!p) return;
    // Show the tab first: showing it refits a deck, which writes the deck's current slide back.
    select(id, false);
    p.sub = rest.join('/');
    p.hashchange.forEach((fn) => fn.call(window, new Event('hashchange')));
    window.__scSyncUrl();
  });

  const dialog = document.querySelector('.sc-dialog');
  document.querySelector('.sc-use').addEventListener('click', () => dialog.showModal());
  dialog.querySelector('.sc-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.querySelectorAll('[data-sc-copy]').forEach((button) => {
    button.addEventListener('click', async () => {
      const text = document.getElementById(button.getAttribute('data-sc-copy')).textContent;
      try {
        await navigator.clipboard.writeText(text);
        button.textContent = 'コピーしました';
      } catch {
        button.textContent = 'コピーできませんでした';
      }
      setTimeout(() => {
        button.textContent = 'コピー';
      }, 2000);
    });
  });

  select(panels.has(window.__scInitial) ? window.__scInitial : tabs[0].dataset.scTab, false);
})();
`;

function chromeHtml(skill) {
  const others = SKILLS.map((s) => {
    if (s.id === skill.id) return `<span aria-current="page">${escapeHtml(s.name)}</span>`;
    const url = LINKS[s.id];
    return url ? `<a href="${escapeHtml(url)}" data-sc-skill-link="${escapeHtml(url)}">${escapeHtml(s.name)}</a>` : '';
  }).join('');
  const tabs = DOCS.map(
    (d, i) =>
      `<button type="button" role="tab" class="sc-tab" id="sc-tab-${d.id}" data-sc-tab="${d.id}" aria-controls="sc-panel-${d.id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${d.label}</button>`,
  ).join('');
  const install = `npx skills add artifactshare/skills@${skill.id}`;
  return `<header class="sc-chrome">
  <div class="sc-bar">
    <div class="sc-id">
      <a class="sc-eyebrow" href="${SITE_URL}" target="_blank" rel="noopener">Artifact Share 公式スキル</a>
      <h1 class="sc-title">${escapeHtml(skill.title)}</h1>
      <p class="sc-note">同じ 7 つの文書を、スキルごとに AI が作り分けた作例です</p>
    </div>
    <div class="sc-actions">
      <nav class="sc-switch" aria-label="ほかのスキルの作例">${others}</nav>
      <button type="button" class="sc-use" aria-haspopup="dialog">このスキルを使う</button>
    </div>
  </div>
  <div class="sc-tabs" role="tablist" aria-label="文書の種類">${tabs}</div>
</header>
<dialog class="sc-dialog" aria-labelledby="sc-dialog-title">
  <div class="sc-dialog-head">
    <h2 id="sc-dialog-title">${escapeHtml(skill.title)} を使う</h2>
    <button type="button" class="sc-close" aria-label="閉じる">×</button>
  </div>
  <div class="sc-dialog-body">
    <p>このスキルを使うと、AI が作る文書やダッシュボード、スライドが、ここに並んだ作例と同じ見た目になります。</p>
    <section class="sc-way">
      <h3>Artifact Share で使う</h3>
      <p>設定の「自分の既定スキル」で ${escapeHtml(skill.title)} を選ぶと、Artifact Share に共有する文書を AI がこのスキルで作ります。</p>
      <p><a class="sc-link-button" href="${SETTINGS_URL}" target="_blank" rel="noopener">設定を開く</a></p>
    </section>
    <section class="sc-way">
      <h3>手元の AI エージェントで使う</h3>
      <p>Claude Code や Codex などに、次のコマンドで入れられます。</p>
      <div class="sc-cmd"><code id="sc-install">${escapeHtml(install)}</code><button type="button" class="sc-copy" data-sc-copy="sc-install">コピー</button></div>
    </section>
    <section class="sc-way">
      <p><a href="https://github.com/artifactshare/skills/tree/main/skills/${skill.id}" target="_blank" rel="noopener">GitHub でスキルの中身を見る</a></p>
    </section>
  </div>
</dialog>`;
}

function buildShowcase(skill) {
  const samples = DOCS.map((d) => ({ ...d, sample: readSample(skill.id, d.id) }));

  // ids used by more than one document get the document's prefix
  const owners = new Map();
  for (const { id, sample } of samples) {
    for (const m of sample.content.matchAll(/\sid="([^"]+)"/g)) owners.set(m[1], new Set([...(owners.get(m[1]) ?? []), id]));
  }
  const shared = new Set([...owners].filter(([, set]) => set.size > 1).map(([key]) => key));

  const hoisted = new Set();
  const links = new Set();
  const styles = [];
  const panels = [];
  const scripts = [];
  for (const { id, sample } of samples) {
    const ids = new Map([...shared].filter((x) => owners.get(x).has(id)).map((x) => [x, `${id}--${x}`]));
    for (const link of sample.links) links.add(link);
    for (const css of sample.styles) {
      const { hoisted: h, scoped } = scopeCss(css, id, ids);
      h.forEach((x) => hoisted.add(x));
      styles.push(scoped);
    }
    panels.push(
      `<section data-sc-panel="${id}" id="sc-panel-${id}" role="tabpanel" aria-labelledby="sc-tab-${id}" hidden>` +
        `<div${htmlAttrString(sample.htmlAttrs, 'sc-html')}>` +
        `<div${htmlAttrString(sample.bodyAttrs, 'sc-body')}>${renameIds(sample.content, ids)}</div></div></section>`,
    );
    for (const js of sample.scripts) {
      if (/<\/script/i.test(js)) throw new Error('build-showcases: script contains </script');
      scripts.push(`<script>\n((document, window, location, history) => {\n${js}\n})(...window.__scEnv(${JSON.stringify(id)}));\n</script>`);
    }
  }

  const description = `${skill.title} スキルで AI が作った、報告書・提案書・議事録・手引き・ダッシュボード・スライド・業務画面の作例。${skill.blurb}です。`;
  return `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light" />
<title>${escapeHtml(skill.title)} の作例 | Artifact Share 公式スキル</title>
<meta name="description" content="${escapeHtml(description)}" />
<meta property="og:title" content="${escapeHtml(skill.title)} の作例 | Artifact Share 公式スキル" />
<meta property="og:description" content="${escapeHtml(description)}" />
${[...links].join('\n')}
<style>${FRAME_CSS}</style>
<style>${[...hoisted].join('\n')}</style>
${styles.map((s) => `<style>${s}</style>`).join('\n')}
</head>
<body>
<div class="sc-shell">
${chromeHtml(skill)}
<div class="sc-stage">
${panels.join('\n')}
</div>
</div>
<script>${FRAME_ENV_JS}</script>
${scripts.join('\n')}
<script>${FRAME_JS}</script>
</body>
</html>
`;
}

export function buildShowcases() {
  for (const skill of SKILLS) {
    const dir = path.join(outDir, skill.id);
    fs.mkdirSync(dir, { recursive: true });
    const html = buildShowcase(skill);
    fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
    console.log(`Showcase (${skill.id}) -> ${path.relative(rootDir, path.join(dir, 'index.html'))}: ${(Buffer.byteLength(html) / 1024).toFixed(1)} KB`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) buildShowcases();
