# mockup — 業務画面のモック

`--type mockup` は、Carbon の UI shell（Header と Side nav）の中に業務画面を組む。画面の中だけで動き、通信はしない。部品の正確なマークアップは [components.md](components.md) を写す。

## 骨組み

```html
<header class="cds--header" aria-label="申請管理">
  <a href="#main-content" class="cds--skip-to-content">本文へ移動</a>
  <button type="button" class="cds--header__action cds--header__menu-trigger cds--header__menu-toggle cds--header__menu-toggle__hidden" aria-label="メニューを開く" aria-controls="side-nav" aria-expanded="false"><svg data-icon="menu" width="20" height="20"></svg></button>
  <a href="#screen-requests" class="cds--header__name"><span class="cds--header__name--prefix">総務部</span>&nbsp;<span>申請管理</span></a>
  <div class="cds--header__global">
    <button type="button" class="cds--header__action cds--btn cds--btn--lg cds--btn--ghost cds--btn--icon-only" aria-label="お知らせ"><svg data-icon="notification" width="20" height="20"></svg></button>
  </div>
</header>
<div class="cds--side-nav__overlay"></div>
<nav id="side-nav" class="cds--side-nav__navigation cds--side-nav cds--side-nav--ux" aria-label="メインメニュー">
  <ul class="cds--side-nav__items">
    <li class="cds--side-nav__item"><a href="#screen-requests" class="cds--side-nav__link"><div class="cds--side-nav__icon cds--side-nav__icon--small"><svg data-icon="document" width="16" height="16"></svg></div><span class="cds--side-nav__link-text">申請一覧</span></a></li>
  </ul>
</nav>
<main id="main-content" class="cds--content">
  <div class="cj-page" id="screen-requests" data-screen="screen-requests">
    <div class="cj-page__header">
      <h1>申請一覧</h1>
      <p class="cj-page__description">この画面でできることを 1〜2 文で書く。</p>
    </div>
    <!-- Table container など -->
  </div>
  <div class="cj-page" id="screen-new" data-screen="screen-requests" hidden> … </div>
</main>
```

- Side nav は幅 66rem 以上で常に開き、それより狭い画面では Header のメニューボタンで重ねて開く。開閉、背景（overlay）を押して閉じる、Esc で閉じる動きは同梱の実行時スクリプトが行う。
- パンくずリストには、いまの画面より上の階層だけを書き、`cds--breadcrumb--no-trailing-slash` を付ける。いまの画面の名前は `h1` に書く。メニューから直接開く画面には付けない。
- Header の名前は、接頭語（`cds--header__name--prefix`）の後に `&nbsp;` を入れる（@carbon/react と同じ）。

## 画面を切り替える

メニューの項目ごとに画面を持つ。`main` の中に `div.cj-page` を画面の数だけ並べ、それぞれに `id` と `data-screen` を付け、最初の画面のほかは `hidden` にする。切り替えは同梱の実行時スクリプトが URL の `#` で行う。

```html
<li class="cds--side-nav__item"><a href="#screen-approvals" class="cds--side-nav__link"> … 承認待ち</a></li>

<div class="cj-page" id="screen-new" data-screen="screen-requests" hidden>
  <div class="cj-page__header">
    <nav aria-label="パンくずリスト">
      <ol class="cds--breadcrumb cds--breadcrumb--no-trailing-slash">
        <li class="cds--breadcrumb-item"><a class="cds--link" href="#screen-requests">申請一覧</a></li>
      </ol>
    </nav>
    <h1>新規申請</h1>
  </div>
  <form class="cj-form" novalidate> … <a href="#screen-requests" class="cds--btn cds--btn--ghost">キャンセル</a> … </form>
</div>
```

- Side nav、パンくず、Header の名前やアクション、画面を移るボタンは、行き先の画面の `id` への `<a href="#…">` で書く。見た目がボタンでも `a.cds--btn` にする（@carbon/react の Button に `href` を渡したときと同じ）。行き先のない `#` だけのリンクを置かない。
- `data-screen` には、その画面で Side nav のどの項目を選ばれた状態にするかを書く。新規作成のように一覧から開く画面は、一覧の画面の id を書く。
- 画面を移ると、Side nav の項目に `cds--side-nav__link--current` と `aria-current="page"` が付き、重ねて開いた Side nav が閉じ、`h1` にフォーカスが移り、ページの先頭に戻る。ブラウザーの戻る・進むでも画面が戻る。
- スクリプトから画面を移るときは `location.hash = '#screen-requests'` と書く。画面が替わるたびに `document` に `cj-screen` イベントが届くので、前の画面のお知らせを消す、集計を数え直す、といった処理はそこに書く。
- Side nav にある項目の画面は、すべて中身を作る。作らない項目は Side nav に置かない。
- Tabs は、同じ画面の中で表示を切り替えるときに使う。Side nav の行き先の代わりにしない。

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
- 行ごとの操作（承認、差し戻しなど）は、最後の列に `div.cj-actions` で小さいボタン（`cds--btn--sm`）を並べる。

## バンドル

```sh
node scripts/bundle.mjs --type mockup --title "申請管理" --input body.html --output mockup.html --script behavior.js
```
