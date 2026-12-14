# components — Fluent の部品の正確なマークアップ

ここのクラス名は Fluent UI React v9 が部品の要素に付ける名前（`fui-Button`、`fui-Button__icon` …）そのものである。React は見た目の違い（appearance、size、shape など）を名前のない CSS のクラスで付けるので、このスキルでは同じ違いを `fui-部品名--値` のクラスで書く（例：`<Button appearance="primary" size="small">` は `fui-Button fui-Button--primary fui-Button--small`）。各値の CSS は、`@fluentui/react-*` の公式のスタイル（`*.styles.raw.js`、MIT）を CSS に訳したものである。どの部品をどの版から訳したかは `assets/fluent-components/sources.json` にある。

- 値を書かなければ、その部品の既定の値（Button なら `secondary`、`medium`、`rounded`）になる。
- `fui-` と `fj-` で始まるクラスのうち、Fluent にもこのスキルの CSS にもないものを書くと、バンドラーが `[anti-slop] unknown class` で知らせる。クラス名を作らない。
- 選ばれている・開いている・無効などの状態は、クラスではなく属性で書く（`aria-selected="true"`、`aria-expanded="true"`、`aria-current="page"`、`disabled`、`aria-invalid="true"`）。Fluent UI と同じく CSS がその属性を読む。

## アイコン

```html
<svg data-icon="add" width="20"></svg>
<svg data-icon="checkmark_circle_filled" width="16"></svg>
<svg data-icon="warning_filled" width="1em" aria-label="注意"></svg>
```

- バンドラーが Fluent System Icons（`@fluentui/svg-icons`）の形に置き換え、`fill="currentColor"` で文字の色になる。
- 幅は 16、20、24 のどれか。`1em` は 20 の形を、置いた所の文字の大きさで描く（Badge の中など、Fluent UI React のアイコンが大きさを指定しないときと同じ）。12 は Field の検証メッセージのアイコンだけに使う。
- 名前の後ろに `_filled` を付けると塗りの形になる。NavItem と Tab のアイコンは、選ばれると自動で塗りの形に替わる。
- 飾りのアイコンには `aria-label` を付けない（読み上げない）。意味を持つアイコンだけに `aria-label` を付ける。
- 絵文字をアイコンの代わりに使わない。

使えるアイコン（線の形、16・20・24。`task_list_ltr` は 20・24）：

`add` `airplane` `alert` `approvals_app` `apps` `arrow_clockwise` `arrow_down` `arrow_download` `arrow_export_ltr` `arrow_left` `arrow_right` `arrow_sort_down` `arrow_sort_up` `arrow_sync` `arrow_trending` `arrow_trending_down` `arrow_up` `arrow_upload` `attach` `board` `book_open` `briefcase` `building` `calendar_clock` `calendar_ltr` `calendar_month` `chat` `checkmark` `checkmark_circle` `chevron_down` `chevron_left` `chevron_right` `chevron_up` `clipboard_task` `clipboard_text_ltr` `clock` `comment_multiple` `copy` `data_bar_vertical` `data_line` `data_pie` `data_trending` `delete` `dismiss` `dismiss_circle` `document` `document_bullet_list` `document_checkmark` `document_text` `edit` `error_circle` `eye` `filter` `flag` `folder` `globe` `grid` `home` `hourglass_half` `info` `laptop` `lightbulb` `link` `location` `lock_closed` `mail` `money` `more_horizontal` `more_vertical` `navigation` `note` `open` `panel_left` `people` `people_team` `person` `phone` `print` `question_circle` `receipt` `search` `send` `settings` `shield_checkmark` `star` `subtract` `table` `target` `task_list_ltr` `text_bullet_list_ltr` `timer` `vehicle_car` `video` `wallet` `warning`

塗りの形（20。★は 16 も、☆は 12 と 16 もある）：

