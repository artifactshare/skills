# components — Carbon の部品の正確なマークアップ

ここのマークアップは @carbon/react 1.122 が出力する HTML を写し、React が付ける id、`dir="auto"`、ツールチップの包み（`cds--popover-container`）だけを除いた。クラス名を作らず、ここにあるとおりに書く。`cds--` と `cj-` で始まるクラスのうち、Carbon にも このスキルの CSS にもないものを書くと、バンドラーが `[anti-slop] unknown class` で知らせる。

## アイコン

```html
<svg data-icon="checkmark--filled" width="16" height="16"></svg>
<svg data-icon="error--filled" width="20" height="20" class="cds--inline-notification__icon" aria-label="エラー"></svg>
```

- バンドラーが @carbon/icons の形に置き換える。幅は 16、20、24、32 のどれか。
- 飾りのアイコンは `aria-label` を付けない（読み上げない）。意味を持つアイコンだけに `aria-label` を付ける。
- 絵文字をアイコンの代わりに使わない。

使えるアイコン（66 種）：

`add` `arrow--down` `arrow--down-right` `arrow--left` `arrow--right` `arrow--up` `arrow--up-right` `attachment` `calendar` `caret--down` `caret--up` `chart--bar` `chart--line` `checkmark` `checkmark--filled` `checkmark--outline` `chevron--down` `chevron--left` `chevron--right` `chevron--up` `circle-dash` `close` `dashboard` `data-table` `document` `download` `edit` `error` `error--filled` `filter` `folder` `help` `home` `in-progress` `incomplete` `information` `information--filled` `launch` `menu` `misuse` `notification` `overflow-menu--vertical` `pending--filled` `printer` `renew` `report` `search` `send` `settings` `subtract` `switcher` `task` `time` `trash-can` `upload` `user--avatar` `user--multiple` `undefined--filled` `unknown--filled` `view` `warning` `warning--alt` `warning--alt--filled` `warning--alt-inverted--filled` `warning--filled` `warning-square--filled`

## テーマの区画

ページ全体のテーマは `--theme` で決める。一部だけを別のテーマにするときは、その要素に `cds--white`、`cds--g10`、`cds--g90`、`cds--g100` のどれかを付ける（例：スライドの表紙）。

## Button

```html
<button class="cds--btn cds--btn--primary" type="button">保存</button>
<button class="cds--btn cds--btn--secondary" type="button">下書き保存</button>
<button class="cds--btn cds--btn--tertiary" type="button">戻る</button>
<button class="cds--btn cds--btn--ghost cds--btn--sm" type="button">追加</button>
<button class="cds--btn cds--btn--danger" type="button">削除</button>
<button class="cds--btn cds--btn--primary" type="button">新規申請<svg data-icon="add" width="16" height="16" class="cds--btn__icon"></svg></button>
<button class="cds--btn cds--btn--ghost cds--btn--icon-only" type="button" aria-label="前へ"><svg data-icon="chevron--left" width="16" height="16" class="cds--btn__icon"></svg></button>
```

- 1 つの画面で primary は 1 つにする。
- 並べるときは `<div class="cds--btn-set">` で包み、secondary を左、primary を右に置く。
- icon-only のボタンには必ず `aria-label` を付ける。

## Link

```html
<a class="cds--link" href="#">リンク</a>
```

## List

```html
<ul class="cds--list--unordered"><li class="cds--list__item">項目</li></ul>
<ol class="cds--list--ordered"><li class="cds--list__item">項目</li></ol>
```

doc と slides では素の `<ul>` `<ol>` を書けば、バンドラーがこのクラスを付ける。

## Tag

```html
<div class="cds--tag cds--tag--green"><span class="cds--tag__label">承認済み</span></div>
```

色：`red` `magenta` `purple` `blue` `cyan` `teal` `green` `gray` `cool-gray` `warm-gray` `high-contrast` `outline`。小さくするときは `cds--tag--sm`。Tag の色だけで状態を伝えず、必ず言葉を入れる。

## Tile

```html
<div class="cds--tile">…</div>
```

Tile に影、角丸、色の帯、太い片側の線を足さない。

## Inline notification

