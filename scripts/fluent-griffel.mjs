/**
 * Translate Fluent UI React v9 style hooks (Griffel makeStyles / makeResetStyles objects, MIT) into
 * plain CSS on class names, for scripts/sync-fluent.mjs. Development tool only; not shipped.
 *
 * Each *.styles.raw.js file of a downloaded @fluentui/react-* package is evaluated in an isolated
 * vm context. Its imports resolve only to other raw style files, to @fluentui/tokens (for `tokens`
 * and `typographyStyles`), to @fluentui/react-tabster's focus helpers, or to inert stubs, so the
 * style objects come out exactly as the component would hand them to Griffel. They are then
 * serialized the way Griffel does (nested selectors with &, pseudo-classes, @media, keyframes),
 * on the selectors a component spec (scripts/fluent-components.mjs) assigns to each style block.
 *
 * Differences from Griffel at runtime, all deliberate for a static page:
 *   - [data-fui-focus-visible] (set by Tabster on keyboard focus) becomes :focus-visible, and
 *     [data-fui-focus-within]:focus-within becomes :focus-within:has(:focus-visible).
 *   - shorthands.* return the CSS shorthand rather than Griffel's longhands (same computed values).
 *   - No right-to-left flipping; the pages are Japanese, left to right.
 */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

// ---- sandboxed module loading -------------------------------------------------------------------

const inert = new Proxy(function inertStub() {}, {
  get: (_, key) => (key === Symbol.toPrimitive ? () => '' : key === 'then' ? undefined : inert),
  apply: () => inert,
  construct: () => inert,
});

const shorthands = {
  border: (...a) => ({ border: a.join(' ') }),
  borderTop: (...a) => ({ borderTop: a.join(' ') }),
  borderRight: (...a) => ({ borderRight: a.join(' ') }),
  borderBottom: (...a) => ({ borderBottom: a.join(' ') }),
  borderLeft: (...a) => ({ borderLeft: a.join(' ') }),
  borderColor: (...a) => ({ borderColor: a.join(' ') }),
  borderStyle: (...a) => ({ borderStyle: a.join(' ') }),
  borderWidth: (...a) => ({ borderWidth: a.join(' ') }),
  borderRadius: (...a) => ({ borderRadius: a.join(' ') }),
  padding: (...a) => ({ padding: a.join(' ') }),
  margin: (...a) => ({ margin: a.join(' ') }),
  marginBlock: (...a) => ({ marginBlock: a.join(' ') }),
  marginInline: (...a) => ({ marginInline: a.join(' ') }),
  paddingBlock: (...a) => ({ paddingBlock: a.join(' ') }),
  paddingInline: (...a) => ({ paddingInline: a.join(' ') }),
  gap: (...a) => ({ gap: a.join(' ') }),
  overflow: (...a) => ({ overflow: a.join(' ') }),
  inset: (...a) => ({ inset: a.join(' ') }),
  outline: (...a) => ({ outline: a.join(' ') }),
  flex: (...a) => ({ flex: a.join(' ') }),
  gridArea: (...a) => ({ gridArea: a.join(' / ') }),
  gridTemplate: (...a) => ({ gridTemplate: a.join(' / ') }),
  textDecoration: (...a) => ({ textDecoration: a.join(' ') }),
  transition: (...a) => ({ transition: Array.isArray(a[0]) ? a.map((t) => t.join(' ')).join(', ') : a.join(' ') }),
};

