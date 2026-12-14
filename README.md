# Artifact Share Agent Skills (`artifactshare/skills`)

[Artifact Share](https://artifactshare.com) が公開している Agent Skills です。

収録しているのは、デジタル庁デザインシステムを使う `dads` スキルと、会社が自社の標準に書き換えて使うスターター 3 つ（`standard-doc` / `meeting-minutes` / `monthly-report`）です。

`dads` スキルは、デジタル庁デザインシステム（DADS）の公開アセット（デザイントークン `@digital-go-jp/design-tokens@2.1.0`、HTML コンポーネント全 43 種、「ダッシュボードデザインの実践ガイドブック」の 7 色パレット）を使い、日本語の実務ドキュメント、KPI ダッシュボード、16:9 スライド、動く業務画面 UI モックを、外部依存のない単一 HTML として生成します。

装飾目的のグラデーションや過剰なシャドウ、英語の eyebrow 見出し、片側太線のカードといった AI 生成物にありがちな装飾を避けるルールをスキルに組み込んでいます。

## ライブデモ

- **DADS スキル ショーケース**：https://c3t9kij22u.artifactshare.link/
  - ビジネス向け 4 本（KPI ダッシュボード / 議事録・決定事項 / 社内ルール・制度ガイド / 社内 MTG スライド）と開発向け 3 本（PR レビューガイド / 動く業務 UI モック / 技術発表スライド）を 1 画面で切り替えて見られます。7 色パレットも切り替えられます。

## インストール

### 1. ローカル AI ツール（Claude Code / Codex / GitHub Copilot / Cursor / Antigravity）

```sh
npx skills add artifactshare/skills
```

特定のスキルだけ導入する場合：

```sh
npx skills add artifactshare/skills@dads
npx skills add artifactshare/skills@monthly-report
```

- **Claude Code Plugin Marketplace**：`/plugin marketplace add artifactshare/skills`
- **GitHub Copilot（VS Code / Visual Studio / JetBrains / CLI）**：`.github/skills/`・`~/.copilot/skills/`・`.claude/skills/`・`.agents/skills/` に対応しているため、上記 `npx skills add` でそのまま利用できます。

### 2. Web / クラウド AI（`gemini.google.com` / Gemini in Chrome / Claude.ai）

ローカルで Node.js を実行できない Web / クラウド AI 向けに、スクリプトを含まず Markdown テンプレートを同梱した `dads-web.zip` を [GitHub Releases](https://github.com/artifactshare/skills/releases/latest) で配布しています。
1 ファイルでドキュメント・KPI ダッシュボード・16:9 スライド・業務 UI モックの 4 種類を生成できます。
スターターも同じ場所に `standard-doc-web.zip` / `meeting-minutes-web.zip` / `monthly-report-web.zip` として置いています（`monthly-report` の Web 版はスクリプトを含まず、前月比を手で計算する手順で動きます）。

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

フロー図・構成図・シーケンス図などの図解と、宣言的に書ける SVG チャート 7 種も使えます（[references/diagrams-and-charts.md](skills/dads/references/diagrams-and-charts.md)）。

### スターター（会社に合わせて書き換えて使う）

各スキルの `SKILL.md` にある「会社に合わせて変える所」と `references/template.html` 先頭の CSS 変数（基本色 1 色・文字色・罫線・背景・フォント）を書き換えると、自社の標準になります。フォルダごとコピーして使えます（例：`https://github.com/artifactshare/skills/tree/main/skills/standard-doc`）。

3 つのテンプレートの `<style>` は同じ社内スタイル（[`src/starters/house-style.css`](src/starters/house-style.css)）から `npm run build:skills` で書き込んでいます。架空の会社が色とロゴを差し替えて作った見本は [`samples/starters/`](samples/starters/) にあります（[提案書](samples/starters/sample-proposal.html)・[議事録](samples/starters/sample-minutes.html)・[月次レポート](samples/starters/sample-monthly.html)）。

| スキル | 用途 |
|---|---|
| [`standard-doc`](skills/standard-doc/SKILL.md) | 社内標準 HTML 資料。報告書・提案書・手順ガイドを、自社の色・フォント・ロゴ・見出しと表のルール・表記ルールで単一 HTML にする |
| [`meeting-minutes`](skills/meeting-minutes/SKILL.md) | 議事録。日時・参加者は表題の下にまとめ、決定事項 → ToDo（担当・期限）→ 論点 → 次回の順で、決定と議論を書き分ける |
| [`monthly-report`](skills/monthly-report/SKILL.md) | 月次レポート。指標 CSV から同梱の Node スクリプト（依存なし）で前月比と評価（改善・悪化・注目）を計算し、表と所見をまとめる。指標の良い向きと基準は `references/metrics.json` で決める。スクリプトを実行できない環境では手計算の手順に従う |

## 特徴

- **自己完結パッケージ**：スキルは `scripts/bundle.mjs` と DADS のアセットを同梱しているため、単体でインストールしても外部依存なしで動作します。
- **使うコンポーネントだけをバンドル**：本文 HTML で使われた `.dads-*` クラスを検出し、必要なコンポーネント CSS だけを単一 HTML に含めます。
- **テーマの上書き**：`--palette`（7 色）と `--theme custom.css` で、自社のブランドカラーやロゴに合わせられます。
- **Artifact Share との組み合わせ**：生成した単一 HTML はローカルだけで動きます。[Artifact Share](https://artifactshare.com)（`artifactshare` CLI / MCP）で公開すると、限定 URL での共有、スマホでの確認、コメントの回収、同じ URL での更新ができます。

## 開発・検証

```sh
npm run sync:official   # デジタル庁が公開する 3 つのアセットを vendor/ へ同期
npm run build:skills    # skills/dads をビルドし、スターターのテンプレートと見本に社内スタイルを書き込む
npm run build:web       # Web / クラウド AI 向けのスクリプトなし .zip を dist/web-skills/ へ生成
npm run build:samples   # サンプル HTML とショーケースを生成
npm run validate        # ドリフト検証 + ユニットテスト
```

## 出典・ライセンス

`dads` スキルは、デジタル庁が公開している次のアセットを、それぞれのライセンスに従って利用・同梱しています。

- **[@digital-go-jp/design-tokens](https://www.npmjs.com/package/@digital-go-jp/design-tokens)**（v2.1.0）— MIT License（`vendor/dads-design-tokens/LICENSE` 同梱）
- **[digital-go-jp/design-system-example-components-html](https://github.com/digital-go-jp/design-system-example-components-html)**（全 43 コンポーネント）— MIT License（`vendor/dads-components/LICENSE` 同梱）
- **[digital-go-jp/policy-dashboard-assets](https://github.com/digital-go-jp/policy-dashboard-assets)**（「ダッシュボードデザインの実践ガイドブック」と 7 色デザインテンプレート）

本リポジトリは Artifact Share が公開する独立したプロジェクトで、デジタル庁が提供・推奨するものではありません。

スターター 3 つ（`standard-doc` / `meeting-minutes` / `monthly-report`）は外部のアセットを含みません。

本リポジトリ独自のコード・ドキュメント・スキル定義は **MIT License**（[LICENSE](LICENSE)）で公開しています。
