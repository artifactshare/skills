---
name: carbon
description: IBM の Carbon Design System（Apache-2.0）の公式の CSS・アイコン・Carbon Charts のパレットをそのまま使い、日本語の報告書・提案書・議事録・社内ガイド（doc）、月次 KPI ダッシュボード（dashboard）、16:9 の会議スライド（slides）、業務画面のモック（mockup）を、依存なしの単一 HTML として生成する独立サードパーティ製スキル。グラフは Carbon のデータ可視化の決まりに沿った静的な SVG で描く。
license: MIT
metadata:
  author: artifactshare
  version: "1.0.0"
---

# carbon — Carbon Design System で日本語の業務文書を作る

> Independent third-party skill maintained by Artifact Share. Not affiliated with, sponsored by, or endorsed by IBM. It bundles Apache-2.0 assets from the Carbon Design System (`@carbon/styles`, `@carbon/charts`, `@carbon/icons`) with their LICENSE files kept intact. IBM Plex is licensed under the SIL Open Font License.
> 本スキルは Artifact Share が公開する独立したサードパーティ製スキルで、IBM が提供・承認したものではありません。Carbon Design System の Apache-2.0 のアセットを、LICENSE を付けたまま同梱しています。

見た目に関わるものは、すべて Carbon の公式のアセットから取る。色・余白・文字の大きさは `--cds-*` のトークン、部品は Carbon のクラス、アイコンは @carbon/icons、グラフの色は Carbon Charts のパレット。Carbon に決まりがない所（日本語の改行、スライド）だけを、Carbon のトークンで足している。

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
2. 本文（`body.html`）だけを書く。`<html>`、`<head>`、`<style>`、CSS は書かない。素の `<table>`、`<ul>`、`<ol>` は、バンドラーが Carbon の部品にする。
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
  [--theme white|g10|g90|g100] \
  [--fonts google|none] \
  [--script behavior.js]
```

- 本文で使ったクラスの CSS だけを Carbon の CSS から取り出して埋め込む。出力は 1 つの HTML ファイルで、画像や CSS の別ファイルはない。
- `--theme` は Carbon の 4 つのテーマ。既定は `white`。暗い画面で見せるダッシュボードは `g100`。グラフの色はテーマに合わせて替わる。
- 文字は IBM Plex Sans JP（日本語）、IBM Plex Sans、IBM Plex Mono。既定（`--fonts google`）では Google Fonts から読み込む。社外に通信できない場所で開くときは `--fonts none` にし、ヒラギノ角ゴシック、游ゴシック、メイリオで表示する。
- 本文は書き終えてから一度にバンドルする。細かい修正のたびに実行しない。

## 4. 日本語の組み方（自動で入る）

- 行頭に句読点や小さい「っ」が来ない改行（`line-break: strict`）、文節で折り返す改行（`word-break: auto-phrase`）、和文と英数字の間の空き（`text-autospace`）。
- 見出しだけ文字の詰め（`palt`）を入れ、本文は詰めない。
- 文書の本文は 16px／行の高さ 24px（Carbon の `body-02`）。
- 数字は桁のそろう字形（`tabular-nums`）。表の数字の列は右寄せになる。

## 5. してはいけないこと

多くは、バンドルするときに `[anti-slop]` で知らせる。

- グラデーション、ネオンのような色、ぼかしの大きい影、文字の影を付けない。Carbon の面は平らで、高さは layer のトークンで表す。
- 角を丸めない（`border-radius`）。カードや Tile に太い片側の線（色の帯）を足さない。
- 見出しの上に英語の小見出し（`OVERVIEW` など）を置かない。
- 絵文字をアイコンの代わりに使わない。Carbon のアイコン（`<svg data-icon="…">`）を使う。
- 色をじかに書かない（`#0f62fe`、`rgb()` など）。UI の色は `--cds-*` のトークン、グラフの色は公式のパレットだけ。
- 状態（達成・注意・未達）を色だけで示さない。Icon indicator か Tag で、アイコンや言葉と一緒に示す。KPI の増減には矢印のアイコンを付ける。
- 表には必ず `<thead>` を付ける。`h1` は 1 つにする（スライドを除く）。

## 6. 仕上げの確認

- [ ] `h1` とリード文だけで、何の文書で何を伝えたいかがわかる。
- [ ] 数字には単位と、何と比べた数字かが書いてある。グラフの題は「言えること」になっている。
- [ ] バンドルで `[anti-slop]` が 1 つも出ない。
- [ ] 幅 390px で横にはみ出さない（表はカードに組み替わるか、横にスクロールする）。スライドは全枚数を確かめる。
- [ ] 実在の顧客名・個人の連絡先・社外秘の数字をサンプルや例に書いていない。
