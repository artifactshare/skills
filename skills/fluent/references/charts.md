# charts — グラフとメーター

グラフは JSON で書き、バンドラーが静的な SVG に描く。Fluent UI React Charts（`@fluentui/react-charts` 9.3）の JavaScript は使わず、その形（棒の幅、角の丸み、線の太さ、凡例、軸）と色（DataVizPalette）をそのまま写している。読み込み後に動くものはなく、ツールチップもない。値は各グラフの「データ表」ボタンで表として読める。

```html
<div data-chart="bar"><script type="application/json">
{"title": "月別の売上高（百万円）", "labels": ["4月", "5月", "6月"], "series": [{"name": "売上高", "values": [190, 196, 202]}], "categoryTitle": "月"}
</script></div>
```

`data-chart` の種類は `bar`、`line`、`area`、`combo`、`donut`、`meter`、`sparkline` の 7 つ。

## グラフの選び方

| 伝えたいこと | 種類 | 書き方 | Fluent UI React Charts の部品 |
|---|---|---|---|
| 項目の大小を比べる | 棒（縦） | `bar` | VerticalBarChart |
| 項目名が長い、項目が多い、順位 | 棒（横） | `bar` ＋ `"horizontal": true` | HorizontalBarChartWithAxis |
| 計画と実績など、2〜3 系列を並べて比べる | 集合棒 | `bar` に系列を 2 つ以上 | GroupedVerticalBarChart |
| 合計とその内訳の推移 | 積み上げ棒 | `bar` ＋ `"stacked": true` | VerticalStackedBarChart |
| 時間による変化 | 折れ線 | `line` | LineChart |
| 量の推移を強調する、内訳の量の推移 | 面 | `area`（系列が 2 つ以上なら積み上げ） | AreaChart |
| 金額と率など単位の違う 2 つの指標 | 棒と折れ線 | `combo` | VerticalBarChart ＋ 線（第 2 軸） |
| 全体に占める割合（5 項目まで） | ドーナツ | `donut` | DonutChart |
| 目標に対する進み具合 | メーター | `meter` ＋ `value` | HorizontalBarChart（1 本、基準の三角） |
| 上限に対する内訳 | 比例メーター | `meter` ＋ `items` | HorizontalBarChart（積み上げ） |
| KPI の Card の中の小さな推移 | スパークライン | `sparkline` | Sparkline |

割合の比べ合いでも、項目が 6 つ以上ならドーナツではなく横棒にする。

## Fluent のデータ可視化の決まりで守ること

- **色は DataVizPalette の順に決まる。** 色を指定しない。1 つ目の系列が `color1`、2 つ目が `color2` … と、Fluent UI React Charts の `getNextColor` と同じ順に 40 色を使う。`--theme dark` では同じ順の暗いテーマ用の値に替わる。
- **状態の色（success、warning、error）は状態にだけ使う。** 系列の色に使わない。メーターの `status` だけが DataVizPalette の状態の色になり、必ずアイコンと言葉が付く。
- **棒は 0 から描く。** 棒・面・積み上げは常に 0 が基準。折れ線だけは `"includeZero": false` で 0 を省ける。
- **棒の幅は 16px、角の丸みは 3px。** 項目が少なくても太くしない。積み上げの区切りは 2px 空ける。
- **線は 4px で端が丸い。** 面は 70% の濃さで塗り、縁の線は 3px。
- **凡例は系列が 2 つ以上のときだけ、グラフの下に出る。** 12px の色の四角と名前。ドーナツでは中央にそろう。`"legend": "none"` で消せる。
- **軸の文字は `colorNeutralForeground1`、目盛りと格子の線はその 20% の濃さ。** 軸の線は引かない。目盛りは日本語の桁（万・億）で短くし、切りのよい数にそろえる。
- **データ表がつく。** すべてのグラフ（スパークラインを除く）に、同じ値の表が見えない形で入り、「データ表」ボタンで開く。読み上げソフトはこの表を読む。
- **数字は 3 桁区切り。** 負の数は「−」で書く。小数の桁は `decimals` で揃える。

## 共通の項目

| 項目 | 意味 |
|---|---|
| `title` | グラフの題。見出しとして読み上げられる。言えることを書く（例：「新規受注は3部門とも計画を下回った」） |
| `level` | 題の見出しのレベル。既定は doc・slides・mockup が 3、dashboard が 2 |
| `labels` | 項目（横軸）の名前の配列 |
| `series` | `[{"name": "既存顧客", "values": [166, 170]}]`。値がない所は `null` |
| `categoryTitle` | データ表の 1 列目の見出し（例：「月」） |
| `valueTitle` | データ表の値の列の見出し（例：「件数」）。系列名がないときに使う。省くと単位から決める（件→件数、円→金額、%→割合） |
| `unit` | 値の後ろに付ける単位（例：`"%"`、`"件"`）。値ラベルとデータ表に付く |
| `decimals` | 小数の桁数 |
| `yTitle` | 縦軸の題（単位）。軸の上に横書きで出る |
| `xTitle` | 横棒の横軸の題 |
| `values` | 棒の上に値を出すか。系列が 1 つの棒と積み上げ棒（合計を出す）だけで効く。既定は系列 1 つなら出す |
| `target` | `{"value": 25, "label": "下期の目標 25%"}`。目標の横線を引く |
| `includeZero` | 折れ線と combo の右軸で `false` にすると 0 を含めない |
| `height` | 描く高さ（px）。既定は doc 240、dashboard 220、slides 320、mockup 200 |
| `legend` | `"none"` で凡例を消す |
| `note` | 出典などの注記。グラフの下に出る |
| `ariaLabel` | `title` がないときの読み上げ用の名前 |