function toScript(code) {
  const exported = [];
  let out = code.replace(/^\s*['"]use client['"];?/m, '');
  out = out.replace(/import\s*\{([^}]*)\}\s*from\s*["']([^"']+)["'];?/g, (_, names, spec) => `const {${names.replace(/\s+as\s+/g, ': ')}} = __import(${JSON.stringify(spec)});`);
  out = out.replace(/import\s*\*\s*as\s+(\w+)\s+from\s*["']([^"']+)["'];?/g, (_, name, spec) => `const ${name} = __import(${JSON.stringify(spec)});`);
  out = out.replace(/import\s+(\w+)\s*,?\s*(?:\{([^}]*)\})?\s*from\s*["']([^"']+)["'];?/g, (_, def, names, spec) =>
    `const ${def} = __import(${JSON.stringify(spec)}).default;${names ? `const {${names.replace(/\s+as\s+/g, ': ')}} = __import(${JSON.stringify(spec)});` : ''}`,
  );
  out = out.replace(/import\s*["'][^"']+["'];?/g, '');
  out = out.replace(/export\s*\{([^}]*)\}\s*from\s*["']([^"']+)["'];?/g, (_, names, spec) => {
    const pairs = names.split(',').map((n) => n.trim()).filter(Boolean).map((n) => n.split(/\s+as\s+/));
    return pairs.map(([from, to = from]) => `__exports[${JSON.stringify(to)}] = __import(${JSON.stringify(spec)})[${JSON.stringify(from)}];`).join('');
  });
  out = out.replace(/export\s*\*\s*from\s*["']([^"']+)["'];?/g, (_, spec) => `Object.assign(__exports, __import(${JSON.stringify(spec)}));`);
  out = out.replace(/export\s*\{([^}]*)\};?/g, (_, names) =>
    names.split(',').map((n) => n.trim()).filter(Boolean).map((n) => n.split(/\s+as\s+/)).map(([from, to = from]) => `__late.push([${JSON.stringify(to)}, () => ${from}]);`).join(''),
  );
  out = out.replace(/export\s+(const|let|var|function|class)\s+(\w+)/g, (_, kind, name) => {
    exported.push(name);
    return `${kind} ${name}`;
  });
  // Every top-level const and function, exported or not: the spec names private hooks such as useRootStyles.
  for (const m of out.matchAll(/^(?:.*\*\/\s*)?(?:const|function)\s+(\w+)/gm)) exported.push(m[1]);
  const assigns = [...new Set(exported)].map((name) => `try { __exports[${JSON.stringify(name)}] = ${name}; } catch {}`).join('\n');
  return `(function (__import, __exports, __late) {\n${out}\n${assigns}\nfor (const [k, f] of __late) __exports[k] = f();\n})`;
}

/**
 * A loader over a folder of extracted @fluentui packages (`<root>/<package-short-name>/lib/...`).
 * Returns load(file) → the module's exports, top-level consts included.
 */
export function createLoader(root) {
  const cache = new Map();
  const context = vm.createContext({});
  const registry = new WeakMap();

  const griffel = {
    makeStyles: (styles) => {
      const hook = () => Object.fromEntries(Object.keys(styles).map((key) => [key, key]));
      registry.set(hook, { styles });
      return hook;
    },
    makeResetStyles: (styles) => {
      const hook = () => 'reset';
      registry.set(hook, { reset: styles });
      return hook;
    },
    makeStaticStyles: () => () => {},
    mergeClasses: (...names) => names.filter(Boolean).join(' '),
    shorthands,
  };

  const pkgDir = (short) => path.join(root, short);
  let tokensModule;
  const tokensPkg = () => {
    if (!tokensModule) {
      tokensModule = {
        tokens: load(path.join(pkgDir('tokens'), 'lib', 'tokens.js')).tokens,
        typographyStyles: load(path.join(pkgDir('tokens'), 'lib', 'global', 'typographyStyles.js')).typographyStyles,
      };
    }
    return tokensModule;
  };

  function packageStyles(short) {
    const dir = path.join(pkgDir(short), 'lib');
    if (!fs.existsSync(dir)) return inert;
    const out = {};
    for (const file of fs.readdirSync(dir, { recursive: true })) {
      if (String(file).endsWith('.styles.raw.js')) Object.assign(out, load(path.join(dir, file)));
    }
    return out;
  }

  function resolve(spec, from) {
    if (spec === '@griffel/react' || spec === '@griffel/core') return griffel;
    if (spec === '@fluentui/react-theme' || spec === '@fluentui/tokens') return tokensPkg();
    if (spec === '@fluentui/react-tabster') {
      const focus = path.join(pkgDir('react-tabster'), 'lib', 'focus');
      return {
        ...load(path.join(focus, 'createCustomFocusIndicatorStyle.js')),
        ...load(path.join(focus, 'createFocusOutlineStyle.js')),
        ...load(path.join(focus, 'constants.js')),
      };
    }
    if (spec === '@fluentui/react-icons') return { iconFilledClassName: 'fui-Icon-filled', iconRegularClassName: 'fui-Icon-regular' };
    const pkg = spec.match(/^@fluentui\/(react-[\w-]+)$/);
    if (pkg) return packageStyles(pkg[1]);
    if (spec.startsWith('.')) {
      let file = path.resolve(path.dirname(from), spec);
      const raw = file.replace(/\.styles\.js$/, '.styles.raw.js');
      if (fs.existsSync(raw)) file = raw;
      if (!fs.existsSync(file) && fs.existsSync(`${file}.js`)) file = `${file}.js`;
      if (!fs.existsSync(file)) return inert;
      try {
        return load(file);
      } catch {
        return inert;
      }
    }
    return inert;
  }

  function load(file) {
    if (cache.has(file)) return cache.get(file);
    const exportsObj = {};
    cache.set(file, exportsObj);
    const fn = vm.runInContext(toScript(fs.readFileSync(file, 'utf8')), context, { filename: file });
    fn((spec) => resolve(spec, file), exportsObj, []);
    return exportsObj;
  }

  /** The style object behind `hookName` (makeResetStyles) or `hookName.key` (makeStyles) in a module. */
  function block(mod, ref) {
    const [hookName, key] = ref.split('.');
    const hook = mod[hookName];
    const entry = hook && registry.get(hook);
    if (!entry) throw new Error(`no makeStyles/makeResetStyles hook "${hookName}"`);
    if (key === undefined) {
      if (!entry.reset) throw new Error(`"${hookName}" is makeStyles; name a key`);
      return entry.reset;
    }
    if (!entry.styles || !(key in entry.styles)) throw new Error(`"${hookName}" has no style "${key}"`);
    return entry.styles[key];
  }

  return { load, block };
}

