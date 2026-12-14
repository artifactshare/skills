#!/usr/bin/env node
/**
 * Build script-free Web / Cloud AI skill packages (.zip) under dist/web-skills/
 * for gemini.google.com (Skills & Gems), Gemini in Chrome, and Claude.ai.
 *
 * dads-web.zip has:
 *   - SKILL.md at the archive root (uppercase, YAML frontmatter)
 *   - references/*.md containing pre-bundled DADS HTML/CSS/runtime templates
 * carbon-web.zip has:
 *   - SKILL.md at the archive root (from src/carbon/web/SKILL.md)
 *   - references/template-<type>.md: a finished body example and the full HTML shell, both made
 *     by the carbon bundler, so a web AI copies Carbon markup instead of running a script
 *   - references/charts.md, icons.md, components.md and the Carbon LICENSE files
 * fluent-web.zip has the same shape, made by the fluent bundler (light theme), with the Fluent UI
 * LICENSE files.
 * <starter>-web.zip (one per STARTER_SKILLS entry) copies skills/<starter>/ without scripts/.
 * Every .zip has
 *   - ZERO executable scripts (.js/.py/.sh) and ZERO OS metadata (.DS_Store/__MACOSX)
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { STARTER_SKILLS } from './build-skills.mjs';
import { bundle } from '../skills/carbon/scripts/bundle.mjs';
import { expandCharts } from '../skills/carbon/scripts/charts.mjs';
import { parseCss, stylesheetClasses } from '../skills/carbon/scripts/shared/css.mjs';
import { expandIcons } from '../skills/carbon/scripts/markup.mjs';
import { bundle as fluentBundle, themePalette } from '../skills/fluent/scripts/bundle.mjs';
import { expandCharts as fluentCharts } from '../skills/fluent/scripts/charts.mjs';
import { fillSlots as fluentSlots, expandIcons as fluentIcons } from '../skills/fluent/scripts/markup.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'dist', 'web-skills');

const WEB_SKILLS = [
  {
    id: 'dads-doc',
    type: 'doc',
    title: 'DADS ドキュメント（Web AI 版）',
    components: 'accordion,button,notification-banner,table',
    description:
      'デジタル庁デザインシステム（DADS）公式トークン準拠の日本語 HTML ドキュメント（技術検討書・PR レビューガイド・社内規定・議事録）を単一 HTML で生成する。スクリプト不要の Web AI（Gemini / Claude.ai）向け。',
    usage: '技術検討レポート、PR 内容説明、社内ガイドライン、議事録、調査報告書',
    bodyGuide: `\`\`\`html
<main class="dads-doc">
  <header class="dads-doc-header">
    <div class="dads-doc-kicker">
      <span class="dads-badge dads-badge--primary">種別バッジ</span>
    </div>
    <h1>タイトル（40 字以内）</h1>
    <p class="dads-doc-lead">結論と目的を 2〜3 文で要約。</p>
    <dl class="dads-doc-meta">
      <div><dt>作成日</dt><dd>YYYY-MM-DD</dd></div>
      <div><dt>対象</dt><dd>対象読者</dd></div>
    </dl>
  </header>

  <section class="dads-section">
    <h2>1. 結論・サマリ</h2>
    <p>本文...</p>
  </section>
</main>
\`\`\``,
  },
  {
    id: 'dads-kpi-dashboard',
    type: 'dashboard',
    title: 'DADS KPI ダッシュボード（Web AI 版）',
    components: 'button,table',
    description:
      'デジタル庁「ダッシュボードデザインの実践ガイドブック」2026 年版公式 7 色テーマ準拠の KPI ダッシュボードを単一 HTML で生成する。スクリプト不要の Web AI（Gemini / Claude.ai）向け。',
    usage: '月次 KPI 定点モニター、売上・利用状況レポート、施策効果分析ダッシュボード',
    bodyGuide: `\`\`\`html
<main class="dads-dash">
  <header class="dads-dash-header">
    <div><h1>ダッシュボードタイトル</h1></div>
    <div class="dads-dash-meta">
      <span class="dads-badge dads-badge--primary">月次 KPI</span>
      <span>集計期間: YYYY-MM-DD 〜 YYYY-MM-DD</span>
    </div>
  </header>

  <section class="dads-kpi-grid" aria-label="主要指標">
    <article class="dads-kpi-card dads-kpi-card--highlight">
      <span class="dads-kpi-label">最重要 KPI</span>
      <div class="dads-kpi-value">48<span class="dads-kpi-unit">件</span></div>
      <span class="dads-kpi-delta dads-kpi-delta--up">前月比 +12.5% ▲</span>
    </article>
  </section>

  <section class="dads-dash-grid">
    <article class="dads-dash-panel">
      <div class="dads-dash-panel-head"><h2>内訳グラフ</h2></div>
      <!-- 横棒グラフ .dads-bar-row や SVG 折れ線グラフ（原点 0 基準）を配置 -->
    </article>
  </section>
</main>
\`\`\``,
  },
  {
    id: 'dads-slides',
    type: 'slides',
    title: 'DADS プレゼンスライド（Web AI 版）',
    components: 'table',
    description:
      'デジタル庁デザインシステム（DADS）準拠の 16:9 HTML スライド（キーボード操作・スマホ 1 カラム対応・1 枚 1 ページ PDF 印刷対応）を単一 HTML で生成する。スクリプト不要の Web AI（Gemini / Claude.ai）向け。',
    usage: '経営会議・定例 MTG 資料、技術発表スライド、提案書、振り返り資料',
    bodyGuide: `\`\`\`html
<div class="dads-deck" role="region" aria-label="スライド">
  <section class="dads-slide dads-slide--cover is-active">
    <h1>プレゼンタイトル</h1>
    <p class="dads-slide-sub">サブタイトル・日付・発表者</p>
  </section>

  <section class="dads-slide">
    <div class="dads-slide-head"><h2>結論を言い切る見出し</h2></div>
    <div class="dads-slide-body">
      <div class="dads-slide-cols">
        <div class="dads-slide-card"><h3>ポイント 1</h3><p>説明...</p></div>
        <div class="dads-slide-card dads-slide-card--accent"><h3>ポイント 2</h3><p>説明...</p></div>
      </div>
    </div>
    <div class="dads-slide-foot"><span>タイトル</span><span>2</span></div>
  </section>
</div>
<div class="dads-slide-progress-bar"><div class="dads-slide-progress-fill" data-slide-progress></div></div>
<nav class="dads-slide-nav" aria-label="スライド操作">
  <span>← → / Space で移動・ブラウザ印刷でそのまま PDF 化</span>
  <div class="dads-slide-nav-btns">
    <button type="button" data-slide-prev>前へ</button>
    <span data-slide-counter>1 / 2</span>
    <button type="button" data-slide-next>次へ</button>
  </div>
</nav>
\`\`\``,
  },
  {
    id: 'dads-mockup',
    type: 'mockup',
    title: 'DADS 業務 UI モック（Web AI 版）',
    components: 'button,checkbox,form-control-label,input-text,notification-banner,select,table,textarea',
    description:
      'デジタル庁デザインシステム（DADS）公式フォーム・ボタン・テーブル・通知バナー準拠の操作可能な業務 UI モックアップを単一 HTML で生成する。スクリプト不要の Web AI（Gemini / Claude.ai）向け。',
    usage: '申請フォーム、管理画面プロトタイプ、承認ワークフロー UI モック',
    bodyGuide: `\`\`\`html
<div class="dads-mock-shell">
  <header class="dads-mock-topbar">
    <div class="dads-mock-brand">
      <span>アプリ名</span>
      <span class="dads-badge dads-badge--primary">UI モック</span>
    </div>
  </header>
  <main class="dads-mock-main">
    <div class="dads-mock-heading"><h1>画面タイトル</h1></div>
    <div class="dads-mock-card">
      <!-- 公式 .dads-input-text / .dads-select / .dads-checkbox / .dads-button / .dads-table を配置 -->
    </div>
  </main>
</div>
\`\`\``,
  },
];

// Minimal zero-dependency ZIP writer (STORE/DEFLATE, UTF-8 filenames, no OS metadata)
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function createZipBuffer(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const { name, content } of entries) {
    const nameBuf = Buffer.from(name, 'utf8');
    const rawBuf = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
    const compressed = zlib.deflateRawSync(rawBuf, { level: 9 });
    const crc = crc32(rawBuf);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // UTF-8 flag
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt16LE(0, 10); // time
    local.writeUInt16LE(0x5421, 12); // fixed date (deterministic build)
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(rawBuf.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    localParts.push(local, nameBuf, compressed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4); // version made by
    central.writeUInt16LE(20, 6); // version needed
    central.writeUInt16LE(0x0800, 8); // UTF-8 flag
    central.writeUInt16LE(8, 10); // deflate
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0x5421, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(rawBuf.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centralParts.push(central, nameBuf);

    offset += local.length + nameBuf.length + compressed.length;
  }

  const centralBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralBuf, eocd]);
}

function generateHtmlShell(skill) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dads-web-'));
  const bodyFile = path.join(tmpDir, 'body.html');
  const outFile = path.join(tmpDir, 'template.html');
  try {
    fs.writeFileSync(bodyFile, '<!-- CONTENT_HERE -->', 'utf8');
    execFileSync(
      'node',
      [
        path.join(rootDir, 'skills', 'dads', 'scripts', 'bundle.mjs'),
        '--type',
        skill.type,
        '--palette',
        'blue',
        '--title',
        '{{TITLE}}',
        '--components',
        skill.components,
        '--input',
        bodyFile,
        '--output',
        outFile,
      ],
      { stdio: 'pipe' },
    );
    return fs.readFileSync(outFile, 'utf8');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

function buildTemplateMarkdown(skill, htmlShell) {
  return `# ${skill.title} — 公式 DADS 単一 HTML テンプレート

以下の HTML テンプレートの \`<style>\` および \`<script>\` はデジタル庁デザインシステム公式トークン（\`@digital-go-jp/design-tokens@2.1.0\`）および公式コンポーネント CSS から自動生成されたものです。

**出力ルール**:
- \`<style>\` ブロックの内容は省略・改変せず、そのまま出力 HTML の \`<head>\` に含めてください。
- \`data-palette="blue"\` はユーザーの指定に応じて \`blue\` / \`light-blue\` / \`cyan\` / \`green\` / \`orange\` / \`red\` / \`solid-gray\` に変更できます（未指定時は \`blue\`）。
- \`{{TITLE}}\` と \`<!-- CONTENT_HERE -->\` のみをユーザーの依頼内容に合わせて置き換えてください。

## 本文 HTML の基本構造

${skill.bodyGuide}

## 完全 HTML テンプレート

\`\`\`html
${htmlShell.trim()}
\`\`\`
`;
}

function buildSingleSkillMd(skill) {
  return `---
name: ${skill.id}
description: ${skill.description}
license: MIT
compatibility: gemini, gemini-in-chrome, claude-web
---

# ${skill.title}

## 用途
${skill.usage}

## 手順（スクリプト実行不要・Web / クラウド AI 向け）

1. 添付の \`references/dads-template.md\` を読み込む。
2. テンプレート内の \`<style>\` と \`<script>\` を改変・省略せずそのまま使い、\`{{TITLE}}\` と \`<!-- CONTENT_HERE -->\` だけを日本語コンテンツで埋めた **完全な単一 HTML ファイル** を生成する。
3. Gemini の Canvas や Claude の Artifacts が使える場合は、そのままプレビュー可能な単一 HTML として出力する。

## デザイン・品質ルール（厳守）
- **公式 7 色パレット**: \`<html lang="ja" data-palette="...">\` に \`blue\`（既定）/ \`light-blue\` / \`cyan\` / \`green\` / \`orange\` / \`red\` / \`solid-gray\` を指定する。
- **AI スロップ禁止**: 装飾目的のグラデーション（\`linear-gradient\`）、紫系ネオン配色、見出し上の装飾キッカー、角丸カードへの太い片側ボーダー（\`border-left: 8px\` 等）は使わない。
- **アクセシビリティ**: コントラスト比 4.5:1 以上、表には \`<thead>\` / \`<th>\`、数値には半角数字を使う。
`;
}

function buildAllInOneSkillMd() {
  return `---
name: dads
description: デジタル庁デザインシステム（DADS）の公開 MIT アセットを使い、単一 HTML（ドキュメント・KPI ダッシュボード・16:9 スライド・業務 UI モック）を生成する独立サードパーティ製スキル（Web / クラウド AI 版）。
license: MIT
compatibility: gemini, gemini-in-chrome, claude-web
---

# dads — DADS ベース単一 HTML 生成スキル（Web / クラウド AI 版）

> Independent third-party skill maintained by Artifact Share (not affiliated with or endorsed by Japan's Digital Agency). Uses public MIT-licensed design tokens and component CSS from \`digital-go-jp\`.
> 本スキルは Artifact Share が公開する独立したサードパーティ製スキルです（デジタル庁の公式提供物ではありません）。

1 つのスキルで 4 種類の単一 HTML 資料を生成できます。ユーザーの引数（\`doc\` / \`dashboard\` / \`slides\` / \`mockup\`）または依頼内容に合わせて、対応するテンプレートを \`references/\` から 1 つ選んでください。

| 用途 | 依頼内容の例 | 使用するテンプレート |
|---|---|---|
| \`doc\` | 技術検討書、PR レビューガイド、社内ルール、議事録、報告書 | \`references/template-doc.md\` |
| \`dashboard\` | KPI ダッシュボード、月次レポート、数値モニター、グラフ分析 | \`references/template-dashboard.md\` |
| \`slides\` | 発表スライド、社内 MTG 資料、提案スライド（16:9・PDF 印刷対応） | \`references/template-slides.md\` |
| \`mockup\` | 申請フォーム、管理画面、動く業務 UI モックアップ | \`references/template-mockup.md\` |

## 生成手順
1. 上表から該当する \`references/template-*.md\` を 1 つ読み込む。
2. テンプレート内の \`<style>\` と \`<script>\` を改変・省略せずそのまま使い、\`{{TITLE}}\` と \`<!-- CONTENT_HERE -->\` だけを日本語コンテンツで埋めた **完全な単一 HTML ファイル** を生成する。
3. Gemini の Canvas や Claude の Artifacts が使える場合は、そのままプレビュー可能な単一 HTML として出力する。

## デザイン・品質ルール（厳守）
- **7 色パレット**: \`<html lang="ja" data-palette="...">\` に \`blue\`（既定）/ \`light-blue\` / \`cyan\` / \`green\` / \`orange\` / \`red\` / \`solid-gray\` を指定する。
- **AI スロップ禁止**: 装飾目的のグラデーション（\`linear-gradient\`）、紫系ネオン配色、見出し上の装飾キッカー、角丸カードへの太い片側ボーダーは使わない。
- **日本語の読みやすさ**: 見出しは結論ベースで簡潔にし、数値・比較は表やグラフで整理する。
`;
}

function main() {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const allInOneEntries = [{ name: 'SKILL.md', content: buildAllInOneSkillMd() }];

  for (const skill of WEB_SKILLS) {
    const htmlShell = generateHtmlShell(skill);
    const templateMd = buildTemplateMarkdown(skill, htmlShell);
    allInOneEntries.push({
      name: `references/template-${skill.type}.md`,
      content: templateMd,
    });
  }

  writeZip('dads-web.zip', allInOneEntries);
  writeZip('carbon-web.zip', carbonWebEntries());
  writeZip('fluent-web.zip', fluentWebEntries());

  for (const name of STARTER_SKILLS) {
    writeZip(`${name}-web.zip`, starterEntries(name));
  }
}

// ---- carbon-web.zip -------------------------------------------------------------------------

const carbonSrc = path.join(rootDir, 'src', 'carbon');
const carbonSkill = path.join(rootDir, 'skills', 'carbon');

const CARBON_WEB_TYPES = [
  {
    type: 'doc',
    title: '報告書・提案書・議事録・社内ガイド',
    charts: true,
    components: ['Link', 'List', 'Tag', 'Tile', 'Inline notification', 'Icon indicator', 'Accordion', 'Data table', 'Progress indicator', 'Structured list'],
    rules: [
      '`h1` は 1 つ。章は `section.cj-section > h2`、節は `h3`。章が 2 つ以上なら、例のとおり目次（`nav.cj-toc` と、見出しの下の Accordion の目次）を書き、各 `h2` に `id` を付ける。',
      'リスト、表、目次、グリッドの列のクラスは例のとおりに書く。表は `div.cds--data-table-content` で包み、見出しが 1 行で 3 列以上の表には `data-stack` と各セルの `data-label` を付ける。',
      '報告書は結論のリード文から、提案書は判断してほしいことから、議事録は決まったことから書く。',
    ],
  },
  {
    type: 'dashboard',
    title: '月次 KPI ダッシュボード',
    charts: true,
    components: ['Link', 'Tag', 'Tile', 'Inline notification', 'Icon indicator', 'Data table', 'Select', 'Date picker', 'Progress bar'],
    rules: [
      'Tile はすべて `cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-N` にし、1 行の N の合計を 16 にする。',
      'KPI の増減には矢印のアイコンと符号付きの数字を書き、良い・悪いは Icon indicator で言葉と一緒に示す。',
      '表は Tile に入れず、`cds--data-table-container` をそのままグリッドの列にする。',
      'Content switcher の `aria-controls` に切り替える panel の id を空白区切りで書き、2 つ目以降の panel に `hidden` を付ける。',
    ],
  },
  {
    type: 'slides',
    title: '会議スライド（16:9）',
    charts: true,
    components: ['List', 'Tag', 'Tile', 'Inline notification', 'Icon indicator', 'Data table', 'Progress indicator'],
    rules: [
      '1 枚を `section.cj-slide` で書く。表紙は `cj-slide--cover cds--g100`。`h1` は表紙だけ、2 枚目からは言いたいことを 1 文で `h2` に書く。',
      '各スライドの `aria-roledescription`・`aria-label`・下のフッター（題とページ番号）と、最後の `nav.cj-deck__nav` は、例のとおりに書く。全体を `main.cj-deck` で包む。',
      '列は `cj-cols--2`、`cj-cols--3`、`cj-cols--wide-left`。大きな数字は `cj-stat__value` と `cj-stat__label`。',
    ],
  },
  {
    type: 'mockup',
    title: '業務画面のモック',
    charts: false,
    components: ['Button', 'Link', 'List', 'Tag', 'Tile', 'Inline notification', 'Icon indicator', 'Data table', 'Text input', 'Select', 'Text area', 'Checkbox', 'Radio button', 'Date picker', 'Toggle', 'Breadcrumb', 'Progress indicator'],
    rules: [
      'Carbon の UI shell（Header、Side nav、`main.cds--content`）の中に、`div.cj-page` で画面を組む。',
      'Tabs の `aria-controls` に panel の id を書き、2 つ目以降の panel に `hidden` を付ける。',
      '動きを足す `<script>` は、`document.createElement` と `textContent` で要素を作り、通信しない。',
    ],
  },
];

const ICONS_AT_20 = ['menu', 'notification', 'user--avatar', 'switcher', 'help', 'checkmark--filled', 'error--filled', 'warning--filled', 'information--filled'];

function carbonAssets() {
  const read = (...parts) => fs.readFileSync(path.join(carbonSkill, 'assets', ...parts), 'utf8');
  return {
    icons: JSON.parse(read('carbon-icons', 'icons.json')).icons,
    palettes: JSON.parse(read('carbon-charts', 'palettes.json')),
    base: parseCss(read('cj', 'base.css')),
    types: Object.fromEntries(CARBON_WEB_TYPES.map(({ type }) => [type, parseCss(read('cj', `${type}.css`))])),
  };
}

// The html blocks of a components.md, each named by the "## Name" heading or "**Name**" line above it.
function componentBlocks(srcDir) {
  const markdown = fs.readFileSync(path.join(srcDir, 'references', 'components.md'), 'utf8');
  const blocks = [];
  let name = '';
  for (const part of markdown.split(/(```html\n[\s\S]*?```)/)) {
    if (part.startsWith('```html')) blocks.push({ name, html: part.slice(8, -3).replaceAll('…', '') });
    else for (const m of part.matchAll(/^(?:## |\*\*)(.+?)(?:\*\*)?$/gm)) name = m[1];
  }
  return blocks;
}
const chartExamples = (srcDir) => JSON.parse(fs.readFileSync(path.join(srcDir, 'web', 'chart-examples.json'), 'utf8'));
const chartBlock = ({ kind, spec }) => `<div data-chart="${kind}"><script type="application/json">${JSON.stringify(spec)}</script></div>`;
const bodyOf = (html) => html.slice(html.indexOf('>', html.indexOf('<body')) + 1, html.indexOf('\n<script>')).trim();

// The template's CSS covers every class of its type: the example, every documented component,
// every chart kind, and every class the cj layer styles.
function carbonTemplate({ type }, assets) {
  const example = fs.readFileSync(path.join(carbonSrc, 'web', `example-${type}.html`), 'utf8');
  const finished = bodyOf(bundle({ type, title: '{{TITLE}}', body: example }).html);
  const entry = CARBON_WEB_TYPES.find((t) => t.type === type);
  const blocks = componentBlocks(carbonSrc).filter((b) => entry.components.some((name) => b.name.startsWith(name)));
  const missing = entry.components.filter((name) => !blocks.some((b) => b.name.startsWith(name)));
  if (missing.length) throw new Error(`components.md has no html block for: ${missing.join(', ')}`);
  const charts = entry.charts ? chartExamples(carbonSrc).map(chartBlock).join('\n') : '';
  const cjClasses = [...stylesheetClasses(assets.base), ...stylesheetClasses(assets.types[type])].filter((c) => c.startsWith('cj-')).join(' ');
  const coverage = `${example}\n${blocks.map((b) => b.html).join('\n')}\n${charts}\n<div class="${cjClasses}"></div>`;
  const full = bundle({ type, title: '{{TITLE}}', body: coverage }).html;
  const shell = full.replace(bodyOf(full), '<!-- CONTENT_HERE -->');
  return { finished, shell };
}

function carbonTemplateMarkdown(entry, { finished, shell }) {
  return `# carbon ${entry.title}（Web / クラウド AI 版）

下の HTML は、ローカル版のバンドラー（\`scripts/bundle.mjs --type ${entry.type} --theme white\`）が作ったもの。\`<style>\` は IBM Carbon Design System の公式 CSS（Apache-2.0）から、この種類の文書で使うクラスの規則だけを取り出してある。

## 書き方

${entry.rules.map((rule) => `- ${rule}`).join('\n')}
- \`<style>\` と \`<script>\` は省いたり書き換えたりしない。\`{{TITLE}}\` と \`<!-- CONTENT_HERE -->\` だけを置き換える。
- アイコンは \`icons.md\` の完成形を写す。${entry.charts ? 'グラフは `charts.md` の完成形を写す。' : 'このテンプレートにはグラフの CSS が入っていない。グラフが要る画面は dashboard のテンプレートで作る。'}
- このテンプレートの CSS で使える Carbon の部品（\`components.md\`）：${entry.components.join('、')}。ほかの部品のクラスは CSS がないので使わない。

## 本文の完成形の例

\`\`\`html
${finished}
\`\`\`

## 完全な HTML テンプレート

\`\`\`html
${shell.trim()}
\`\`\`
`;
}

function carbonChartsMarkdown(assets) {
  const sections = chartExamples(carbonSrc).map((example) => {
    const { html } = expandCharts(chartBlock(example), { type: 'doc', theme: 'white', palettes: assets.palettes });
    return `## ${example.heading}\n\n\`\`\`html\n${expandIcons(html, assets.icons).html}\n\`\`\`\n`;
  });
  return `# carbon グラフの完成形（Web / クラウド AI 版）

ローカル版のバンドラーが Carbon Charts の CSS とパレットで描いた静的な SVG。グラフを入れるときは、いちばん近い例を写して、題・項目名・値・座標だけを替える。

## 替え方

- **色はクラスで決まる。** 系列の色は \`fill-N-1-i\`（線は \`stroke-N-1-i\`、凡例は \`background-N-1-i\`）。N は系列の数（6 以上は 14）、i は 1 から数えた系列の番号。色の値を書かない。
- **縦の位置。** 縦の軸のグラフ（doc の高さ 240）では、値 v の y は \`10 + (1 − v ÷ 上端) × 204\`。上端は最大値の 1.1 倍。目盛りの数字と横のグリッド線も同じ式で置く。棒の \`height\` は \`214 − y\`（0 の線は y = 214）。
- **横の位置。** n 個の項目の i 番目（0 から）の中心は \`(i + 0.5) ÷ n × 100%\`。棒は中心から \`transform="translate(−幅の半分,0)"\` でずらす。棒の幅は最大 16。
- **折れ線・面。** 線と面の \`d\` は、横 1000 の座標（\`(i + 0.5) ÷ n × 1000\`）と、上の式の y で書く。
- **データ表。** 各グラフの最後の \`div.cj-chart__table\` の表も、同じ値に書き替える。「データ表」ボタンで開き、読み上げソフトはこの表を読む。
- **凡例。** 系列が 1 つなら凡例を書かない。
- 棒・面は必ず 0 から描く。状態の色（赤・黄・緑）を系列に使わない。

${sections.join('\n')}`;
}

function carbonIconsMarkdown(assets) {
  const line = (name, size) => `- \`${name}\`（${size}）: \`${expandIcons(`<svg data-icon="${name}" width="${size}" height="${size}"></svg>`, assets.icons).html}\``;
  const names = Object.keys(assets.icons);
  return `# carbon アイコン（Web / クラウド AI 版）

@carbon/icons（Apache-2.0）の形。そのまま写す。部品に付けるときは \`class\` を足す（例：\`class="cds--btn__icon"\`）。意味を持つアイコンには \`aria-hidden="true"\` の代わりに \`role="img"\` と \`<title>\` を入れる。

## 16px

${names.map((name) => line(name, 16)).join('\n')}

## 20px（Header、Inline notification）

${ICONS_AT_20.map((name) => line(name, 20)).join('\n')}
`;
}

function carbonWebEntries() {
  const assets = carbonAssets();
  const components = fs
    .readFileSync(path.join(carbonSrc, 'references', 'components.md'), 'utf8')
    .replace(
      /^# .*\n/,
      (title) =>
        `${title}\n> Web 版の注意：\`<svg data-icon="…">\` は \`icons.md\` の完成形に置き換えて書く。「バンドラーが」とある処理は、テンプレートの「本文の完成形の例」のとおりに自分で書く。\n`,
    );
  return [
    { name: 'SKILL.md', content: fs.readFileSync(path.join(carbonSrc, 'web', 'SKILL.md')) },
    ...CARBON_WEB_TYPES.map((entry) => ({
      name: `references/template-${entry.type}.md`,
      content: carbonTemplateMarkdown(entry, carbonTemplate(entry, assets)),
    })),
    { name: 'references/charts.md', content: carbonChartsMarkdown(assets) },
    { name: 'references/icons.md', content: carbonIconsMarkdown(assets) },
    { name: 'references/components.md', content: components },
    { name: 'LICENSES/carbon-styles.txt', content: fs.readFileSync(path.join(carbonSkill, 'assets', 'carbon-styles', 'LICENSE')) },
    { name: 'LICENSES/carbon-charts.md', content: fs.readFileSync(path.join(carbonSkill, 'assets', 'carbon-charts', 'LICENSE.md')) },
    { name: 'LICENSES/carbon-icons.txt', content: fs.readFileSync(path.join(carbonSkill, 'assets', 'carbon-icons', 'LICENSE')) },
  ];
}

// ---- fluent-web.zip -------------------------------------------------------------------------

const fluentSrc = path.join(rootDir, 'src', 'fluent');
const fluentSkill = path.join(rootDir, 'skills', 'fluent');

// Variant classes each template's CSS keeps beyond its example and the components.md blocks, so a
// web AI can pick any status color or MessageBar intent the guides name.
const FLUENT_STATUS = [
  'fui-Badge fui-Badge--tint fui-Badge--outline fui-Badge--rounded fui-Badge--success fui-Badge--warning fui-Badge--danger fui-Badge--severe fui-Badge--important fui-Badge--informative fui-Badge--subtle',
  'fui-MessageBar fui-MessageBar--success fui-MessageBar--warning fui-MessageBar--error fui-MessageBar--multiline',
  'fui-Avatar fui-Avatar--brand fui-Avatar--24 fui-Avatar--28',
];

const FLUENT_WEB_TYPES = [
  {
    type: 'doc',
    title: '報告書・提案書・議事録・社内ガイド',
    charts: true,
    components: ['Link', 'Badge', 'Card', 'MessageBar', 'Accordion', 'Table', 'Avatar', 'ProgressBar', 'Divider', 'Tag'],
    rules: [
      '`h1` は 1 つ。章は `section.fj-section > h2`、節は `h3`。章が 2 つ以上なら、例のとおり目次（`div.fj-doc-layout--toc` の中の `nav.fj-toc` と、見出しの下の Accordion の目次）を書き、各 `h2` に `id` を付ける。',
      '表は例のとおり `div.fj-table` で包み、`fui-Table` などのクラスを付ける。見出しが 1 行で 3 列以上の表には `data-stack` と各セルの `data-label` を付ける。',
      '報告書は結論のリード文から、提案書は判断してほしいことから、議事録は決まったことから書く。補足のまとまりは `div.fj-cards` に Card を並べる。',
    ],
  },
  {
    type: 'dashboard',
    title: '月次 KPI ダッシュボード',
    charts: true,
    components: ['Button', 'Link', 'Badge', 'Card', 'MessageBar', 'Table', 'Avatar', 'TabList', 'フォーム', 'ProgressBar', 'Divider', 'Toolbar', 'Tag'],
    rules: [
      'タイルはすべて Card（`fui-Card fui-Card--large`）。KPI は `fj-kpi` を付けて 4 つ並べる（幅 1024px 以上で 4 列）。ほかのタイルは `fj-span-3`〜`fj-span-8`、`fj-span-12` で幅を決め、1 行の合計を 12 にする。',
      'KPI の増減には矢印のアイコンと符号付きの数字を書き、良い・悪いは Badge（`--tint` と `--success`・`--warning`・`--danger`）に言葉とアイコンを入れて示す。',
      'グラフの題は `aria-level="2"` にする。表は Card に入れ、`fj-tile__header` に題と件数を書く。',
      '集計単位の切り替えは TabList（`fui-Tab--subtle fui-Tab--small`）。`aria-controls` に切り替える panel の id を空白区切りで書き、2 つ目以降の panel に `hidden` を付ける。',
    ],
  },
  {
    type: 'slides',
    title: '会議スライド（16:9）',
    charts: true,
    components: ['Badge', 'Card', 'MessageBar', 'Table', 'Avatar', 'ProgressBar', 'Divider', 'Tag'],
    rules: [
      '1 枚を `section.fj-slide` で書く。表紙は `fj-slide--cover` と `data-fluent-theme="dark"`。`h1` は表紙だけ、2 枚目からは言いたいことを 1 文で `h2` に書く。',
      '各スライドの `aria-roledescription`・`aria-label`・下のフッター（題とページ番号）と、最後の `nav.fj-deck__nav` は、例のとおりに書く。全体を `main.fj-deck` で包む。',
      '列は `fj-cols--2`、`fj-cols--3`、`fj-cols--wide-left`。大きな数字は Card の中に `fj-stat__value`（単位は `fj-stat__unit`）と `fj-stat__label`。進め方は `ol.fj-steps`。',
    ],
  },
  {
    type: 'mockup',
    title: '業務画面のモック',
    charts: false,
    components: ['Button', 'Link', 'Badge', 'Card', 'MessageBar', 'Accordion', 'Table', 'Avatar', 'TabList', 'Breadcrumb', 'フォーム', 'ProgressBar', 'Divider', 'Toolbar', 'Tag'],
    rules: [
      '例のとおり、`div.fj-shell` の中に、上のヘッダー（`fj-shell__header`）、左の NavDrawer（`fj-shell__nav`）、`main.fj-shell__main` を置き、`div.fj-page` で画面を組む。',
      'TabList の `aria-controls` に panel の id を書き、2 つ目以降の panel に `hidden` を付ける。',
      '動きを足す `<script>` は、`document.createElement` と `textContent` で要素を作り、通信しない。',
    ],
  },
];

// Icons the guides draw at 16 (KPI deltas, small buttons) beside the 20px set.
const FLUENT_ICONS_AT_16 = ['arrow_trending', 'arrow_trending_down', 'arrow_up', 'arrow_down', 'table', 'add', 'checkmark_circle_filled', 'warning_filled', 'info_filled', 'calendar_ltr'];

function fluentAssets() {
  const read = (...parts) => fs.readFileSync(path.join(fluentSkill, 'assets', ...parts), 'utf8');
  return {
    icons: JSON.parse(read('fluent-icons', 'icons.json')).icons,
    palette: themePalette(JSON.parse(read('fluent-charts', 'palette.json')), 'light'),
    base: parseCss(read('fj', 'base.css')),
    types: Object.fromEntries(FLUENT_WEB_TYPES.map(({ type }) => [type, parseCss(read('fj', `${type}.css`))])),
  };
}

// Like the carbon template: the CSS covers the example, every documented component, every chart
// kind, the status variants and every class the fj layer styles for this type.
function fluentTemplate(entry, assets) {
  const { type } = entry;
  const example = fs.readFileSync(path.join(fluentSrc, 'web', `example-${type}.html`), 'utf8');
  const finished = bodyOf(fluentBundle({ type, title: '{{TITLE}}', body: example }).html);
  const blocks = componentBlocks(fluentSrc).filter((b) => entry.components.some((name) => b.name.startsWith(name)));
  const missing = entry.components.filter((name) => !blocks.some((b) => b.name.startsWith(name)));
  if (missing.length) throw new Error(`fluent components.md has no html block for: ${missing.join(', ')}`);
  const charts = entry.charts ? chartExamples(fluentSrc).map(chartBlock).join('\n') : '';
  const fjClasses = [...stylesheetClasses(assets.base), ...stylesheetClasses(assets.types[type])].filter((c) => c.startsWith('fj-')).join(' ');
  const status = FLUENT_STATUS.map((classes) => `<span class="${classes}"></span>`).join('');
  const coverage = `${example}\n${blocks.map((b) => b.html).join('\n')}\n${charts}\n${status}<div class="${fjClasses}"></div>`;
  const full = fluentBundle({ type, title: '{{TITLE}}', body: coverage }).html;
  const shell = full.replace(bodyOf(full), '<!-- CONTENT_HERE -->');
  return { finished, shell };
}

function fluentTemplateMarkdown(entry, { finished, shell }) {
  return `# fluent ${entry.title}（Web / クラウド AI 版）

下の HTML は、ローカル版のバンドラー（\`scripts/bundle.mjs --type ${entry.type} --theme light\`）が作ったもの。\`<style>\` は Microsoft Fluent 2 の公式のトークン（\`@fluentui/tokens\`）と、Fluent UI React v9 の部品のスタイル（MIT）を CSS に訳したものから、この種類の文書で使うクラスの規則だけを取り出してある。

## 書き方

${entry.rules.map((rule) => `- ${rule}`).join('\n')}
- \`<style>\` と \`<script>\` は省いたり書き換えたりしない。\`{{TITLE}}\` と \`<!-- CONTENT_HERE -->\` だけを置き換える。
- アイコンは \`icons.md\` の完成形を写す。${entry.charts ? 'グラフは `charts.md` の完成形を写す。' : 'このテンプレートにはグラフの CSS が入っていない。グラフが要る画面は dashboard のテンプレートで作る。'}
- このテンプレートの CSS で使える Fluent の部品（\`components.md\`）：${entry.components.join('、')}。ほかの部品のクラスは CSS がないので使わない。Badge の色（\`--success\`、\`--warning\`、\`--danger\`、\`--severe\`、\`--important\`、\`--informative\`、\`--subtle\`）と MessageBar の intent（\`--success\`、\`--warning\`、\`--error\`）はどれでも使える。

## 本文の完成形の例

\`\`\`html
${finished}
\`\`\`

## 完全な HTML テンプレート

\`\`\`html
${shell.trim()}
\`\`\`
`;
}

function fluentChartsMarkdown(assets) {
  const sections = chartExamples(fluentSrc).map((example) => {
    const { html } = fluentCharts(chartBlock(example), { type: 'doc', theme: 'light', palette: assets.palette });
    return `## ${example.heading}\n\n\`\`\`html\n${fluentIcons(fluentSlots(html), assets.icons).html}\n\`\`\`\n`;
  });
  const colors = assets.palette.qualitative.slice(0, 12).map((c, i) => `${i + 1}. \`${c}\``).join('\n');
  return `# fluent グラフの完成形（Web / クラウド AI 版）

ローカル版のバンドラーが、Fluent UI React Charts（\`@fluentui/react-charts\`、MIT）の形と DataVizPalette の色で描いた静的な SVG。グラフを入れるときは、いちばん近い例を写して、題・項目名・値・座標だけを替える。

## 替え方

- **色は DataVizPalette の順。** 系列の 1 つ目から、下の色をこの順に使う（Fluent UI React Charts が系列に色を割り当てる順）。凡例の四角とデータ表は同じ順にそろえる。ほかの色を作らない。
- **縦の位置。** 高さ 240 のグラフでは、値 v の y は \`18 + (1 − v ÷ 上端) × 190\`。上端は最大値以上の区切りのよい数（目盛りが 4 つ前後になる 1・2・2.5・5 の 10 倍ごと）。目盛りの数字と横のグリッド線も同じ式で置く。棒の \`height\` は \`208 − y\`（0 の線は y = 208）。
- **横の位置。** n 個の項目の i 番目（0 から）の中心は \`(i + 0.5) ÷ n × 100%\`。棒の幅は 16、角丸は \`rx="3"\`。系列が k 本の集合棒は、棒の間を 2 空け、j 本目（0 から）を \`transform="translate(−(16k + 2(k − 1)) ÷ 2 + 18j,0)"\` でずらす。
- **折れ線。** 線の \`d\` は横 1000 の座標（\`(i + 0.5) ÷ n × 1000\`）、点の \`cx\` は % で書く。
- **データ表。** 各グラフの最後の \`div.fj-chart__table\` の表も、同じ値に書き替える。「データ表」ボタンで開き、読み上げソフトはこの表を読む。
- **凡例。** 系列が 1 つなら凡例を書かない。
- 棒・面は必ず 0 から描く。状態の色（赤・黄・緑）を系列に使わない。状態はメーターの例のように、アイコンと言葉で示す。

## DataVizPalette（ライトテーマ、先頭の 12 色）

${colors}

${sections.join('\n')}`;
}

function fluentIconsMarkdown(assets) {
  const svg = (name, size) => fluentIcons(`<svg data-icon="${name}" width="${size}"></svg>`, assets.icons).html;
  const names = Object.keys(assets.icons);
  const has = (name, size) => Object.hasOwn(assets.icons[name], size);
  const line = (name, size) => `- \`${name}\`（${size}）: \`${svg(name, size)}\``;
  return `# fluent アイコン（Web / クラウド AI 版）

Fluent System Icons（\`@fluentui/svg-icons\`、MIT）の形。そのまま写す。\`fill="currentColor"\` なので、置いた所の文字の色になる。

- 部品の中では、例のとおり \`span.fui-Button__icon\`、\`span.fui-Tab__icon\`、\`span.fui-NavItem__icon\` などで包む。
- Badge の中のアイコンと、部品が自分で持つアイコン（MessageBar、Select の矢印、Accordion の矢印、パンくずの区切り）は、20px の形の \`width\` と \`height\` を \`1em\` にする。大きさは部品の CSS が決める。
- MessageBar のアイコンは intent ごとに \`info_filled\`（info）、\`checkmark_circle_filled\`（success）、\`warning_filled\`（warning）、\`diamond_dismiss_filled\`（error）。
- 飾りのアイコンは \`aria-hidden="true"\` のまま。意味を持つアイコンだけ \`aria-hidden\` の代わりに \`role="img"\` と \`aria-label\` を入れる。

## 20px（Button、Tab、Nav、Input、MessageBar）

${names.filter((name) => has(name, '20')).map((name) => line(name, 20)).join('\n')}

## 16px（KPI の増減、小さい Button、表の中）

${names.filter((name) => (FLUENT_ICONS_AT_16.includes(name) || !has(name, '20')) && has(name, '16')).map((name) => line(name, 16)).join('\n')}

## 12px（Field の検証メッセージ、Checkbox）

${names.filter((name) => has(name, '12')).map((name) => line(name, 12)).join('\n')}
`;
}

function fluentWebEntries() {
  const assets = fluentAssets();
  const components = fs
    .readFileSync(path.join(fluentSrc, 'references', 'components.md'), 'utf8')
    .replace(
      /^# .*\n/,
      (title) =>
        `${title}\n> Web 版の注意：\`<svg data-icon="…">\` は \`icons.md\` の完成形に置き換えて書く。「バンドラーが」とある処理（Select の矢印、Checkbox のチェック、MessageBar のアイコン、Avatar の頭文字と色、Tab の控えの文字、表のクラスなど）は、テンプレートの「本文の完成形の例」のとおりに自分で書く。Avatar の色は \`fui-Avatar--brand\` にするか、例の色を写す。\n`,
    );
  const license = (dir) => fs.readFileSync(path.join(fluentSkill, 'assets', dir, 'LICENSE'));
  return [
    { name: 'SKILL.md', content: fs.readFileSync(path.join(fluentSrc, 'web', 'SKILL.md')) },
    ...FLUENT_WEB_TYPES.map((entry) => ({
      name: `references/template-${entry.type}.md`,
      content: fluentTemplateMarkdown(entry, fluentTemplate(entry, assets)),
    })),
    { name: 'references/charts.md', content: fluentChartsMarkdown(assets) },
    { name: 'references/icons.md', content: fluentIconsMarkdown(assets) },
    { name: 'references/components.md', content: components },
    { name: 'LICENSES/fluent-tokens.txt', content: license('fluent-tokens') },
    { name: 'LICENSES/fluent-components.txt', content: license('fluent-components') },
    { name: 'LICENSES/fluent-charts.txt', content: license('fluent-charts') },
    { name: 'LICENSES/fluent-icons.txt', content: license('fluent-icons') },
  ];
}

const SCRIPT_FILE = /\.(js|mjs|cjs|py|sh)$/i;
const OS_METADATA = /(^|\/)(\.DS_Store|__MACOSX)(\/|$)/;

// Web / cloud AI cannot run scripts: drop scripts/ and any script file; SKILL.md carries the by-hand fallback.
function starterEntries(name) {
  const skillDir = path.join(rootDir, 'skills', name);
  return fs
    .readdirSync(skillDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(skillDir, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
    .filter((rel) => !rel.startsWith('scripts/') && !SCRIPT_FILE.test(rel) && !OS_METADATA.test(rel))
    .sort((a, b) => (a === 'SKILL.md' ? -1 : b === 'SKILL.md' ? 1 : a.localeCompare(b)))
    .map((rel) => ({ name: rel, content: fs.readFileSync(path.join(skillDir, rel)) }));
}

function writeZip(fileName, entries) {
  const zipBuf = createZipBuffer(entries);
  const zipPath = path.join(outDir, fileName);
  fs.writeFileSync(zipPath, zipBuf);
  console.log(
    `Built ${path.relative(rootDir, zipPath)} (${(zipBuf.length / 1024).toFixed(1)} KB, ${entries.length} files, 0 scripts)`,
  );
}

main();