```html
<div role="status" class="cds--inline-notification cds--inline-notification--low-contrast cds--inline-notification--warning cds--inline-notification--hide-close-button">
  <div class="cds--inline-notification__details">
    <svg data-icon="warning--filled" width="20" height="20" class="cds--inline-notification__icon" aria-label="注意"></svg>
    <div class="cds--inline-notification__text-wrapper">
      <div class="cds--inline-notification__title">注意</div>
      <div class="cds--inline-notification__subtitle">本文</div>
    </div>
  </div>
</div>
```

| 種類 | クラス | アイコン |
|---|---|---|
| エラー・禁止 | `--error` | `error--filled` |
| 注意 | `--warning` | `warning--filled` |
| 完了 | `--success` | `checkmark--filled` |
| お知らせ | `--info` | `information--filled` |

## Icon indicator（状態の表示）

```html
<div class="cds--icon-indicator"><svg data-icon="checkmark--filled" width="16" height="16" class="cds--icon-indicator--succeeded"></svg>達成</div>
```

| kind（クラス `cds--icon-indicator--…`） | アイコン | 使う場面 |
|---|---|---|
| `succeeded` | `checkmark--filled` | 達成、完了 |
| `caution-minor` | `warning--alt--filled` | 注意 |
| `caution-major` | `warning--alt-inverted--filled` | 警告 |
| `failed` | `error--filled` | 未達、要対応 |
| `in-progress` | `in-progress` | 進行中 |
| `pending` | `pending--filled` | 保留 |
| `not-started` | `circle-dash` | 未着手 |
| `informative` | `warning-square--filled` | 情報 |

## Accordion

```html
<ul class="cds--accordion cds--accordion--end">
  <li class="cds--accordion__item">
    <button type="button" aria-controls="faq-1" aria-expanded="false" class="cds--accordion__heading"><svg data-icon="chevron--right" width="16" height="16" class="cds--accordion__arrow"></svg><div class="cds--accordion__title">質問</div></button>
    <div class="cds--accordion__wrapper"><div id="faq-1" class="cds--accordion__content"><p>答え</p></div></div>
  </li>
</ul>
```

開閉は同梱の実行時スクリプトが行う。

## Data table

素の `<table>` を書けば、バンドラーが Carbon の Data table にする（[doc.md](doc.md)）。題・説明・操作を付けるときは Table container で包む。

```html
<section class="cds--data-table-container" aria-labelledby="list-title">
  <div class="cds--data-table-header">
    <div class="cds--data-table-header__content">
      <h2 class="cds--data-table-header__title" id="list-title">申請一覧</h2>
      <p class="cds--data-table-header__description">説明</p>
    </div>
  </div>
  <section role="group" aria-label="表の操作" class="cds--table-toolbar">
    <div class="cds--toolbar-content">
      <div role="search" class="cds--search cds--search--lg cds--toolbar-search-container-persistent">
        <div class="cds--search-magnifier" tabindex="-1"><svg data-icon="search" width="16" height="16" class="cds--search-magnifier-icon"></svg></div>
        <label for="search" class="cds--label">申請を絞り込む</label>
        <input autocomplete="off" class="cds--search-input" id="search" placeholder="申請を検索" type="search" />
      </div>
      <button class="cds--btn cds--btn--primary" type="button">新規申請<svg data-icon="add" width="16" height="16" class="cds--btn__icon"></svg></button>
    </div>
  </section>
  <table class="cds--data-table--lg"> … </table>
</section>
```

行の高さは `<table>` に `cds--data-table--xs`、`--sm`、`--md`、`--lg`（既定）、`--xl` を付けて変える。縞模様は `cds--data-table--zebra`。

## フォーム

**Text input**

```html
<div class="cds--form-item cds--text-input-wrapper">
  <div class="cds--text-input__label-wrapper"><label for="name" class="cds--label">氏名</label></div>
  <div class="cds--text-input__field-outer-wrapper">
    <div class="cds--text-input__field-wrapper"><input id="name" type="text" class="cds--text-input" placeholder="山田 太郎" aria-describedby="name-helper" /></div>
    <div id="name-helper" class="cds--form__helper-text">補足</div>
  </div>
</div>
```

