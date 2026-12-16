# Artifact Share Agent Skills (`artifactshare/skills`)

[Artifact Share](https://artifactshare.com) が公開している Agent Skills です。

*English: see [English](#english) below.*

収録しているのは、公式のデザインシステムに沿って作るスタイルのスキル 3 つです。1 つのスキルが 1 つのスタイルを受け持ち、どれも文書、グラフ入りのダッシュボード、16:9 スライド、業務画面の UI モックを、外部依存のない単一 HTML で作ります。

| スキル | スタイル |
|---|---|
| `fluent` | Microsoft の Fluent 2 |
| `carbon` | IBM の Carbon Design System |
| `dads` | デジタル庁デザインシステム（DADS） |

`dads` スキルは、デジタル庁デザインシステム（DADS）の公開アセット（デザイントークン `@digital-go-jp/design-tokens@2.1.0`、HTML コンポーネント全 43 種、「ダッシュボードデザインの実践ガイドブック」の 7 色パレット）を使い、日本語の実務ドキュメント、KPI ダッシュボード、16:9 スライド、動く業務画面 UI モックを、外部依存のない単一 HTML として生成します。

`carbon` スキルは、Carbon Design System の公式アセット（`@carbon/styles` の CSS、`@carbon/icons`、`@carbon/charts` の CSS とパレット）をそのまま使い、日本語の報告書・提案書・議事録・社内ガイド、月次 KPI ダッシュボード、16:9 の会議スライド、業務画面のモックを、同じ見た目の単一 HTML として生成します。グラフ（棒・集合棒・積み上げ棒・折れ線・面・棒と折れ線・ドーナツ・メーター・比例メーター・スパークライン）は Carbon のデータ可視化の決まりに沿った静的な SVG で描き、データ表を添えます。Carbon に決まりがない日本語の改行とスライドは、Carbon のトークンだけで足しています。

`fluent` スキルは、Microsoft の Fluent 2 デザインシステムの公式アセット（`@fluentui/tokens` のトークン、Fluent UI React v9 の部品のスタイル、`@fluentui/react-charts` の DataVizPalette、`@fluentui/svg-icons`）を使い、同じ 4 種類の文書を、Word・PowerPoint・Teams と並べて違和感のない単一 HTML として生成します。トークンは FluentProvider と同じ名前の CSS 変数（`--colorNeutralForeground1` など）で、ライトとダークの 2 つのテーマがあります。部品のクラスは Fluent UI React が出す `fui-` の名前で、CSS は公式のスタイルを訳したもののうち、本文で使った部品の分だけを入れます。グラフは Fluent UI React Charts の形と DataVizPalette の色の順に沿った静的な SVG で描き、データ表を添えます。Segoe UI は配布できないため Web フォントは読み込まず、Yu Gothic UI・Meiryo UI など端末の字形で表示します。

装飾目的のグラデーションや過剰なシャドウ、英語の eyebrow 見出し、片側太線のカードといった AI 生成物にありがちな装飾を避けるルールをスキルに組み込んでいます。

どのスキルも、依頼と同じ言語（日本語または英語）で文書を書きます。日本語の文書には日本語の組版（禁則、文節での改行、和欧間の空き）が入り、英語の文書は英語の書き方（文頭だけ大文字の見出し、`Dec 3, 2026` のような日付）で書きます。スキルの手順書（`SKILL.md` と `references/`）は英語です。各ショーケースには、同じ 7 つの文書の英語版もあります。

## ライブデモ

同じ 7 つの文書（ダッシュボード / スライド / 報告書 / 提案書 / 議事録 / 手引き / 業務画面）を、スキルごとに作り分けた作例です。上のスイッチで別のスキルの同じ文書に移れるので、見た目の違いを比べられます。

- **Fluent 2 Design System**：https://27rkyva7v2.artifactshare.link/
- **Carbon Design System**：https://yigcljr4gc.artifactshare.link/
- **デジタル庁デザインシステム**：https://gf9ldfzkjq.artifactshare.link/

- **DADS スキル ショーケース**：https://c3t9kij22u.artifactshare.link/
  - ビジネス向け 4 本（KPI ダッシュボード / 議事録・決定事項 / 社内ルール・制度ガイド / 社内 MTG スライド）と開発向け 3 本（PR レビューガイド / 動く業務 UI モック / 技術発表スライド）を 1 画面で切り替えて見られます。7 色パレットも切り替えられます。

## インストール

### 1. ローカル AI ツール（Claude Code / Codex / GitHub Copilot / Cursor / Antigravity）

```sh
npx skills add artifactshare/skills
```

特定のスキルだけ導入する場合：

```sh
npx skills add artifactshare/skills@fluent
npx skills add artifactshare/skills@carbon
npx skills add artifactshare/skills@dads
```

- **Claude Code Plugin Marketplace**：`/plugin marketplace add artifactshare/skills`
- **GitHub Copilot（VS Code / Visual Studio / JetBrains / CLI）**：`.github/skills/`・`~/.copilot/skills/`・`.claude/skills/`・`.agents/skills/` に対応しているため、上記 `npx skills add` でそのまま利用できます。

### 2. Web / クラウド AI（`gemini.google.com` / Gemini in Chrome / Claude.ai）

ローカルで Node.js を実行できない Web / クラウド AI 向けに、スクリプトを含まず Markdown テンプレートを同梱した `dads-web.zip` を [GitHub Releases](https://github.com/artifactshare/skills/releases/latest) で配布しています。
1 ファイルでドキュメント・KPI ダッシュボード・16:9 スライド・業務 UI モックの 4 種類を生成できます。
`carbon` の Web 版は `carbon-web.zip` です（バンドラーの代わりに、出来上がった HTML のテンプレート、グラフの完成形、アイコンの一覧を同梱。テーマは white のみ）。
`fluent` の Web 版は `fluent-web.zip` です（同じ形で、テーマはライトのみ）。

| サービス | 導入手順 |
|---|---|
| **`gemini.google.com`（Skills）** | 左メニュー「カスタマイズ（Customize）」→「Skills」→「作成 / アップロード」から `dads-web.zip` をアップロード。チャットで `/` や `@`、または「DADS で〜」と呼び出し（生成 HTML は **Canvas** でプレビューできます）。 |
| **`gemini.google.com`（Gems）** | `dads-web.zip` を展開し、`SKILL.md` を「指示」に貼り、`references/*.md` を「知識」に添付して保存。Google Drive で共有リンクを発行すれば、ほかの人もインストールなしで使えます。 |
| **Gemini in Chrome** | `chrome://skills` から展開したフォルダをインポート（実行スクリプトを含まないため制限に抵触しません）。 |
| **Claude.ai（Web）** | Projects のカスタム指示・ナレッジ、または Skills に `.zip` / 展開ファイルをアップロードして利用できます。 |

## 同梱スキル

| スキル | 引数 | 用途 |
|---|---|---|
| [`dads`](skills/dads/SKILL.md) | `doc` / `dashboard` / `slides` / `mockup` | DADS の公開アセットを使った単一 HTML の生成。引数か依頼内容で用途を切り替えます。<br>`doc`：技術検討書、PR レビューガイド、社内ルール・ガイド、議事録、報告書<br>`dashboard`：KPI 定点モニター、月次・日次分析、売上・進捗ダッシュボード<br>`slides`：経営会議・定例スライド、技術発表、企画提案（16:9・PDF 印刷対応）<br>`mockup`：業務画面プロトタイプ、申請フォーム、管理画面の動く UI モック |
| [`carbon`](skills/carbon/SKILL.md) | `doc` / `dashboard` / `slides` / `mockup` | IBM Carbon Design System の公式アセットを使った単一 HTML の生成。テーマは `white` / `g10` / `g90` / `g100`。<br>`doc`：報告書、提案書、議事録、社内ガイド（章が 2 つ以上なら目次を自動で作る）<br>`dashboard`：月次 KPI ダッシュボード（KPI の Tile、グラフの Tile、絞り込みつきの表）<br>`slides`：会議スライド（16:9、キーボード操作、1 枚 1 ページで印刷）<br>`mockup`：Carbon の UI shell の業務画面（一覧・入力フォーム・タブ） |
| [`fluent`](skills/fluent/SKILL.md) | `doc` / `dashboard` / `slides` / `mockup` | Microsoft Fluent 2 の公式アセットを使った単一 HTML の生成。テーマは `light` / `dark`。<br>`doc`：報告書、提案書、議事録、社内ガイド（章が 2 つ以上なら目次を自動で作る）<br>`dashboard`：月次 KPI ダッシュボード（KPI の Card、グラフの Card、絞り込みつきの表）<br>`slides`：会議スライド（16:9、キーボード操作、1 枚 1 ページで印刷）<br>`mockup`：ヘッダーと NavDrawer の業務画面（一覧・入力フォーム・TabList） |

フロー図・構成図・シーケンス図などの図解と、宣言的に書ける SVG チャート 7 種も使えます（[references/diagrams-and-charts.md](skills/dads/references/diagrams-and-charts.md)）。

`carbon` の見本は [`samples/carbon/`](samples/carbon/) にあります（[報告書](samples/carbon/sample-report.html)・[提案書](samples/carbon/sample-proposal.html)・[議事録](samples/carbon/sample-minutes.html)・[社内ガイド](samples/carbon/sample-guide.html)・[月次 KPI ダッシュボード](samples/carbon/sample-dashboard.html)（[g100](samples/carbon/sample-dashboard-g100.html)）・[経営会議スライド](samples/carbon/sample-slides.html)・[申請管理の画面](samples/carbon/sample-mockup.html)）。グラフの書き方は [references/charts.md](skills/carbon/references/charts.md) にあります。

`fluent` の見本は [`samples/fluent/`](samples/fluent/) にあります（[報告書](samples/fluent/sample-report.html)・[提案書](samples/fluent/sample-proposal.html)・[議事録](samples/fluent/sample-minutes.html)・[社内ガイド](samples/fluent/sample-guide.html)・[月次 KPI ダッシュボード](samples/fluent/sample-dashboard.html)（[ダーク](samples/fluent/sample-dashboard-dark.html)）・[経営会議スライド](samples/fluent/sample-slides.html)・[申請管理の画面](samples/fluent/sample-mockup.html)）。グラフの書き方は [references/charts.md](skills/fluent/references/charts.md) にあります。

## 特徴

- **自己完結パッケージ**：各スキルは `scripts/bundle.mjs` とそれぞれのデザインシステムのアセットを同梱しているため、単体でインストールしても外部依存なしで動作します。
- **使うコンポーネントだけをバンドル**：本文 HTML で使われた部品のクラス（`.dads-*`・`cds--*`・`fui-*`）を検出し、必要なコンポーネント CSS だけを単一 HTML に含めます。
- **テーマの切り替え**：`dads` は `--palette`（7 色）と `--theme custom.css`、`carbon` は `white` / `g10` / `g90` / `g100`、`fluent` は `light` / `dark` を選べます。
- **Artifact Share との組み合わせ**：生成した単一 HTML はローカルだけで動きます。[Artifact Share](https://artifactshare.com)（`artifactshare` CLI / MCP）で公開すると、限定 URL での共有、スマホでの確認、コメントの回収、同じ URL での更新ができます。

## 開発・検証

```sh
npm run sync:official   # デジタル庁が公開する 3 つのアセットを vendor/ へ同期
npm run sync:carbon     # Carbon の styles・charts・icons を vendor/ へ同期
npm run sync:fluent     # Fluent UI の tokens・部品のスタイル・DataVizPalette・icons を vendor/ へ同期
npm run build:skills    # skills/dads・skills/carbon・skills/fluent をビルド
npm run build:web       # Web / クラウド AI 向けのスクリプトなし .zip を dist/web-skills/ へ生成
npm run build:samples   # サンプル HTML とショーケースを生成
npm run validate        # ドリフト検証 + ユニットテスト
npm run verify:ui       # Playwright で PC と 390px のレイアウト、全スライドを検証
```

## 出典・ライセンス

`dads` スキルは、デジタル庁が公開している次のアセットを、それぞれのライセンスに従って利用・同梱しています。

- **[@digital-go-jp/design-tokens](https://www.npmjs.com/package/@digital-go-jp/design-tokens)**（v2.1.0）— MIT License（`vendor/dads-design-tokens/LICENSE` 同梱）
- **[digital-go-jp/design-system-example-components-html](https://github.com/digital-go-jp/design-system-example-components-html)**（全 43 コンポーネント）— MIT License（`vendor/dads-components/LICENSE` 同梱）
- **[digital-go-jp/policy-dashboard-assets](https://github.com/digital-go-jp/policy-dashboard-assets)**（「ダッシュボードデザインの実践ガイドブック」と 7 色デザインテンプレート）

本リポジトリは Artifact Share が公開する独立したプロジェクトで、デジタル庁が提供・推奨するものではありません。

`carbon` スキルは、IBM が公開している次のアセットを、Apache License 2.0 に従って同梱しています（LICENSE は `vendor/` と `skills/carbon/assets/` に同梱）。同梱する CSS からは、IBM のサーバーからフォントを読み込む `@font-face` 規則を除いています。

- **[@carbon/styles](https://www.npmjs.com/package/@carbon/styles)**（v1.121.0）— Apache-2.0
- **[@carbon/charts](https://www.npmjs.com/package/@carbon/charts)**（v1.27.28、CSS とパレット。JavaScript は同梱しない）— Apache-2.0
- **[@carbon/icons](https://www.npmjs.com/package/@carbon/icons)**（v11.93.0、66 個）— Apache-2.0
- **[IBM Plex](https://github.com/IBM/plex)**（Sans JP / Sans / Mono）— SIL Open Font License 1.1。フォントは同梱せず、生成した HTML が Google Fonts から読み込みます。

`carbon` スキルは Artifact Share が公開する独立したサードパーティ製スキルで、IBM が提供・承認・後援するものではありません。IBM と IBM Plex は International Business Machines Corporation の商標です。

`fluent` スキルは、Microsoft が公開している次のアセットを、MIT License に従って同梱しています（LICENSE は `vendor/fluent-*/` と `skills/fluent/assets/fluent-*/` に同梱）。部品の CSS は、各パッケージの公式のスタイル（`*.styles.raw.js` の Griffel のスタイル）を CSS に訳したもので、どの部品をどの版から訳したかは `vendor/fluent-components/sources.json` にあります。

- **[@fluentui/tokens](https://www.npmjs.com/package/@fluentui/tokens)**（v1.0.0-alpha.25、`webLightTheme` と `webDarkTheme`）— MIT
- **Fluent UI React v9 の部品のスタイル**（`@fluentui/react-button` v9.11.4 など、合わせて 26 パッケージ）— MIT
- **[@fluentui/react-charts](https://www.npmjs.com/package/@fluentui/react-charts)**（v9.3.30、DataVizPalette の色。JavaScript は同梱しない）— MIT
- **[@fluentui/svg-icons](https://www.npmjs.com/package/@fluentui/svg-icons)**（v1.1.348、130 個）— MIT
- **Segoe UI** は Microsoft のフォントで配布できないため、同梱も読み込みもしません。生成した HTML は端末にある字形（Yu Gothic UI、Meiryo UI、ヒラギノ角ゴシック、Segoe UI など）で表示します。

`fluent` スキルは Artifact Share が公開する独立したサードパーティ製スキルで、Microsoft が提供・承認・後援するものではありません。Microsoft、Microsoft 365、Fluent、Segoe は Microsoft グループの商標です。

本リポジトリ独自のコード・ドキュメント・スキル定義は **MIT License**（[LICENSE](LICENSE)）で公開しています。

## English

Agent Skills published by [Artifact Share](https://artifactshare.com). The repository holds three style skills, each built on an official design system. Each skill makes the same four kinds of output as dependency-free single HTML files: documents (reports, proposals, meeting minutes, internal guides), KPI dashboards with charts, 16:9 slides, and working business-app UI mockups.

| Skill | Style |
|---|---|
| `fluent` | Microsoft's Fluent 2 |
| `carbon` | IBM's Carbon Design System |
| `dads` | Japan's Digital Agency Design System (DADS) |

**Japanese and English.** Every skill writes the document in the language of the request: ask in English and you get an English document, ask in Japanese and you get a Japanese one. The bundlers take `--lang` (default `ja`) and write it to `<html lang>`. Japanese documents get Japanese typesetting (no punctuation at line starts, phrase-based line breaks, spacing between Japanese and Latin text); English documents follow English conventions (sentence-case headings, dates such as `Dec 3, 2026`). The skill instructions (`SKILL.md` and `references/`) are in English.

**Showcases.** Each skill has a showcase with the same seven documents (dashboard, slides, report, proposal, minutes, guide, mockup), in Japanese and in English. Use the language switch on a showcase page to move between the two versions of the same document; the links are in the Japanese "ライブデモ" section above.

**Install.**

```sh
npx skills add artifactshare/skills          # all skills
npx skills add artifactshare/skills@carbon   # or one skill: @fluent, @carbon, @dads
```

In Claude Code you can also run `/plugin marketplace add artifactshare/skills`. For web and cloud AIs that cannot run scripts (`gemini.google.com`, Gemini in Chrome, Claude.ai), download `carbon-web.zip`, `fluent-web.zip` or `dads-web.zip` from [GitHub Releases](https://github.com/artifactshare/skills/releases/latest); they hold finished HTML templates instead of the bundler.

**What the skills avoid.** The skills carry rules against common AI-generated decoration: decorative gradients, heavy shadows, English eyebrow labels above headings, and cards with a thick one-sided stripe. Colors, components, icons and chart palettes come only from each design system's official assets.

**Licenses.** The skills bundle the design systems' public assets under their own licenses (DADS assets under MIT, Carbon under Apache-2.0, Fluent UI under MIT), with their LICENSE files kept intact; details are in the Japanese "出典・ライセンス" section above. Each skill is an independent third-party project by Artifact Share and is not affiliated with, sponsored by, or endorsed by Japan's Digital Agency, IBM or Microsoft. The repository's own code, documents and skill definitions are released under the **MIT License** ([LICENSE](LICENSE)).
