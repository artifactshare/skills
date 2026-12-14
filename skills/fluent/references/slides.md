# slides — 会議スライド（16:9）

Fluent 2 にはスライドの決まりがない。このスキルは Fluent のトークン（型の段、余白、色、影、テーマ）だけを使い、PowerPoint の標準表示のように、灰色の作業域（`colorNeutralBackground3`）の上に白いスライド（`colorNeutralBackground1` と `shadow4`）を置く 16:9 のスライドを組む。決まりを足した所は最後にまとめる。

## 骨組み

1 枚のスライドを `section.fj-slide` で書く。表紙は `fj-slide--cover` を付け、`data-fluent-theme="dark"` で暗いテーマの区画にできる。

```html
<section class="fj-slide fj-slide--cover" data-fluent-theme="dark">
  <p class="fj-slide__meta">2026年12月 経営会議</p>
  <h1>下期の営業施策と追加投資のお願い</h1>
  <p class="fj-slide__lead">新規開拓の商談化率を上げ、来期の売上 30億円を確実にします</p>
  <p class="fj-slide__meta">営業本部 経営企画グループ</p>
</section>

<section class="fj-slide">
  <h2>新規開拓に 2,400万円を追加し、来期の売上 30億円を確実にしたい</h2>
  <div class="fj-slide__body fj-cols fj-cols--3">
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
| `fj-cols fj-cols--2` | 2 等分（表とグラフを並べる） |
| `fj-cols fj-cols--3` | 3 等分（3 つの論点、3 つの数字、3 つの施策） |
| `fj-cols fj-cols--wide-left` | 左 2：右 1（左にグラフ、右に読み取れること） |

列は幅 768px 以下で 1 列になる。

## 大きな数字

```html
<div class="fj-slide__body fj-cols fj-cols--3">
  <div class="fui-Card fui-Card--large"><h3>売上高</h3><p class="fj-stat__value">12.4<span class="fj-stat__unit">億円</span></p><p class="fj-stat__label">計画 11.9億円を 4.2% 上回った</p></div>
  …
</div>
<p class="fj-slide__note">数字は 10月1日時点の販売管理システムから集計した。</p>
```

- 数字のスライドは、数字ごとに Card（`fui-Card fui-Card--large`）に入れる。Card は版面の下まで伸び、見出し（`h3`、何の数字か）が上端に、数字が下端にそろう。
- 数字と単位は分け、単位（億円、件、%）は `fj-stat__unit` に入れる。Card の中の数字は Fluent の型のいちばん大きな段（`display`、68px）になり、単位は `title2` になる。
- 数字には必ず、何と比べてどうかを `fj-stat__label` で添える。
- 出典や集計の時点は `fj-slide__note`（小さな添え書き）に書く。`fj-slide__lead` はスライドの結論を書く所で、出典には使わない。

## グラフ・表・進め方

- グラフは [charts.md](charts.md) と同じ JSON で書く。スライドでは描く高さが 320px になり、軸と凡例の文字が 14px になる。
- 表は素の `<table>` で書く（[doc.md](doc.md) と同じ）。スライドでは 16px で組まれる。行は 6 行までにする。
- 進め方（日程の順）は `ol.fj-steps` で書く。Fluent 2 には手順の部品（stepper）がないので、このスキルの CSS が Fluent のトークンで組む。いまの段階の `li` に `aria-current="step"` を付け、Badge で「本日」のように言葉を添える。

```html
<ol class="fj-steps" aria-label="進め方">
  <li class="fj-steps__item" aria-current="step"><span class="fj-steps__title">予算の承認<span class="fui-Badge fui-Badge--tint">本日</span></span><span class="fj-steps__when">12月の経営会議</span></li>
  <li class="fj-steps__item"><span class="fj-steps__title">専任の配置と委託先の決定</span><span class="fj-steps__when">1月中</span></li>
</ol>
```

- グラフは表紙（暗い区画）に置かない。グラフの色は資料全体の `--theme` で決まる。

## 見せ方

- 幅 768px より広い画面では 1 枚ずつ表示し、画面に合わせて 1280×720 を拡大・縮小する。← → ↑ ↓、PageUp / PageDown、Space、Home、End と、画面下のボタンでめくる。URL の `#3` で 3 枚目を開く。
- 幅 768px 以下（スマートフォン）では、すべてのスライドを縦に並べてスクロールで読む。
- 印刷すると 1 枚が 1 ページ（1280×720）になる。PDF にするときはブラウザの印刷を使う。

## Fluent に決まりがなく、このスキルで足したこと

- 1280×720 の版面、灰色の作業域に置く見せ方、幅 768px（48rem）でのスライド表示と縦並びの切り替え。
- 文字の大きさは Fluent の型の段から選んだ。表紙の `h1` は `display`（68px）、各スライドの `h2` は `title1`（32px）、列の見出し `h3` は `title3`（24px）、本文とリード文は `subtitle1` の大きさ（20px）、添え書きは `body1`（14px）、Card の中の大きな数字は `display`。
- 版面の使い方：本文は見出しのすぐ下から続け、リード文と添え書きはその下に続ける。Card を並べた列だけは版面の下まで伸ばす。
- 列の中のまとまり（見出し、段落、箇条書き）の間は 16px、箇条書きの項目の間は 12px にする（スマートフォンでは 12px と 8px）。項目の間をまとまりの間より狭くして、箇条書きの後の段落が項目の続きに見えないようにする。
- 表の題（`caption`）は、隣に並ぶグラフの題と同じ `subtitle1`（20px）にする。
- 進め方の `fj-steps`（番号の丸は `colorNeutralStroke1` の線、つなぐ線は `colorNeutralStroke2`、いまの段階はブランドの色）。
- 画面下のめくる操作は、Fluent の ProgressBar（square）と subtle の icon-only Button で組む。
