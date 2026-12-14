# dashboard — 月次 KPI ダッシュボード

`--type dashboard` は、Carbon の 2x Grid（16 列）に Tile を並べる。Tile は layer の背景（`--cds-layer`）で、ページの背景から一段だけ浮く。グラフの書き方は [charts.md](charts.md) を読む。

## 骨組み

```html
<header class="cj-dash__header cds--css-grid">
  <div class="cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-16 cj-dash__heading">
    <h1>営業本部 月次KPI</h1>
    <p class="cj-dash__meta">2026年11月分・12月3日更新・金額の単位は百万円</p>
  </div>
  <div class="cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-16 cj-dash__toolbar">
    <!-- Content switcher、Select、Date picker などの絞り込み -->
  </div>
</header>

<main class="cds--css-grid cds--css-grid--condensed cds--css-grid--with-row-gap cj-dash__grid">
  <!-- KPI の Tile、グラフの Tile、表 -->
</main>
```

- 列の幅はすべての Tile に `cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-N` で書く。`md` を 8（全幅）にすると、幅 1056px 未満では 1 列に並ぶ。
- 1 行の `lg` の列数の合計を 16 にする。よく使う組み合わせは KPI 4+4+4+4、グラフ 8+8、6+5+5、表 16。
- ヘッダーには、何の期間のデータか、いつ更新したか、単位を必ず書く。

## KPI の Tile

```html
<section class="cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-4 cds--tile cj-kpi" aria-labelledby="kpi-sales">
  <h2 class="cj-kpi__label" id="kpi-sales">売上高</h2>
  <p class="cj-kpi__value">238<span class="cj-kpi__unit">百万円</span></p>
  <p class="cj-kpi__delta"><svg data-icon="arrow--up" width="16" height="16"></svg>前月比 +5.3%</p>
  <div class="cds--icon-indicator"><svg data-icon="checkmark--filled" width="16" height="16" class="cds--icon-indicator--succeeded"></svg>計画 230 を達成</div>
  <div data-chart="sparkline"><script type="application/json">{"values": [202, 208, 214, 231, 226, 238], "ariaLabel": "6月から11月の売上高 202、208、214、231、226、238 百万円"}</script></div>
</section>
```

- 増減（`cj-kpi__delta`）には矢印のアイコン（`arrow--up` / `arrow--down`）と符号付きの数字を書く。増減の色は付けない。良い・悪いは数字の向きでは決まらない（解約率は上がると悪い）。
- 良い・悪いは Carbon の Icon indicator で、アイコンと言葉の両方で示す。`succeeded`（達成）、`caution-minor`（注意）、`caution-major`（警告）、`failed`（要対応）、`in-progress`、`pending`、`not-started`、`informative` の 8 種。アイコンの名前は [components.md](components.md) の対応表のとおりにする。
- Sparkline には `ariaLabel` で値の並びを書く。

## グラフの Tile

```html
<section class="cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-8 cds--tile">
  <div data-chart="bar"><script type="application/json">{ … }</script></div>
</section>
```

- グラフの題は「何が言えるか」を書く（例：「新規受注は3部門とも計画を下回った」）。単位は題の末尾に（百万円）のように書くか、`unit` で値に付ける。
- 1 つの Tile にグラフを縦に 2 つ置くときは、Tile に `cj-dash__stack` を足す（例：Meter と Proportional meter）。
- グラフの色は系列の数で決まる。色を指定しない。

## 表は Tile に入れない

表は Tile の中に入れず、Carbon の Table container をそのままグリッドの列にする。

```html
<section class="cds--css-grid-column cds--sm:col-span-4 cds--md:col-span-8 cds--lg:col-span-16 cds--data-table-container" aria-labelledby="table-title">
  <div class="cds--data-table-header">
    <div class="cds--data-table-header__content">
      <h2 class="cds--data-table-header__title" id="table-title">担当者別の実績（11月）</h2>
      <p class="cds--data-table-header__description" id="table-count">8人を表示しています</p>
    </div>
  </div>
  <section role="group" aria-label="表の絞り込み" class="cds--table-toolbar">
    <div class="cds--toolbar-content"><!-- inline の Select や Search --></div>
  </section>
  <table> … </table>
</section>
```

- 状況の列は Icon indicator か Tag で、言葉を必ず入れる。

## 月次と四半期の切り替え

Content switcher の各ボタンの `aria-controls` に、切り替える panel の id を空白区切りで並べる。2 つ目以降の panel には `hidden` を付けておく。切り替えは同梱の実行時スクリプトが行い、`--script` は要らない。

ヘッダーに置いた切り替えは、ページ全体が切り替わるように見える。一部のグラフだけを切り替えるときは、`cds--label` の見える label に、どのグラフが切り替わるかを書く（KPI の Tile やヘッダーの期間は変わらないため）。

```html
<div class="cds--form-item">
<span class="cds--label" id="unit-label">売上高のグラフの集計単位</span>
<div role="tablist" aria-labelledby="unit-label" class="cds--content-switcher cds--content-switcher--sm">
  <button type="button" role="tab" aria-selected="true" tabindex="0" aria-controls="trend-month mix-month" class="cds--content-switcher-btn cds--content-switcher--selected"><span class="cds--content-switcher__label">月次</span></button>
  <button type="button" role="tab" aria-selected="false" tabindex="-1" aria-controls="trend-quarter mix-quarter" class="cds--content-switcher-btn"><span class="cds--content-switcher__label">四半期</span></button>
</div>
</div>
…
<div id="trend-month" role="tabpanel" aria-label="月次"> グラフ </div>
<div id="trend-quarter" role="tabpanel" aria-label="四半期" hidden> グラフ </div>
```

切り替えのたびに `document` へ `cj-select` イベントが届く（`event.detail.tab` が押されたボタン）。表の絞り込みなど、それ以外の動きは `--script` で足す。

## バンドル

```sh
node scripts/bundle.mjs --type dashboard --title "営業本部 月次KPI" --input body.html --output dashboard.html [--theme g100] [--script filter.js]
```

暗い画面で見せるときは `--theme g100`（または `g90`）にする。グラフの色は Carbon Charts の暗いテーマ用のパレットに自動で替わる。
