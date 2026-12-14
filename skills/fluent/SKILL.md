---
name: fluent
description: Microsoft の Fluent 2 デザインシステムの公式アセット（@fluentui/tokens、Fluent UI React v9 の部品のスタイル、Fluent UI React Charts の DataVizPalette、Fluent System Icons。いずれも MIT）をそのまま使い、日本語の報告書・提案書・議事録・社内ガイド（doc）、月次 KPI ダッシュボード（dashboard）、16:9 の会議スライド（slides）、業務画面のモック（mockup）を、Word・PowerPoint・Teams と並べて違和感のない依存なしの単一 HTML として生成する独立サードパーティ製スキル。グラフは Fluent UI React Charts の形と色の決まりに沿った静的な SVG で描く。
license: MIT
metadata:
  author: artifactshare
  version: "1.0.0"
---

# fluent — Fluent 2 で日本語の業務文書を作る

> Independent third-party skill maintained by Artifact Share. Not affiliated with, sponsored by, or endorsed by Microsoft. It bundles MIT-licensed assets from Fluent UI (`@fluentui/tokens`, the Fluent UI React v9 component styles, the `@fluentui/react-charts` DataVizPalette and `@fluentui/svg-icons`) with their LICENSE files kept intact. Microsoft, Microsoft 365, Fluent and Segoe are trademarks of the Microsoft group of companies. Segoe UI is not bundled.
> 本スキルは Artifact Share が公開する独立したサードパーティ製スキルで、Microsoft が提供・承認したものではありません。Fluent UI の MIT ライセンスのアセットを、LICENSE を付けたまま同梱しています。Microsoft、Microsoft 365、Fluent、Segoe は Microsoft グループの商標です。Segoe UI は同梱していません。

見た目に関わるものは、すべて Fluent UI の公式のアセットから取る。色・余白・角丸・影・文字の大きさは FluentProvider と同じ名前の CSS 変数（`--colorNeutralForeground1`、`--spacingHorizontalM`、`--shadow4` など）、部品は Fluent UI React v9 が出す `fui-` のクラス、アイコンは Fluent System Icons、グラフの色は DataVizPalette。Fluent に決まりがない所（日本語の組み方、スライド、ダッシュボードの並べ方）だけを、Fluent のトークンで足している。

## 1. 文書の種類を選ぶ

依頼の内容から `--type` を決め、対応するガイドを 1 つ読んでから本文を書く。

| 依頼の例 | `--type` | 読むガイド |
|---|---|---|
| 報告書、提案書、稟議の説明資料、議事録、社内ガイド、手順書、規程の解説 | `doc` | [references/doc.md](references/doc.md) |
| 月次・週次の KPI、売上や進捗のダッシュボード、定点観測の画面 | `dashboard` | [references/dashboard.md](references/dashboard.md) |
| 経営会議・定例会議・提案のスライド（16:9、印刷・PDF 可） | `slides` | [references/slides.md](references/slides.md) |
| 申請・承認、一覧と入力フォームなど、業務システムの画面のモック | `mockup` | [references/mockup.md](references/mockup.md) |

- グラフやメーターを入れるときは [references/charts.md](references/charts.md) を読む。どの種類でも同じ書き方で入る。
- 部品のマークアップは [references/components.md](references/components.md) のとおりに書く。クラス名を作らない。

## 2. 書き方の流れ

1. 読み手と、読み手に決めてほしいこと・知ってほしいことを 1 文にする。それを `h1`（スライドでは各 `h2`）とリード文にする。
2. 本文（`body.html`）だけを書く。`<html>`、`<head>`、`<style>`、CSS は書かない。素の `<table>` は、バンドラーが Fluent の Table にする。
3. グラフは `<div data-chart="…"><script type="application/json">{…}</script></div>` で書く。色は指定しない。
4. 画面の動きが要るとき（表の絞り込み、フォームの送信など）だけ、別の JS ファイルを書く。`document.createElement` と `textContent` で要素を作り、通信はしない。
5. 同梱のバンドラーで 1 つの HTML ファイルにする。
6. 標準エラーに `[anti-slop]` が出たら、本文を直してからもう一度バンドルする。

## 3. バンドル