// ---- Griffel object → CSS -----------------------------------------------------------------------

const AT_RULE = /^@(media|supports|container|layer)\b/;

function hyphenate(prop) {
  if (prop.startsWith('--')) return prop;
  return prop.replace(/^(Webkit|Moz|ms)(?=[A-Z])/, (m) => `-${m.toLowerCase()}`).replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

function splitSelector(text) {
  const parts = [];
  let depth = 0;
  let last = 0;
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === '(' || text[i] === '[') depth += 1;
    else if (text[i] === ')' || text[i] === ']') depth -= 1;
    else if (text[i] === ',' && depth === 0) {
      parts.push(text.slice(last, i).trim());
      last = i + 1;
    }
  }
  parts.push(text.slice(last).trim());
  return parts.filter(Boolean);
}

function nest(parents, key) {
  const out = [];
  for (const parent of parents) {
    for (const part of splitSelector(key)) {
      if (part.includes('&')) out.push(part.replaceAll('&', parent));
      else if (part.startsWith(':')) out.push(parent + part);
      else out.push(`${parent} ${part}`);
    }
  }
  return out;
}

function staticFocus(selector) {
  return selector
    .replaceAll('[data-fui-focus-within]:focus-within', ':focus-within:has(:focus-visible)')
    .replaceAll('[data-fui-focus-visible]', ':focus-visible');
}

/**
 * Serialize one Griffel style object on `selectors`. Returns { rules, keyframes } where a rule is
 * { selectors, at: [...at-rule preludes], decls: [[prop, value]] } in Griffel's nesting order.
 */
export function serializeStyle(selectors, style, { keyframeName }) {
  const rules = [];
  const keyframes = [];
  const walk = (sels, obj, at) => {
    const decls = [];
    const nested = [];
    for (const [key, value] of Object.entries(obj)) {
      if (value === undefined || value === null) continue;
      if (key === 'animationName' && typeof value === 'object') {
        const frames = Array.isArray(value) ? value : [value];
        const names = frames.map((frame) => {
          const name = keyframeName();
          const body = Object.entries(frame)
            .map(([step, props]) => `${step}{${Object.entries(props).map(([p, v]) => `${hyphenate(p)}:${v}`).join(';')}}`)
            .join('');
          keyframes.push(`@keyframes ${name}{${body}}`);
          return name;
        });
        decls.push(['animation-name', names.join(', ')]);
      } else if (typeof value === 'object' && !Array.isArray(value)) {
        nested.push([key, value]);
      } else if (Array.isArray(value)) {
        for (const v of value) decls.push([hyphenate(key), v]);
      } else {
        decls.push([hyphenate(key), String(value).replace(/\s+/g, ' ').trim()]);
      }
    }
    if (decls.length) rules.push({ selectors: sels.map(staticFocus), at, decls });
    for (const [key, value] of nested) {
      if (AT_RULE.test(key)) walk(sels, value, [...at, key]);
      else walk(nest(sels, key), value, at);
    }
  };
  walk(selectors, style, []);
  return { rules, keyframes };
}

export function rulesToCss(rules) {
  return rules
    .map(({ selectors, at, decls }) => {
      const body = `${selectors.join(',')}{${decls.map(([p, v]) => `${p}:${v}`).join(';')}}`;
      return at.reduceRight((inner, prelude) => `${prelude}{${inner}}`, body);
    })
    .join('\n');
}

// ---- component specs → CSS ----------------------------------------------------------------------

const RULE = /^([\w-]+)(?:\s*\[([^\]]*)\])?\s*:\s*(\S+)$/;

