# dashboard — 月次 KPI ダッシュボード

`--type dashboard` は、ページの背景を `colorNeutralBackground2` にし、その上に Fluent の Card（`colorNeutralBackground1` と `shadow4`）を 12 列のグリッドで並べる。Card の filled の見た目は、一段暗い背景の上に置く前提だからである。グラフの書き方は [charts.md](charts.md) を読む。

## 骨組み

```html
<div class="fj-dash">
  <header class="fj-dash__header">
    <div class="fj-dash__heading">
      <h1>営業本部 月次KPI</h1>
      <p class="fj-dash__meta">2026年11月分・12月3日更新・金額の単位は百万円</p>
    </div>
    <div class="fj-dash__toolbar">
      <!-- TabList、Select などの絞り込み（Field で label を付ける） -->
    </div>
  </header>

  <main class="fj-dash__grid">
    <!-- KPI の Card、グラフの Card、表の Card -->
  </main>
</div>
```

- 並べ方は Fluent 2 の Web のブレークポイントに合わせる。幅 768px 以下は 1 列、769〜1023px は KPI の Card が 2 つずつで、ほかの Card は全幅、1024px（x-large）以上で下の列の数になる。
- 1024px 以上の列の数は Card に `fj-span-3`、`fj-span-4`、`fj-span-5`、`fj-span-6`、`fj-span-7`、`fj-span-8`、`fj-span-12` のどれかで書く。書かなければ KPI の Card（`fj-kpi`）は 3、ほかは 6 になる。1 行の合計を 12 にする。よく使う組み合わせは KPI 3+3+3+3、グラフ 6+6、4+4+4、表 12。
- ヘッダーには、何の期間のデータか、いつ更新したか、単位を必ず書く。

## KPI の Card

```html
<section class="fui-Card fui-Card--large fj-kpi" aria-labelledby="kpi-sales">
  <h2 class="fj-kpi__label" id="kpi-sales">売上高</h2>
  <p class="fj-kpi__value">238<span class="fj-kpi__unit">百万円</span></p>
  <p class="fj-kpi__delta"><svg data-icon="arrow_trending" width="16"></svg>前月比 +5.3%</p>
  <span class="fui-Badge fui-Badge--tint fui-Badge--success"><span class="fui-Badge__icon"><svg data-icon="checkmark_circle_filled" width="1em"></svg></span>計画 230 を達成</span>
  <div data-chart="sparkline"><script type="application/json">{"values": [202, 208, 214, 231, 226, 238], "ariaLabel": "6月から11月の売上高 202、208、214、231、226、238 百万円"}</script></div>
</section>
```

- 数字は `title1`（32px）、単位はそれより小さく出る。
- 増減（`fj-kpi__delta`）には矢印のアイコン（`arrow_trending` / `arrow_trending_down`）と符号付きの数字を書く。増減の色は付けない。良い・悪いは数字の向きでは決まらない（解約率は上がると悪い）。
- 良い・悪いは Badge（tint）で、アイコンと言葉の両方で示す。

| 状態 | Badge の色 | アイコン |
|---|---|---|
| 達成・良好 | `fui-Badge--success` | `checkmark_circle_filled` |
| 注意 | `fui-Badge--warning` | `warning_filled` |
| 未達・要対応 | `fui-Badge--danger` | `error_circle_filled` |
| 情報・未着手 | `fui-Badge--informative` | `info_filled` |

- Sparkline は Fluent UI React Charts の Sparkline と同じ 80×20px。`ariaLabel` で値の並びを書く。

## グラフの Card

```html
<section class="fui-Card fui-Card--large fj-span-6">
  <div data-chart="bar"><script type="application/json">{"title": "部門別の売上高（百万円）", "level": 2, … }</script></div>
</section>
```

- Card は `fui-Card--large`（中の余白 16px、角丸 `borderRadiusLarge`）にする。
- グラフの題は「何が言えるか」を書く（例：「新規受注は3部門とも計画を下回った」）。ダッシュボードでは題が見出しの `h2` になる。
- 1 つの Card にグラフを縦に 2 つ置くときは、Card に `fj-dash__stack` を足す（例：メーターと比例メーター）。
- グラフの色は系列の数で決まる。色を指定しない。

## 表の Card

```html
<section class="fui-Card fui-Card--large fj-span-12" aria-labelledby="table-title">
  <div class="fj-tile__header">
    <div>
      <h2 class="fj-tile__title" id="table-title">担当者別の実績（11月）</h2>
      <p class="fj-tile__description" id="table-count" aria-live="polite">8人を表示しています</p>
    </div>
    <div class="fui-Field">
      <label class="fui-Label fui-Field__label" for="dept">部門</label>
      <span class="fui-Select"><select id="dept" class="fui-Select__select"> … </select><span class="fui-Select__icon"></span></span>
    </div>
  </div>
  <table> … </table>
</section>
```

- 人の名前の列は TableCellLayout と Avatar（[components.md](components.md)）で書ける。日本語の名前の Avatar は、Fluent UI と同じく頭文字ではなく人のアイコンになる。
- 状況の列は Badge で、言葉を必ず入れる。

## 月次と四半期の切り替え

TabList（`fui-Tab--subtle fui-Tab--small`）の各 Tab の `aria-controls` に、切り替える panel の id を空白区切りで並べる。2 つ目以降の panel には `hidden` を付けておく。切り替えは同梱の実行時スクリプトが行い、`--script` は要らない。Fluent 2 には区切りボタン（segmented control）がないので、表示の切り替えは TabList で書く。

ヘッダーに置いた切り替えは、ページ全体が切り替わるように見える。一部のグラフだけを切り替えるときは、Field の label に、どのグラフが切り替わるかを書く。

```html
<div class="fui-Field">
  <span class="fui-Label fui-Field__label" id="unit-label">グラフの集計単位</span>
  <div class="fui-TabList" role="tablist" aria-labelledby="unit-label">
    <button type="button" role="tab" class="fui-Tab fui-Tab--subtle fui-Tab--small" aria-selected="true" tabindex="0" aria-controls="trend-month mix-month"><span class="fui-Tab__content">月次</span></button>
    <button type="button" role="tab" class="fui-Tab fui-Tab--subtle fui-Tab--small" aria-selected="false" tabindex="-1" aria-controls="trend-quarter mix-quarter"><span class="fui-Tab__content">四半期</span></button>
  </div>
</div>
…
<div id="trend-month" role="tabpanel" aria-label="月次"> グラフ </div>
<div id="trend-quarter" role="tabpanel" aria-label="四半期" hidden> グラフ </div>
```

切り替えのたびに `document` へ `cj-select` イベントが届く（`event.detail.tab` が押された Tab）。表の絞り込みなど、それ以外の動きは `--script` で足す。

## バンドル

```sh
node scripts/bundle.mjs --type dashboard --title "営業本部 月次KPI" --input body.html --output dashboard.html [--theme dark] [--script filter.js]
```

暗い画面で見せるときは `--theme dark` にする。グラフの色は DataVizPalette の暗いテーマ用の値に自動で替わる。

## Fluent に決まりがなく、このスキルで足したこと

- ダッシュボードのページの組み方（背景、12 列のグリッド、KPI の Card の中の並び）。Fluent 2 にはダッシュボードのテンプレートがない。
- KPI の数字・単位・増減の大きさ。どれも Fluent の型の段から選んだ。