`alert_filled` `apps_filled` `board_filled` `calendar_ltr_filled` `chat_filled` `checkmark_circle_filled`☆ `checkmark_filled`☆ `circle_filled` `clipboard_task_filled` `data_bar_vertical_filled` `diamond_dismiss_filled`☆ `dismiss_circle_filled` `document_filled` `error_circle_filled` `folder_filled` `grid_filled` `home_filled` `info_filled`★ `money_filled` `people_filled` `person_filled` `receipt_filled` `settings_filled` `square_filled`☆ `star_filled` `task_list_ltr_filled` `warning_filled`☆

在席の印（PresenceBadge が使う、16）：`presence_available_filled` `presence_away_filled` `presence_busy_filled` `presence_dnd_filled` `presence_offline` `presence_oof` `presence_unknown` `presence_blocked`

## テーマの区画

ページ全体のテーマは `--theme light|dark` で決める。一部だけを別のテーマにするときは、その要素に `data-fluent-theme="dark"`（または `"light"`）を付ける。FluentProvider を入れ子にしたときと同じく、その要素の中のトークンと背景・文字の色が替わる。

## Button

```html
<button type="button" class="fui-Button fui-Button--primary">申請する</button>
<button type="button" class="fui-Button">下書き保存</button>
<button type="button" class="fui-Button fui-Button--outline">戻る</button>
<button type="button" class="fui-Button fui-Button--subtle fui-Button--small">追加</button>
<button type="button" class="fui-Button fui-Button--transparent">詳しく見る</button>
<button type="button" class="fui-Button fui-Button--primary"><span class="fui-Button__icon"><svg data-icon="add" width="20"></svg></span>新規申請</button>
<button type="button" class="fui-Button fui-Button--subtle" aria-label="お知らせ"><span class="fui-Button__icon"><svg data-icon="alert" width="20"></svg></span></button>
```

- appearance：既定（secondary）、`--primary`、`--outline`、`--subtle`、`--transparent`。size：`--small`、既定（medium）、`--large`。shape：既定（rounded）、`--circular`、`--square`。アイコンを後ろに置くときは `--after`。
- 1 つの画面で primary は 1 つにする。primary と ほかのボタンを並べるときは、primary を先（左）に置く（Fluent 2 の Button の使い方の決まり）。
- アイコンだけのボタンには必ず `aria-label` を付ける。小さいボタンのアイコンは `width="16"`、ほかは 20。

## Link

```html
<a class="fui-Link" href="#">リンク</a>
<a class="fui-Link fui-Link--inline" href="#">文の中のリンク</a>
<a class="fui-Link fui-Link--subtle" href="#">控えめなリンク</a>
```

文の中に置くリンクは `--inline`（下線が付く）にする。

## Badge

```html
<span class="fui-Badge">新着</span>
<span class="fui-Badge fui-Badge--tint fui-Badge--success"><span class="fui-Badge__icon"><svg data-icon="checkmark_circle_filled" width="1em"></svg></span>達成</span>
<span class="fui-Badge fui-Badge--tint fui-Badge--rounded fui-Badge--informative">下書き</span>
<span class="fui-CounterBadge fui-Badge" aria-label="未読 3 件">3</span>
```

- appearance：既定（filled）、`--tint`、`--outline`、`--ghost`。color：既定（brand）、`--success`、`--warning`、`--danger`、`--severe`、`--important`、`--informative`、`--subtle`。shape：既定（circular）、`--rounded`、`--square`。size：`--tiny` 〜 `--extra-large`。
- 文の中や表の状態には `--tint` を使う。filled は目立つので、数を知らせる所（CounterBadge）だけにする。
- 状態を示すときは必ず言葉を入れる。

## Card

```html
<section class="fui-Card fui-Card--large">
  <h3>見出し</h3>
  <p>本文</p>
</section>
```

- appearance：既定（filled：`colorNeutralBackground1` と `shadow4`）、`--filled-alternative`、`--outline`、`--subtle`。size：`--small`（余白 8px）、既定（12px）、`--large`（16px）。
- 中の要素は縦に並び、Card の余白と同じ間が空く。
- Card に色の帯、太い片側の線、独自の影を足さない。

## MessageBar