/**
 * spec: { name, pkg, file, root, slots, axes, flags, rules }
 *   axes:  { axis: [default, other…] }   → class `<root>--<value>` (the default needs no class)
 *   flags: { flag: selector fragment on the root, e.g. ':has(> .fui-Button__icon)' or '.fui-Button--icon-only' }
 *   rules: in the hook's mergeClasses order, 'element [cond …]: hook.key'; '{axis}' in the key
 *          repeats the rule for each value of that axis. A cond is axis=value, axis=a|b, flag,
 *          or any of these negated with !.
 */
export function translateComponent(spec, loader, versions) {
  const file = path.join(spec.pkg, 'lib', 'components', `${spec.file}.styles.raw.js`);
  const mod = loader.load(path.join(loader.root, file));
  const variantClass = (value) => `${spec.root}--${String(value)}`;
  // Every selector gets the specificity of one class (plus the style object's own pseudo-classes):
  // variants and flags go inside :where(), so later rules override earlier ones exactly as
  // mergeClasses does in Griffel, where every atomic class weighs the same.
  const valueQualifier = (name, value) => {
    const values = spec.axes?.[name];
    if (!values || !values.includes(value)) throw new Error(`${spec.name}: unknown ${name}=${value}`);
    if (value !== values[0]) return `.${variantClass(value)}`;
    return `:not(${values.slice(1).map((v) => `.${variantClass(v)}`).join(',')})`;
  };
  const qualifier = (cond) => {
    const negate = cond.startsWith('!');
    const [name, value] = (negate ? cond.slice(1) : cond).split('=');
    if (value !== undefined) {
      const options = value.split('|');
      const q = options.length === 1 ? valueQualifier(name, value) : `:is(${options.map((v) => valueQualifier(name, v)).join(',')})`;
      return negate ? `:not(${q})` : q;
    }
    const fragment = spec.flags?.[name];
    if (fragment === undefined) throw new Error(`${spec.name}: unknown flag ${name}`);
    return negate ? `:not(${fragment})` : fragment;
  };
  const selectorFor = (el, conds) => {
    const target = el === 'root' ? spec.root : spec.slots?.[el];
    if (!target) throw new Error(`${spec.name}: unknown element ${el}`);
    if (!conds.length) return `.${target}`;
    const quals = conds.map(qualifier).join('');
    return el === 'root' ? `.${spec.root}:where(${quals})` : `:where(.${spec.root}${quals}) .${target}`;
  };
  let frames = 0;
  const keyframeName = () => `${spec.root}-${(frames += 1)}`;
  const parts = [];
  for (const line of spec.rules) {
    const m = line.match(RULE);
    if (!m) throw new Error(`${spec.name}: cannot read rule "${line}"`);
    const [, el, condText = '', ref] = m;
    const conds = condText.split(/\s+/).filter(Boolean);
    // '{axis}' repeats the rule per value of the axis (key = value); '{axis:k1,k2,…}' names the key
    // for each value in axis order. Several placeholders expand to every combination.
    let expansions = [{ ref, conds }];
    for (const [placeholder, axis, keyList] of ref.matchAll(/\{(\w+)(?::([^}]*))?\}/g)) {
      const values = spec.axes?.[axis];
      if (!values) throw new Error(`${spec.name}: unknown axis ${axis}`);
      const keys = keyList ? keyList.split(',') : values;
      if (keys.length !== values.length) throw new Error(`${spec.name}: ${placeholder} needs ${values.length} keys`);
      expansions = expansions.flatMap((x) => values.map((value, i) => ({ ref: x.ref.replace(placeholder, keys[i]), conds: [...x.conds, `${axis}=${value}`] })));
    }
    const expanded = expansions.length > 1 || ref.includes('{');
    for (const x of expansions) {
      const [hookName, key] = x.ref.split('.');
      if (expanded && key !== undefined && (key === '' || !(key in (loader.styleKeys(mod, hookName) ?? {})))) continue;
      const style = loader.block(mod, x.ref);
      const { rules, keyframes } = serializeStyle([selectorFor(el, x.conds)], style, { keyframeName });
      if (rules.length) parts.push(rulesToCss(rules));
      parts.push(...keyframes);
    }
  }
  const version = versions[spec.pkg];
  return `/* ${spec.name}: @fluentui/${spec.pkg}@${version} lib/components/${spec.file}.styles.raw.js (MIT) */\n${parts.filter(Boolean).join('\n')}\n`;
}

export function createTranslator(root) {
  const loader = createLoader(root);
  loader.root = root;
  loader.styleKeys = (mod, hookName) => {
    const hook = mod[hookName];
    try {
      return hook ? hook() : undefined;
    } catch {
      return undefined;
    }
  };
  return { loader, translate: (spec, versions) => translateComponent(spec, loader, versions) };
}
