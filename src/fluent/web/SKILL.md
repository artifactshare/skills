---
name: fluent
description: Microsoft の Fluent 2 デザインシステムの公式アセット（@fluentui/tokens、Fluent UI React v9 の部品のスタイル、Fluent UI React Charts の DataVizPalette、Fluent System Icons。いずれも MIT）から作ったテンプレートで、日本語の報告書・提案書・議事録・社内ガイド、月次 KPI ダッシュボード、16:9 の会議スライド、業務画面のモックを、Word・PowerPoint・Teams と並べて違和感のない単一 HTML で生成する独立サードパーティ製スキル（Web / クラウド AI 版、スクリプト不要）。
license: MIT
compatibility: gemini, gemini-in-chrome, claude-web
---

# fluent — Fluent 2 で日本語の業務文書を作る（Web / クラウド AI 版）

> Independent third-party skill maintained by Artifact Share. Not affiliated with, sponsored by, or endorsed by Microsoft. The templates contain MIT-licensed tokens, component styles, chart colors and icons from Fluent UI (`@fluentui/tokens`, the Fluent UI React v9 component styles, `@fluentui/react-charts`, `@fluentui/svg-icons`); their LICENSE files are in `LICENSES/`. Microsoft, Microsoft 365, Fluent and Segoe are trademarks of the Microsoft group of companies. Segoe UI is not bundled.
> 本スキルは Artifact Share が公開する独立したサードパーティ製スキルで、Microsoft が提供・承認したものではありません。Microsoft、Microsoft 365、Fluent、Segoe は Microsoft グループの商標です。Segoe UI は同梱していません。

この版はスクリプトを実行できない Web の AI 向けで、ローカル版のバンドラーの代わりに、出来上がった HTML のテンプレートを使う。テーマはライト（`webLightTheme`）だけ。スライドの表紙だけは暗いテーマの区画（`data-fluent-theme="dark"`）にできる。

## 1. 文書の種類を選ぶ

| 依頼の例 | 使うテンプレート |
|---|---|
| 報告書、提案書、議事録、社内ガイド、手順書 | `references/template-doc.md` |
| 月次・週次の KPI、売上や進捗のダッシュボード | `references/template-dashboard.md` |
| 経営会議・定例会議・提案のスライド（16:9） | `references/template-slides.md` |
| 申請・承認、一覧と入力フォームなど業務画面のモック | `references/template-mockup.md` |

- グラフは `references/charts.md` の完成形を写し、値と座標だけを替える。
- アイコンは `references/icons.md` の `<svg>` をそのまま写す。
- 部品のマークアップは `references/components.md` のとおりに書く。

## 2. 生成の手順

1. 上の表から、テンプレートを 1 つ読む。
2. テンプレートの `<head>`、`<style>`、`<script>` は、省いたり書き換えたりせずにそのまま使う。
3. `{{TITLE}}` を文書の題に、`<!-- CONTENT_HERE -->` を本文に置き換え、完全な単一 HTML ファイルを出力する。本文は、テンプレートの「本文の完成形の例」と同じ形で書く（表のクラス、`data-label`、目次、Select の矢印、MessageBar のアイコンなど、ローカル版のバンドラーが入れるものも書く）。
4. Gemini の Canvas や Claude の Artifacts が使えるときは、そのままプレビューできる単一 HTML として出す。

## 3. 守ること

- クラス名を作らない。テンプレートの CSS にあるクラスだけを使う。`style` 属性で色・影・角丸・グラデーションを足さない。
- 色をじかに書かない。グラフの色は `charts.md` の DataVizPalette の順に使う。
- 状態（達成・注意・未達）は色だけで示さず、Badge に言葉とアイコンを入れて示す。KPI の増減には矢印のアイコン（`arrow_trending`、`arrow_trending_down`）を付ける。
- primary の Button は 1 つの画面に 1 つにし、ほかのボタンと並べるときは primary を先（左）に置く。
- 見出しの上に英語の小見出しを置かない。絵文字を使わない。Web フォントを読み込まない（端末の Yu Gothic UI、Meiryo UI、Segoe UI などで表示する）。
- 表には `<thead>` を付け、数字の列は右寄せ（`fj-num`）にする。`h1` は 1 つにする（スライドは表紙だけ）。
- 実在の顧客名や個人の連絡先を例に使わない。