```html
<div class="fui-MessageBar fui-MessageBar--warning fui-MessageBar--multiline">
  <span class="fui-MessageBar__icon"></span>
  <div class="fui-MessageBarBody"><span class="fui-MessageBarTitle">切り替えの前に決めること</span>勘定科目と部門コードの対応表を 2月末までに確定させる必要があります。</div>
</div>
```

- intent：既定（info）、`--success`、`--warning`、`--error`。アイコンはバンドラーが intent に合わせて入れる（Fluent UI と同じ InfoFilled、CheckmarkCircleFilled、WarningFilled、DiamondDismissFilled）。
- 題と本文が 1 行に収まらないときは `--multiline` を付ける。
- 操作を置くときは `<div class="fui-MessageBarActions">` に Button を入れる。

## Accordion

```html
<div class="fui-Accordion">
  <div class="fui-AccordionItem">
    <h3 class="fui-AccordionHeader fui-AccordionHeader--large"><button type="button" class="fui-AccordionHeader__button" aria-expanded="false" aria-controls="faq-1"><span class="fui-AccordionHeader__expandIcon"></span>実家や旅行先で働いてもよいですか</button></h3>
    <div class="fui-AccordionPanel" id="faq-1" role="region" hidden><p>答え</p></div>
  </div>
</div>
```

- 開閉の矢印はバンドラーが入れ、開くと 90 度回る。開閉は同梱の実行時スクリプトが行う。
- 矢印を右に置くときは `fui-AccordionHeader--end`。size は `--small`、既定、`--large`、`--extra-large`。

## Table

素の `<table>` を書けば、バンドラーが `fui-Table`、`fui-TableHeader`、`fui-TableBody`、`fui-TableRow`、`fui-TableHeaderCell`、`fui-TableCell` を付ける。行の小さい表は `<table data-size="small">` か `"extra-small"`。セルの中で名前とアイコンや Avatar を並べるときは TableCellLayout を使う。

```html
<td><div class="fui-TableCellLayout">
  <div class="fui-TableCellLayout__media"><span class="fui-Avatar fui-Avatar--24 fui-Avatar--colorful" data-name="佐藤 健" aria-hidden="true"></span></div>
  <div class="fui-TableCellLayout__content"><span class="fui-TableCellLayout__main">佐藤 健</span></div>
</div></td>
```

## Avatar

```html
<span class="fui-Avatar fui-Avatar--28 fui-Avatar--colorful" aria-label="鈴木 一郎"></span>
<span class="fui-Avatar fui-Avatar--40 fui-Avatar--brand" aria-label="Taro Yamada"></span>
```

- 中は空にする。バンドラーが Fluent UI の `getInitials` と同じ規則で頭文字を入れる。かな・漢字で始まる名前は頭文字を作らず、人のアイコンになる（Fluent UI と同じ）。頭文字を決めたいときは `data-initials="鈴木"` のように書く。
- `--colorful` は、名前から Fluent UI と同じ計算で 30 色のどれかを選ぶ。色は `--brand` や `--dark-red` などで直接も選べる。
- size は `--16` 〜 `--128`。既定の 32 はクラスを書かない（`fui-Avatar--32` は書かない）。名前を読み上げる必要がないとき（隣に名前を書いた表など）は `aria-label` の代わりに `data-name` と `aria-hidden="true"` を書く。

## TabList と Tab

```html
<div role="tablist" class="fui-TabList" aria-label="表示の切り替え">
  <button type="button" role="tab" id="tab-a" class="fui-Tab" aria-controls="panel-a" aria-selected="true" tabindex="0"><span class="fui-Tab__icon"><svg data-icon="task_list_ltr" width="20"></svg></span><span class="fui-Tab__content">申請一覧</span></button>
  <button type="button" role="tab" id="tab-b" class="fui-Tab" aria-controls="panel-b" aria-selected="false" tabindex="-1"><span class="fui-Tab__content">新規申請</span></button>
</div>
```

- appearance：既定（transparent）、`--subtle`。size：`--small`、既定、`--large`。縦に並べるときは TabList に `aria-orientation="vertical"`。
- 選ばれた Tab の文字は太くなる。太くなっても幅が変わらないよう、バンドラーが同じ文字の見えない控え（`fui-Tab__content--reserved-space`）を入れる。
- `aria-controls` に panel の id を空白区切りで複数書ける。切り替えは同梱の実行時スクリプトが行う。