誤りがあるとき（invalid）は、`cds--text-input__field-wrapper` に `data-invalid="true"`、`input` に `cds--text-input--invalid` と `aria-invalid="true"` を付け、`input` の後ろに `<svg data-icon="warning--filled" width="16" height="16" class="cds--text-input__invalid-icon"></svg>`、`field-wrapper` の後ろに `<div class="cds--form-requirement" id="name-error">入力してください</div>` を置く。

**Select**

```html
<div class="cds--form-item">
  <div class="cds--select">
    <label for="dept" class="cds--label">部署</label>
    <div class="cds--select-input__wrapper">
      <select id="dept" class="cds--select-input"><option class="cds--select-option" value="a">営業部</option></select>
      <svg data-icon="chevron--down" width="16" height="16" class="cds--select__arrow"></svg>
    </div>
  </div>
</div>
```

表の操作や絞り込みに置くときは inline にする：`cds--select cds--select--inline` とし、`cds--select-input__wrapper` を `<div class="cds--select-input--inline__wrapper">` で包む。

**Text area**

```html
<div class="cds--form-item">
  <div class="cds--text-area__label-wrapper"><label for="memo" class="cds--label">メモ</label></div>
  <div class="cds--text-area__wrapper"><textarea id="memo" class="cds--text-area" rows="4"></textarea></div>
</div>
```

**Checkbox**

```html
<div class="cds--form-item cds--checkbox-wrapper">
  <input type="checkbox" class="cds--checkbox" id="cb" />
  <label for="cb" class="cds--checkbox-label"><div class="cds--checkbox-label-text">同意する</div></label>
</div>
```

**Radio button**

```html
<div class="cds--form-item">
  <fieldset class="cds--radio-button-group cds--radio-button-group--label-right">
    <legend class="cds--label">区分</legend>
    <div class="cds--radio-button-wrapper"><input type="radio" class="cds--radio-button" id="ra" name="r" value="a" checked /><label for="ra" class="cds--radio-button__label"><span class="cds--radio-button__appearance"></span><span class="cds--radio-button__label-text">新規</span></label></div>
  </fieldset>
</div>
```

**Date picker（simple）**

```html
<div class="cds--form-item">
  <div class="cds--date-picker cds--date-picker--simple">
    <div class="cds--date-picker-container">
      <label for="dp" class="cds--label">開始日</label>
      <div class="cds--date-picker-input__wrapper"><span><input id="dp" placeholder="yyyy/mm/dd" type="text" class="cds--date-picker__input cds--date-picker__input--md" /></span></div>
    </div>
  </div>
</div>
```

カレンダーを開く動きはない。日付の範囲は simple を 2 つ並べて書く。

**Toggle**

```html
<div class="cds--toggle">
  <button id="tg" class="cds--toggle__button" role="switch" type="button" aria-checked="false" aria-labelledby="tg_label"></button>
  <label id="tg_label" for="tg" class="cds--toggle__label"><span class="cds--toggle__label-text">通知</span><div class="cds--toggle__appearance"><div class="cds--toggle__switch"></div><span class="cds--toggle__text" aria-hidden="true">オフ</span></div></label>
</div>
```

## Tabs と Content switcher

Tabs は [mockup.md](mockup.md)、Content switcher は [dashboard.md](dashboard.md) に書いた形を使う。どちらも `aria-controls` に panel の id を書けば、実行時スクリプトが切り替える。Content switcher の大きさは `cds--content-switcher--sm`（ツールバー）か `--md`。

## Breadcrumb

```html
<nav aria-label="パンくずリスト">
  <ol class="cds--breadcrumb">
    <li class="cds--breadcrumb-item"><a class="cds--link" href="#">ホーム</a></li>
    <li class="cds--breadcrumb-item"><a class="cds--link" href="#">総務部の窓口</a></li>
  </ol>
</nav>
```

## Progress indicator

