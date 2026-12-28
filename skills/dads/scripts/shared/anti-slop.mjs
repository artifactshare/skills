/**
 * Anti-slop checks every design-system skill shares (src/shared/, copied into each skill's
 * scripts/shared/): decoration that no design system here uses, status by color alone, kickers
 * (eyebrow labels), emoji icons, tables without headers, the page title, unknown classes and icon sizes.
 * Rules about corners, shadows and borders differ by design system and stay in each skill.
 */

import { textOf, usedClasses } from './html.mjs';
import { isJapanese } from './i18n.mjs';

/** The author's CSS: inline style attributes, <style> blocks, and the behavior script. */
export function authorCss(body, script = '') {
  const inline = [...body.matchAll(/\sstyle\s*=\s*"([^"]*)"/gi)].map((m) => m[1]);
  const blocks = [...body.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);
  return { inline, blocks, css: [...inline, ...blocks, script].join('\n') };
}

/** The blur radius of each shadow in a box-shadow value ("x y blur …"; a bare 0 counts as a length). */
export function shadowBlurs(value) {
  return value.split(/,(?![^(]*\))/).map((shadow) => shadow.trim().split(/\s+/).filter((t) => /^-?\d*\.?\d+(px)?$/.test(t)).map(Number.parseFloat)[2] ?? 0);
}

/**
 * ds: { name, tokens (e.g. "--cds-* tokens"), icon (e.g. 'a Carbon icon (<svg data-icon="…">)'),
 *       palette (where chart colors come from), prefixes (RegExp of the skill's class prefixes),
 *       components (where the classes are documented), iconSizes (Set of allowed widths),
 *       kpiDelta (class of a KPI change line) and arrow (example icon markup), both left out when
 *       changes carry a text sign instead of an icon }
 */
export function commonSlop(body, { type, script = '', known, ds, lang = 'ja' }) {
  const out = [];
  const { inline, blocks, css } = authorCss(body, script);
  if (/(?:linear|radial|conic)-gradient\s*\(/i.test(css)) out.push(`gradient: ${ds.name} surfaces are flat. Use ${ds.surfaces}`);
  if (/text-shadow\s*:/i.test(css)) out.push(`text-shadow: ${ds.name} type has no shadows`);
  if (/#[0-9a-f]{3,8}\b|\b(?:rgb|hsl)a?\s*\(/i.test(inline.join(' ') + blocks.join(' '))) {
    out.push(`hardcoded color: use ${ds.tokens} for UI color; chart series take their color from ${ds.palette}`);
  }
  if (/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(body)) out.push(`emoji: use ${ds.icon} instead`);
  // A kicker is a short label right above a heading. In a Japanese document an English one stands
  // out; in any other language, any label above the page title (h1) is one.
  for (const m of body.matchAll(/<(p|span|div|small)\b[^>]*>([^<]{2,40})<\/\1>\s*<(h[1-3])\b/gi)) {
    const text = m[2].trim();
    if (isJapanese(lang)) {
      if (/^[\x20-\x7e]+$/.test(text) && /[A-Za-z]{2}/.test(text)) out.push(`English kicker "${text}" above a heading: write the heading in Japanese and drop the kicker`);
    } else if (m[3].toLowerCase() === 'h1') {
      out.push(`kicker "${text}" above the page title: drop the label and let the h1 speak`);
    }
  }
  const delta = ds.kpiDelta && new RegExp(`<p\\b[^>]*class="[^"]*\\b${ds.kpiDelta}\\b[^"]*"[^>]*>([\\s\\S]*?)<\\/p>`, 'gi');
  for (const m of delta ? body.matchAll(delta) : []) {
    if (!/data-icon=/.test(m[1])) out.push(`KPI change "${textOf(m[1])}" has no arrow icon: add ${ds.arrow}`);
  }
  for (const m of body.matchAll(/<table\b[\s\S]*?<\/table>/gi)) {
    if (!/<thead\b/i.test(m[0])) out.push(`table without <thead>: "${textOf(m[0]).slice(0, 30)}…" needs a header row of <th>`);
  }
  if (type !== 'slides') {
    const h1 = (body.match(/<h1\b/gi) ?? []).length;
    const screens = (body.match(/<[^>]*\sdata-screen="/gi) ?? []).length;
    if (screens > 1) {
      if (h1 !== screens) out.push(`${h1} <h1> elements for ${screens} screens: each data-screen has exactly one title`);
    } else if (h1 !== 1) out.push(`${h1} <h1> elements: a ${type} has exactly one page title`);
  }
  const unknown = [...usedClasses(body)].filter((name) => ds.prefixes.test(name) && !known.has(name));
  if (unknown.length) out.push(`unknown class: ${unknown.join(', ')} (${ds.components})`);
  for (const m of body.matchAll(/<svg\b[^>]*\bdata-icon="[^"]*"[^>]*>/g)) {
    const size = m[0].match(/\swidth="([^"]+)"/)?.[1];
    if (!size || !ds.iconSizes.has(size)) out.push(`icon ${m[0].slice(0, 60)}… needs width=${[...ds.iconSizes].map((s) => `"${s}"`).join(' | ')}`);
  }
  return out;
}