## Breadcrumb

```html
<nav aria-label="パンくずリスト">
  <ol class="fui-Breadcrumb__list">
    <li class="fui-BreadcrumbItem"><a href="#" class="fui-Button fui-Button--subtle fui-BreadcrumbButton">ホーム</a></li>
    <li class="fui-BreadcrumbDivider" aria-hidden="true"></li>
    <li class="fui-BreadcrumbItem"><a href="#" class="fui-Button fui-Button--subtle fui-BreadcrumbButton" aria-current="page">総務部の窓口</a></li>
  </ol>
</nav>
```

区切りの矢印はバンドラーが入れる。いまのページには `aria-current="page"` を付ける。

## フォーム

Field で label、入力欄、補足、検証メッセージをまとめる。

```html
<div class="fui-Field">
  <label for="subject" class="fui-Label fui-Field__label">件名<span class="fui-Label__required" aria-hidden="true">*</span></label>
  <span class="fui-Input"><input id="subject" class="fui-Input__input" type="text" required aria-required="true" /></span>
  <div class="fui-Field__hint">行き先や品名を入れてください</div>
</div>

<div class="fui-Field fui-Field--error">
  <label for="amount" class="fui-Label fui-Field__label">金額（円）</label>
  <span class="fui-Input"><input id="amount" class="fui-Input__input" type="text" inputmode="numeric" aria-invalid="true" aria-describedby="amount-error" /><span class="fui-Input__contentAfter">円</span></span>
  <div class="fui-Field__validationMessage" id="amount-error"><span class="fui-Field__validationMessageIcon"></span>金額を半角数字で入力してください</div>
</div>
```

- Field：validation は `--error`、`--warning`、`--success`（検証メッセージのアイコンは空にしておけばバンドラーが入れる。JS で後から出すときは `<svg data-icon="diamond_dismiss_filled" width="12">` を書いておく）。label を左に置くときは `--horizontal`。
- Input：前後に `fui-Input__contentBefore` / `fui-Input__contentAfter`（アイコンや単位）。appearance は既定（outline）、`--underline`、`--filled-darker`、`--filled-lighter`。

```html
<span class="fui-Select"><select id="kind" class="fui-Select__select"><option>経費精算</option></select><span class="fui-Select__icon"></span></span>

<span class="fui-Textarea"><textarea id="memo" class="fui-Textarea__textarea" rows="3"></textarea></span>

<span class="fui-Checkbox"><input type="checkbox" class="fui-Checkbox__input" id="receipt" /><span class="fui-Checkbox__indicator" aria-hidden="true"></span><label for="receipt" class="fui-Label fui-Checkbox__label">領収書の画像を添付した</label></span>

<div class="fui-RadioGroup fui-RadioGroup--horizontal" role="radiogroup" aria-labelledby="pay-label">
  <span class="fui-Radio"><input type="radio" class="fui-Radio__input" id="pay-self" name="pay" checked /><span class="fui-Radio__indicator"></span><label for="pay-self" class="fui-Label fui-Radio__label">立替</label></span>
</div>

<span class="fui-Switch"><input type="checkbox" role="switch" class="fui-Switch__input" id="notify" /><span class="fui-Switch__indicator" aria-hidden="true"></span><label for="notify" class="fui-Label fui-Switch__label">メールで知らせる</label></span>
```

Select の矢印、Checkbox のチェック、Switch のつまみはバンドラーが入れる。

## ProgressBar

```html
<div class="fui-ProgressBar" role="progressbar" aria-label="入力の進み具合" aria-valuemin="0" aria-valuemax="100" aria-valuenow="60"><div class="fui-ProgressBar__bar" style="width:60%"></div></div>
```

shape：既定（rounded）、`--square`。thickness：既定、`--large`。color：既定（brand）、`--success`、`--warning`、`--error`。値はグラフの meter（[charts.md](charts.md)）でも示せる。