```html
<ul class="cds--progress cds--progress--vertical" aria-label="進め方">
  <li class="cds--progress-step cds--progress-step--complete">
    <div class="cds--progress-step-button cds--progress-step-button--unclickable"><svg data-icon="checkmark--outline" width="16" height="16"></svg><div class="cds--progress-text"><span class="cds--progress-label">申請</span><p class="cds--progress-optional">12月1日</p></div><span class="cds--assistive-text">完了</span><span class="cds--progress-line"></span></div>
  </li>
  <li class="cds--progress-step cds--progress-step--current">
    <div class="cds--progress-step-button cds--progress-step-button--unclickable"><svg data-icon="incomplete" width="16" height="16"></svg><div class="cds--progress-text"><span class="cds--progress-label">承認</span></div><span class="cds--assistive-text">現在の段階</span><span class="cds--progress-line"></span></div>
  </li>
  <li class="cds--progress-step cds--progress-step--incomplete">
    <div class="cds--progress-step-button cds--progress-step-button--unclickable"><svg data-icon="circle-dash" width="16" height="16"></svg><div class="cds--progress-text"><span class="cds--progress-label">完了</span></div><span class="cds--assistive-text">これから</span><span class="cds--progress-line"></span></div>
  </li>
</ul>
```

横に並べるときは `cds--progress--vertical` を外す。@carbon/react は各段階を `button` で出すが、押しても何も起きない資料では `div` にする。

## Progress bar

```html
<div class="cds--progress-bar cds--progress-bar--small">
  <div class="cds--progress-bar__label" id="pb-label"><span class="cds--progress-bar__label-text">進捗</span></div>
  <div class="cds--progress-bar__track" role="progressbar" aria-labelledby="pb-label" aria-valuemin="0" aria-valuemax="100" aria-valuenow="60"><div class="cds--progress-bar__bar" style="transform: scaleX(0.6)"></div></div>
  <div class="cds--progress-bar__helper-text">60%</div>
</div>
```

大きさは `--small` か `--big`。

## Structured list

```html
<div role="table" class="cds--structured-list" aria-label="連絡先">
  <div role="rowgroup" class="cds--structured-list-thead"><div role="row" class="cds--structured-list-row cds--structured-list-row--header-row"><span class="cds--structured-list-th" role="columnheader">窓口</span><span class="cds--structured-list-th" role="columnheader">内線</span></div></div>
  <div role="rowgroup" class="cds--structured-list-tbody"><div role="row" class="cds--structured-list-row"><div class="cds--structured-list-td" role="cell">人事部</div><div class="cds--structured-list-td" role="cell">1300</div></div></div>
</div>
```

## Carbon の CSS にないが、正しいクラス

次のクラスは @carbon/react が出力するが、Carbon の CSS には規則がない。書いても見た目は変わらないが、公式のマークアップとして認める：`cds--btn--lg` `cds--content-switcher--md` `cds--data-table-header__content` `cds--date-picker__input--md` `cds--modal-tall` `cds--number--helpertext` `cds--progress-bar--default` `cds--search--lg` `cds--side-nav__icon--small` `cds--tag--md`

## このスキルの `cj-` クラス

Carbon にない並べ方だけを `cj-` で足した。色や形を変えるクラスはない。

| クラス | 用途 | 説明 |
|---|---|---|
| `cj-doc` `cj-doc__header` `cj-doc__lead` `cj-doc__meta` `cj-section` `cj-doc__footer` | doc | [doc.md](doc.md) |
| `cj-dash__header` `cj-dash__heading` `cj-dash__meta` `cj-dash__toolbar` `cj-dash__grid` `cj-dash__stack` `cj-kpi` `cj-kpi__label` `cj-kpi__value` `cj-kpi__unit` `cj-kpi__delta` | dashboard | [dashboard.md](dashboard.md) |
| `cj-slide` `cj-slide--cover` `cj-slide__meta` `cj-slide__lead` `cj-slide__note` `cj-slide__body` `cj-cols` `cj-cols--2` `cj-cols--3` `cj-cols--wide-left` `cj-stat__value` `cj-stat__unit` `cj-stat__label` | slides | [slides.md](slides.md) |
| `cj-page` `cj-page__header` `cj-page__description` `cj-detail` `cj-form` `cj-form__row` `cj-form__row--2` | mockup | [mockup.md](mockup.md) |
| `cj-num` | 共通 | 数字の列を右寄せにする（表では自動） |