```sh
node scripts/bundle.mjs \
  --type doc|dashboard|slides|mockup \
  --title "文書の題" \
  --input body.html \
  --output output.html \
  [--theme light|dark] \
  [--script behavior.js]
```

- 本文で使った部品の CSS だけを、Fluent UI React v9 のスタイルから訳した CSS から取り出して埋め込む。出力は 1 つの HTML ファイルで、画像や CSS の別ファイルも、外部への通信もない。
- `--theme` は Fluent の Web のライトテーマ（`webLightTheme`）とダークテーマ（`webDarkTheme`）。既定は `light`。グラフの色もテーマに合わせて替わる。一部だけを暗くするときは、その要素に `data-fluent-theme="dark"` を付ける（スライドの表紙など）。
- アイコンや、Fluent UI が自分で入れる中身（Checkbox のチェック、Select の矢印、MessageBar の意図のアイコン、Avatar の頭文字）はバンドラーが入れる。
- 本文は書き終えてから一度にバンドルする。細かい修正のたびに実行しない。

## 4. 文字と日本語の組み方（自動で入る）

- Web フォントは読み込まない。Segoe UI は配布できず、使えるのは利用者の端末にある字形だけだからである。字形の順は Fluent UI が日本語に使う並び（Yu Gothic UI、Meiryo UI、Meiryo）を先にし、macOS と iOS のヒラギノ角ゴシック、Segoe UI、Android などの Noto Sans JP を後に続ける。Windows では Microsoft 365 の日本語の画面と同じ字形で出る。
- 行頭に句読点や小さい「っ」が来ない改行（`line-break: strict`）、文節で折り返す改行（`word-break: auto-phrase`）、和文と英数字の間の空き（`text-autospace`）。
- 見出しだけ文字の詰め（`palt`）を入れ、本文は詰めない。
- 文の大きさは Fluent の型の段（`body1` 14px、`subtitle1` 20px、`title1` 32px など）。doc の本文だけは 16px／行の高さ 28px にする。漢字かなの文章は、`body1` の行の高さでは詰まりすぎるため。
- 数字は桁のそろう字形（`tabular-nums`）。表の数字の列は右寄せになる。

## 5. してはいけないこと

多くは、バンドルするときに `[anti-slop]` で知らせる。

- 影は Fluent の影のトークン（`var(--shadow2)` 〜 `var(--shadow64)`）だけにする。Card にはもう `shadow4` が付いている。ぼかしの大きい影、光るような影、グラデーション、文字の影を付けない。
- 角丸は Fluent の角丸のトークン（`var(--borderRadiusMedium)` など）だけにする。カードに太い片側の線（色の帯）を足さない。
- ブランドの青（`colorBrandBackground`）を広い面に塗らない。主ボタン、選択中の印、小さな強調にだけ使う。
- 見出しの上に英語の小見出し（`OVERVIEW` など）を置かない。
- 絵文字をアイコンの代わりに使わない。Fluent System Icons（`<svg data-icon="…">`）を使う。
- 色をじかに書かない（`#0f6cbd`、`rgb()` など）。UI の色は `--color*` のトークン、グラフの色は DataVizPalette だけ。
- 状態（達成・注意・未達）を色だけで示さない。Badge、MessageBar、Field の検証メッセージで、アイコンや言葉と一緒に示す。KPI の増減には矢印のアイコンを付ける。
- 文字の種類（`font-family`）を指定しない。
- 表には必ず `<thead>` を付ける。`h1` は 1 つにする（スライドを除く）。

## 6. 仕上げの確認

- [ ] `h1` とリード文だけで、何の文書で何を伝えたいかがわかる。
- [ ] 数字には単位と、何と比べた数字かが書いてある。グラフの題は「言えること」になっている。
- [ ] バンドルで `[anti-slop]` が 1 つも出ない。
- [ ] `--theme dark` でも読める（色をじかに書いていなければ、そのまま読める）。
- [ ] 幅 390px で横にはみ出さない（表はカードに組み替わるか、横にスクロールする）。スライドは全枚数を確かめる。
- [ ] 実在の顧客名・個人の連絡先・社外秘の数字をサンプルや例に書いていない。