## Divider

```html
<div class="fui-Divider" role="separator"></div>
<div class="fui-Divider fui-Divider--start" role="separator"><div class="fui-Divider__wrapper">2026年12月</div></div>
```

## Toolbar

```html
<div role="toolbar" class="fui-Toolbar" aria-label="一覧の操作">
  <button type="button" class="fui-Button fui-Button--subtle fui-ToolbarButton"><span class="fui-Button__icon"><svg data-icon="arrow_download" width="20"></svg></span>書き出す</button>
  <div class="fui-ToolbarDivider fui-Divider" role="separator" aria-orientation="vertical"></div>
  <button type="button" class="fui-Button fui-Button--primary">新規申請</button>
</div>
```

## Tag

```html
<div class="fui-TagGroup" role="list" aria-label="選んだ条件">
  <span class="fui-Tag" role="listitem"><span class="fui-Tag__primaryText">東日本</span></span>
  <span class="fui-Tag fui-Tag--brand fui-Tag--small" role="listitem"><span class="fui-Tag__primaryText">今月</span></span>
</div>
```

Tag は条件や分類の名札に使う。状態（達成・注意）は Badge で示す。

## Nav（NavDrawer）

骨組みは [mockup.md](mockup.md) にある。項目は `a.fui-NavItem`（アイコンは `span.fui-NavItem__icon` の中）、区切りは `div.fui-Divider.fui-NavDivider`、まとまりの見出しは `<h3 class="fui-NavSectionHeader">`。選ばれた項目に `aria-current="page"` を付ける。

## Fluent UI の CSS にないが、正しいクラス

`fui-Accordion`、`fui-AccordionItem`、`fui-Breadcrumb`、`fui-CardPreview`、`fui-Nav`、`fui-NavCategory`、`fui-ToolbarGroup`、`fui-Text` は Fluent UI React が要素に付ける名前で、スタイルを持たない。書いてもよい。`fui-Avatar--colorful` はバンドラーが色の名前に置き換える。

## このスキルの `fj-` クラス

| クラス | 使う所 |
|---|---|
| `fj-doc`、`fj-doc__header`、`fj-doc__lead`、`fj-doc__meta`、`fj-doc__footer`、`fj-section`、`fj-cards` | doc の骨組み（[doc.md](doc.md)） |
| `fj-dash`、`fj-dash__header`、`fj-dash__heading`、`fj-dash__meta`、`fj-dash__toolbar`、`fj-dash__grid`、`fj-dash__stack`、`fj-span-3`〜`fj-span-12`、`fj-kpi`、`fj-kpi__label`、`fj-kpi__value`、`fj-kpi__unit`、`fj-kpi__delta`、`fj-tile__header`、`fj-tile__title`、`fj-tile__description` | dashboard（[dashboard.md](dashboard.md)） |
| `fj-slide`、`fj-slide--cover`、`fj-slide__body`、`fj-slide__lead`、`fj-slide__meta`、`fj-slide__note`、`fj-cols`、`fj-cols--2`、`fj-cols--3`、`fj-cols--wide-left`、`fj-stat__value`、`fj-stat__unit`、`fj-stat__label`、`fj-steps`、`fj-steps__item`、`fj-steps__title`、`fj-steps__when` | slides（[slides.md](slides.md)） |
| `fj-shell`、`fj-shell__skip`、`fj-shell__header`、`fj-shell__menu`、`fj-shell__title`、`fj-shell__org`、`fj-shell__actions`、`fj-shell__body`、`fj-shell__nav`、`fj-shell__close`、`fj-shell__backdrop`、`fj-shell__main`、`fj-page`、`fj-page__header`、`fj-page__description`、`fj-panel`、`fj-section__header`、`fj-section__count`、`fj-toolbar__search`、`fj-toolbar__end`、`fj-form`、`fj-form__row`、`fj-form__row--2`、`fj-form__actions` | mockup（[mockup.md](mockup.md)） |
| `fj-num` | 表の数字のセル（バンドラーが付ける） |
| `fj-visually-hidden` | 見えないが読み上げる文字（label など） |
