# slides — 会議スライド（16:9）

Carbon にはスライドの決まりがない。このスキルは Carbon のトークン（文字の大きさ、余白、色、テーマ）だけを使って 16:9 のスライドを組む。決まりを足した所は最後にまとめる。

## 骨組み

1 枚のスライドを `section.cj-slide` で書く。表紙は `cj-slide--cover` を付け、`cds--g100` で暗いテーマの区画にする。

```html
<section class="cj-slide cj-slide--cover cds--g100">
  <p class="cj-slide__meta">2026年12月 経営会議</p>
  <h1>下期の営業施策と追加投資のお願い</h1>
  <p class="cj-slide__lead">新規開拓の商談化率を上げ、来期の売上 30億円を確実にします</p>
  <p class="cj-slide__meta">営業本部 経営企画グループ</p>
</section>

<section class="cj-slide">
  <h2>新規開拓に 2,400万円を追加し、来期の売上 30億円を確実にしたい</h2>
  <div class="cj-slide__body cj-cols cj-cols--3">
    <div><h3>いまの状況</h3><p>…</p></div>
    <div><h3>打ち手</h3><p>…</p></div>
    <div><h3>お願いしたいこと</h3><p>…</p></div>
  </div>
</section>
```

- `h1` は表紙だけに書く。2 枚目からは `h2` に、そのスライドで言いたいことを 1 文で書く（「売上の推移」ではなく「伸びは既存顧客の追加受注が支えた」）。
- 1 枚のスライドに載せるのは、`h2` と、列にして 3 つまでのまとまり。収まらないときはスライドを分ける。
- 表紙以外のスライドの下には、資料の題（`--title`）とページ番号が自動で入る。
- 8〜12 枚を目安にする。最後のスライドには、決めてほしいことと次の予定を書く。

## 列

| クラス | 並び |
|---|---|
| `cj-cols cj-cols--2` | 2 等分（表とグラフを並べる） |
| `cj-cols cj-cols--3` | 3 等分（3 つの論点、3 つの数字、3 つの施策） |
| `cj-cols cj-cols--wide-left` | 左 2：右 1（左にグラフ、右に読み取れること） |

列は幅 768px 以下で 1 列になる。

## 大きな数字

```html
<div class="cj-slide__body cj-cols cj-cols--3">
  <div class="cds--tile"><h3>売上高</h3><p class="cj-stat__value">12.4<span class="cj-stat__unit">億円</span></p><p class="cj-stat__label">計画 11.9億円を 4.2% 上回った</p></div>
  …
</div>
<p class="cj-slide__note">数字は 10月1日時点の販売管理システムから集計した。</p>
```

- 数字のスライドは、数字ごとに `div.cds--tile` に入れる。Tile は版面の下まで伸び、見出し（`h3`、何の数字か）が上端に、数字が下端にそろう。数字だけを並べて下に空いた帯を作らない。
- 数字と単位は分け、単位（億円、件、%）は `cj-stat__unit` に入れる。Tile の中の数字は大きく（display-04 の lg の段）なり、単位は小さくなる。
- 数字には必ず、何と比べてどうかを `cj-stat__label` で添える。
- 出典や集計の時点は `cj-slide__note`（小さな添え書き）に書く。`cj-slide__lead` はスライドの結論を書く所で、出典には使わない。

## グラフ・表・進め方

- グラフは [charts.md](charts.md) と同じ JSON で書く。スライドでは描く高さが 320px になり、凡例は上に出る。
- 表は素の `<table>` で書く（[doc.md](doc.md) と同じ）。行は 6 行までにする。
- 進め方は Carbon の Progress indicator を縦にして書く（[components.md](components.md)）。スライドでは押しても何も起きないので、手順は `button` ではなく `div` で書く。
- グラフは表紙（`cds--g100` の区画）に置かない。グラフの色は資料全体の `--theme` で決まる。

## 見せ方

- 幅 768px より広い画面では 1 枚ずつ表示し、画面に合わせて 1280×720 を拡大・縮小する。← → ↑ ↓、PageUp / PageDown、Space、Home、End と、画面下のボタンでめくる。URL の `#3` で 3 枚目を開く。
- 幅 768px 以下（スマートフォン）では、すべてのスライドを縦に並べてスクロールで読む。
- 印刷すると 1 枚が 1 ページ（1280×720）になる。PDF にするときはブラウザの印刷を使う。

## Carbon に決まりがなく、このスキルで足したこと

- 1280×720 の版面と、幅 768px（48rem）でのスライド表示と縦並びの切り替え。768px は Carbon のブレークポイント（md 672px、lg 1056px）にはない。
- 見出しの大きさ：表紙の `h1` は `heading-07`、各スライドの `h2` は `heading-06`、本文は `heading-03`、リード文は `expressive-paragraph-01`、添え書きは `body-compact-01`、大きな数字は `heading-07`（Tile の中では `display-04` の lg の段 92px）。
- 版面の使い方：本文は見出しのすぐ下から続け、リード文と添え書きはその下に続ける。Tile を並べた列だけは版面の下まで伸ばす。
- 画面下のめくる操作は、Carbon の Progress bar（small）と ghost の icon-only button で組む。
