---
name: standard-doc
description: 社内標準の見た目と書き方で、報告書・提案書・手順ガイドを外部依存のない単一 HTML で作る。「社内資料を作って」「報告書をまとめて」「提案書にして」「ガイドを書いて」と頼まれたときに使う。会社が色・フォント・ロゴ・章立て・表記ルールを書き換えて自社の標準にするスターター。
license: MIT
metadata:
  author: artifactshare
  version: "1.1.0"
---

# standard-doc — 社内標準 HTML 資料

報告書・提案書・手順ガイドを、会社で決めた見た目と章立ての単一 HTML ファイルで作る。

## 会社に合わせて変える所

このスキルはスターター。次を自社の内容に書き換えると、そのまま社内標準になる。

1. **見た目**：[references/template.html](references/template.html) の `<style>` 先頭、「会社に合わせて変える所」の変数（基本色 1 色、文字色、罫線、背景、フォント）。ロゴは `.brand` の中を `<img src="data:image/svg+xml;base64,..." alt="社名">` にする（高さ 28px で表示）。
2. **章立て**：`references/skeleton-*.html` の 3 つ。自社でよく作る資料の骨組みを足し、使わないものを消す。下の表も合わせる。
3. **書き方**：[references/style-rules.md](references/style-rules.md) の表記ルール。

## 手順

1. 依頼から資料の種類・読み手・結論を決める。依頼に書かれていないことを推測したら、骨組みの「前提」に書く。推測がなければ「前提」を消す。
2. [references/template.html](references/template.html) を写し、`<main>` の中に種類に合う骨組みの中身を入れる。

   | 種類 | 骨組み | 章（この順） |
   |---|---|---|
   | 報告書 | [skeleton-report.html](references/skeleton-report.html) | 要旨 → 背景 → 結果 → 考察 → 次の対応 |
   | 提案書 | [skeleton-proposal.html](references/skeleton-proposal.html) | 要旨 → 判断してほしいこと → 課題 → 提案内容 → 費用と効果 → 進め方 |
   | 手順ガイド | [skeleton-guide.html](references/skeleton-guide.html) | 要旨 → 目的と対象者 → 事前準備 → 手順 → よくある質問 → 問い合わせ先 |

3. [references/style-rules.md](references/style-rules.md) に沿って本文を書き、`{{ }}` をすべて埋める。`<style>` は変えない。外部の CSS・フォント・画像・スクリプトを読み込まない。

## 書き方の決まり

- 要旨は 3 行以内。結論から書く。提案書は要旨の最後に「何を・いつまでに決めてほしいか」を書く。
- `h2` は骨組みの章名のまま変えない（読む人が毎回同じ場所を探せるように）。言い切りは各章の 1 文目と `h3` に書く（「売上の推移」ではなく「売上は 3 か月続けて増えた」）。
- 表の数値列は `class="num"`、単位は見出しに `<span class="unit">（万円）</span>` で書く。出典と時点を表の下に書く。

## 仕上げの確認

保存する前に、次をすべて確かめる。

- `{{` と `<!-- 記入メモ` が 1 つも残っていない。
- 種類の章がすべて、上の表の順で `h2` にある。
- 要旨と「判断してほしいこと」の数字が、すべて本文の章にも出てくる。
- 横 390px の画面で、ページが横にはみ出さない（広い表は表の枠の中だけで横に動く）。
