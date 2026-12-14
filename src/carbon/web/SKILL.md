---
name: carbon
description: IBM の Carbon Design System（Apache-2.0）の公式 CSS・アイコン・Carbon Charts のパレットから作ったテンプレートで、日本語の報告書・提案書・議事録・社内ガイド、月次 KPI ダッシュボード、16:9 の会議スライド、業務画面のモックを単一 HTML で生成する独立サードパーティ製スキル（Web / クラウド AI 版、スクリプト不要）。
license: MIT
compatibility: gemini, gemini-in-chrome, claude-web
---

# carbon — Carbon Design System で日本語の業務文書を作る（Web / クラウド AI 版）

> Independent third-party skill maintained by Artifact Share. Not affiliated with, sponsored by, or endorsed by IBM. The templates contain Apache-2.0 CSS and icons from the Carbon Design System (`@carbon/styles`, `@carbon/charts`, `@carbon/icons`); their LICENSE files are in `LICENSES/`. IBM Plex is licensed under the SIL Open Font License.
> 本スキルは Artifact Share が公開する独立したサードパーティ製スキルで、IBM が提供・承認したものではありません。

この版はスクリプトを実行できない Web の AI 向けで、ローカル版のバンドラーの代わりに、出来上がった HTML のテンプレートを使う。テーマは white だけ。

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
3. `{{TITLE}}` を文書の題に、`<!-- CONTENT_HERE -->` を本文に置き換え、完全な単一 HTML ファイルを出力する。本文は、テンプレートの「本文の完成形の例」と同じ形で書く（表のクラス、`data-label`、表を包む `div`、目次など）。
4. Gemini の Canvas や Claude の Artifacts が使えるときは、そのままプレビューできる単一 HTML として出す。

## 3. 守ること

- クラス名を作らない。テンプレートの CSS にあるクラスだけを使う。`style` 属性で色・影・角丸・グラデーションを足さない。
- 色をじかに書かない。グラフの色は `fill-…` などのパレットのクラスで決まる。
- 状態（達成・注意・未達）は色だけで示さず、Icon indicator か Tag で言葉と一緒に示す。KPI の増減には矢印のアイコンを付ける。
- 見出しの上に英語の小見出しを置かない。絵文字を使わない。
- 表には `<thead>` を付け、数字の列は右寄せ（`cj-num`）にする。`h1` は 1 つにする（スライドは表紙だけ）。
- 実在の顧客名や個人の連絡先を例に使わない。