## 種類ごとの項目

**combo**（棒と折れ線）

```json
{"title": "売上高と粗利率", "labels": ["6月", "7月"], "bars": [{"name": "売上高（百万円）", "values": [202, 208]}], "lines": [{"name": "粗利率（%）", "values": [39.6, 40.4]}], "yTitle": "百万円", "y2Title": "%", "unit2": "%", "includeZero": false}
```

`y2Title` か `unit2` を書くと、折れ線は右の軸で読む。凡例では折れ線の印が細い線になる。

**donut**

```json
{"title": "進行中の商談 96件の段階", "items": [{"label": "初回面談", "value": 42}, {"label": "提案", "value": 28}], "unit": "件", "centerLabel": "件", "categoryTitle": "段階"}
```

中央には合計（`total` で上書きできる）と `centerLabel` が出る。弧の外に割合のラベルが付く（Fluent の `showLabelsInPercent`）。15 度（約 4%）に満たない弧にはラベルを付けない。

**meter**（メーター）

```json
{"title": "年間売上目標の達成率", "label": "達成率", "value": 62, "max": 100, "unit": "%", "peak": 67, "peakLabel": "11月末の計画", "status": "warning", "statusLabel": "計画を5pt下回る"}
```

- 12px の棒で、値の残りは `colorBackgroundOverlay` の灰色になる（HorizontalBarChart の 1 本の棒と同じ）。右上に「値 / 最大」が出る。
- `peak` を書くと、棒の上に基準の三角（HorizontalBarChart の benchmark）が付く。
- `status` は `success`、`warning`、`danger`。棒が状態の色になり、下にアイコンと言葉が出る。`"ranges": [{"upTo": 50, "status": "danger"}, {"upTo": 80, "status": "warning"}, {"upTo": 100, "status": "success"}]` と書けば値から決まる。

**meter**（比例メーター）

```json
{"title": "営業担当の稼働時間（11月）", "label": "稼働時間", "items": [{"label": "商談", "value": 420}, {"label": "移動", "value": 160}], "total": 880, "unit": "時間"}
```

区切りは 3px 空ける。`total` が合計より大きいと、残りは灰色になる。

**sparkline**

```json
{"values": [202, 208, 214, 231, 226, 238], "ariaLabel": "6月から11月の売上高 202、208、214、231、226、238 百万円"}
```

80×20px、2px の線と 20% の濃さの面。軸も題もないので、`ariaLabel` に期間と値を書く。

## Fluent に決まりがなく、このスキルで足したこと

- 軸と値のラベルは 12px（`caption1Strong`）にする。Fluent UI React Charts の軸の文字は 10px（`caption2Strong`）だが、10px の漢字は読みにくい。スライドでは 14px にする。
- グラフの題は Card の見出しのように左に置き、`subtitle2`（16px）にする。Fluent UI React Charts の題（ChartTitle）は中央の小さな文字で、題に「言えること」を書くこのスキルの使い方には小さすぎる。
- グラフの題は見出しなので、`h1`〜`h6` と同じく行の長さをそろえて折り返し（`text-wrap: balance`）、括弧などの約物を詰める（`palt`）。題の最後の「（%）」だけが次の行に落ちることがない。表の `caption` も同じ。
- 縦軸の題は、日本語を横に倒さないよう、軸の上に横書きで置く。
- 目標線（`target`）は `colorNeutralForeground2` の破線にしてラベルを付ける。Fluent UI React Charts には目標線の決まりがない。状態の色は目標の線には使わない。
- 値ラベルには背景色の縁取りを付け、格子の線と重なっても読めるようにする。横棒の値ラベルは棒の右に専用の列を取る。
- 幅の狭い画面では、項目のラベルを 1 つおきに隠し（Fluent の `hideTickOverlap`）、棒を細くする。
- メーターの状態はアイコンと言葉で棒の下に出す。
- 折れ線と面は、点と点を直線で結ぶ。Fluent UI React Charts の AreaChart は、単体で使うと点を通らない曲線（d3 の `curveBasis`）が既定だが、DeclarativeChart（Plotly の JSON から描く経路）の既定は直線で、このスキルは値を正しく読める直線にそろえる。
