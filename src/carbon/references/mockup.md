# mockup — 業務画面のモック

`--type mockup` は、Carbon の UI shell（Header と Side nav）の中に業務画面を組む。画面の中だけで動き、通信はしない。部品の正確なマークアップは [components.md](components.md) を写す。

## 骨組み

```html
<header class="cds--header" aria-label="申請管理">
  <a href="#main-content" class="cds--skip-to-content">本文へ移動</a>
  <button type="button" class="cds--header__action cds--header__menu-trigger cds--header__menu-toggle cds--header__menu-toggle__hidden" aria-label="メニューを開く" aria-controls="side-nav" aria-expanded="false"><svg data-icon="menu" width="20" height="20"></svg></button>
  <a href="#" class="cds--header__name"><span class="cds--header__name--prefix">総務部</span>&nbsp;<span>申請管理</span></a>
  <div class="cds--header__global">
    <button type="button" class="cds--header__action cds--btn cds--btn--lg cds--btn--ghost cds--btn--icon-only" aria-label="お知らせ"><svg data-icon="notification" width="20" height="20"></svg></button>
  </div>
</header>
<div class="cds--side-nav__overlay"></div>
<nav id="side-nav" class="cds--side-nav__navigation cds--side-nav cds--side-nav--ux" aria-label="メインメニュー">
  <ul class="cds--side-nav__items">
    <li class="cds--side-nav__item"><a href="#" class="cds--side-nav__link cds--side-nav__link--current" aria-current="page"><div class="cds--side-nav__icon cds--side-nav__icon--small"><svg data-icon="document" width="16" height="16"></svg></div><span class="cds--side-nav__link-text">申請一覧</span></a></li>
  </ul>
</nav>
<main id="main-content" class="cds--content">
  <div class="cj-page">
    <div class="cj-page__header">
      <nav aria-label="パンくずリスト"><ol class="cds--breadcrumb"> … </ol></nav>
      <h1>経費・稟議の申請</h1>
      <p class="cj-page__description">この画面でできることを 1〜2 文で書く。</p>
    </div>
    <!-- Tabs、Table container、フォーム -->
  </div>
</main>
```

- Side nav は幅 66rem 以上で常に開き、それより狭い画面では Header のメニューボタンで重ねて開く。開閉、背景（overlay）を押して閉じる、Esc で閉じる動きは同梱の実行時スクリプトが行う。
- パンくずリストには、いまの画面より上の階層だけを書く。いまの画面の名前は `h1` に書く。
- Header の名前は、接頭語（`cds--header__name--prefix`）の後に `&nbsp;` を入れる（@carbon/react と同じ）。

## 一覧と入力を Tabs で切り替える

Tabs のボタンの `aria-controls` に panel の id を書き、2 つ目以降の panel に `hidden` を付ける。切り替えは実行時スクリプトが行う。

```html
<div class="cds--tabs">
  <div role="tablist" class="cds--tab--list" aria-label="表示の切り替え">
    <button type="button" role="tab" id="tab-list" aria-controls="panel-list" aria-selected="true" tabindex="0" class="cds--tabs__nav-item cds--tabs__nav-link cds--tabs__nav-item--selected"><div class="cds--tabs__nav-item-label-wrapper"><span class="cds--tabs__nav-item-label">申請一覧</span></div></button>
    <button type="button" role="tab" id="tab-new" aria-controls="panel-new" aria-selected="false" tabindex="-1" class="cds--tabs__nav-item cds--tabs__nav-link"><div class="cds--tabs__nav-item-label-wrapper"><span class="cds--tabs__nav-item-label">新規申請</span></div></button>
  </div>
</div>
<div id="panel-list" role="tabpanel" aria-labelledby="tab-list" class="cds--tab-content cj-detail"> … </div>
<div id="panel-new" role="tabpanel" aria-labelledby="tab-new" class="cds--tab-content" hidden> … </div>
```

## フォーム

- フォームは `<form class="cj-form" novalidate>` で包む。幅は 40rem までになる。
- 2 つの項目を横に並べるときは `div.cj-form__row.cj-form__row--2` で包む。幅 768px 以下では縦に並ぶ。
- 必須の項目は、ラベルに「（必須）」と書く。
- 入力の誤りは Carbon の invalid の形で示す。エラーの文と警告アイコンを最初から書いて `hidden` にしておき、スクリプトで出し入れする。エラーのあいだは、Carbon と同じく補足の文（helper text）を隠し、エラーの文だけを出す。

```js
const setInvalid = (id, invalid) => {
  const wrapper = document.getElementById(`${id}-wrapper`);
  const input = document.getElementById(id);
  const error = document.getElementById(`${id}-error`);
  const helper = document.getElementById(`${id}-helper`);
  if (invalid) wrapper.setAttribute('data-invalid', 'true');
  else wrapper.removeAttribute('data-invalid');
  input.classList.toggle('cds--text-input--invalid', invalid);
  input.setAttribute('aria-invalid', String(invalid));
  if (helper) helper.hidden = invalid;
  if (invalid) input.setAttribute('aria-describedby', error.id);
  else if (helper) input.setAttribute('aria-describedby', helper.id);
  else input.removeAttribute('aria-describedby');
  error.hidden = !invalid;
  wrapper.querySelector('.cds--text-input__invalid-icon').toggleAttribute('hidden', !invalid);
  return invalid;
};
```

SVG 要素には `hidden` プロパティがないので、アイコンは `toggleAttribute('hidden', …)` で出し入れする。

## 動き（`--script`）

画面の動きは別の JS ファイルに書き、`--script behavior.js` で渡す。

- 要素を作るときは `document.createElement` と `textContent` を使う。HTML の文字列を流し込む書き方をしない。
- 通信をしない。外部のファイルやライブラリを読み込まない。データは本文の表と、スクリプトの中の配列だけで持つ。
- 表に行を足すときは、各セルに見出しの `data-label` を付ける（スマートフォンでカードに組み替えるため）。
- スクリプトの中で `'cds--…'` の文字列として書いたクラスは、CSS を残す対象になる。
- 申請の完了などは、Inline notification（`--success`、`role="status"`）を `hidden` で置いておき、出す。

## バンドル

```sh
node scripts/bundle.mjs --type mockup --title "申請管理" --input body.html --output mockup.html --script behavior.js
```
