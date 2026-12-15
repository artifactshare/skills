# mockup — 業務画面のモック

`--type mockup` は、Microsoft 365 の Web のアプリと同じ形の業務画面を作る。上に 48px のアプリのヘッダー、左に Fluent の Nav（NavDrawer）、右に内容を置く。ヘッダーと Nav は Nav の背景色（`colorNeutralBackground4`）でそろえ、内容は `colorNeutralBackground1` に置く。

## 骨組み

```html
<div class="fj-shell">
  <a href="#main-content" class="fui-Button fui-Button--primary fj-shell__skip">本文へ移動</a>
  <header class="fj-shell__header">
    <button type="button" class="fui-Button fui-Button--subtle fj-shell__menu" aria-label="メニューを開く" aria-controls="side-nav" aria-expanded="false" data-nav-toggle><span class="fui-Button__icon"><svg data-icon="navigation" width="20"></svg></span></button>
    <p class="fj-shell__title"><a href="#screen-requests" class="fj-shell__home">申請管理</a><span class="fj-shell__org">総務部</span></p>
    <div class="fj-shell__actions">
      <a href="#screen-approvals" class="fui-Button fui-Button--subtle" aria-label="お知らせ（承認待ちの申請）"><span class="fui-Button__icon"><svg data-icon="alert" width="20"></svg></span></a>
      <span class="fui-Avatar fui-Avatar--28 fui-Avatar--colorful" aria-label="鈴木 一郎"></span>
    </div>
  </header>
  <div class="fj-shell__body">
    <nav id="side-nav" class="fui-NavDrawer fj-shell__nav" aria-label="メインメニュー">
      <div class="fui-NavDrawerHeader fj-shell__close"><button type="button" class="fui-Button fui-Button--subtle" aria-label="メニューを閉じる" aria-controls="side-nav" aria-expanded="false" data-nav-toggle><span class="fui-Button__icon"><svg data-icon="navigation" width="20"></svg></span></button></div>
      <div class="fui-NavDrawerBody">
        <a href="#screen-requests" class="fui-NavItem"><span class="fui-NavItem__icon"><svg data-icon="document" width="20"></svg></span>申請一覧</a>
        <a href="#screen-approvals" class="fui-NavItem"><span class="fui-NavItem__icon"><svg data-icon="clipboard_task" width="20"></svg></span>承認待ち</a>
        <div class="fui-Divider fui-NavDivider" role="separator"></div>
        <a href="#screen-settings" class="fui-NavItem"><span class="fui-NavItem__icon"><svg data-icon="settings" width="20"></svg></span>設定</a>
      </div>
    </nav>
    <div class="fj-shell__backdrop"></div>
    <main id="main-content" class="fj-shell__main">
      <div class="fj-page" id="screen-requests" data-screen="screen-requests">
        <div class="fj-page__header">
          <h1>申請一覧</h1>
          <p class="fj-page__description">この画面でできることを 1〜2 文で書く。</p>
        </div>
        … Toolbar、表 …
      </div>
      <div class="fj-page" id="screen-new" data-screen="screen-requests" hidden> … </div>
      <div class="fj-page" id="screen-approvals" data-screen="screen-approvals" hidden> … </div>
      <div class="fj-page" id="screen-settings" data-screen="screen-settings" hidden> … </div>
    </main>
  </div>
</div>
```

- 幅 1024px（Fluent 2 の x-large）以上では Nav が内容の横に並ぶ（inline drawer）。それより狭い画面では、ヘッダーのメニューボタンで Nav が内容の上に開く（overlay drawer、`shadow64`、背景に `colorBackgroundOverlay`）。閉じるのは Nav の中のボタン、背景、Esc キー。動きは同梱の実行時スクリプトが行う。
- 最初の `a.fj-shell__skip` は、キーボードで最初に Tab を押したときだけ現れる「本文へ移動」のリンク。ヘッダーと Nav を飛ばして `main` に移る。
- 選ばれている NavItem には、実行時スクリプトが `aria-current="page"` を付ける（下の「画面を切り替える」）。アイコンは Fluent UI と同じく、選ばれると塗りの形（filled）に替わる。
- 画面の題は `h1`（`title3`、24px）、まとまりの題は `h2`（`subtitle1`、20px）。
- ページ全体が 1 つの文書としてスクロールする。ヘッダーは上に、Nav は左に留まる。

## 画面を切り替える

Nav の項目ごとに画面を持つ。`main` の中に `div.fj-page` を画面の数だけ並べ、それぞれに `id` と `data-screen` を付け、最初の画面のほかは `hidden` にする。切り替えは同梱の実行時スクリプトが URL の `#` で行う。

```html
<div class="fj-page" id="screen-new" data-screen="screen-requests" hidden>
  <div class="fj-page__header">
    <nav aria-label="パンくずリスト">
      <ol class="fui-Breadcrumb__list">
        <li class="fui-BreadcrumbItem"><a href="#screen-requests" class="fui-Button fui-Button--subtle fui-BreadcrumbButton">申請一覧</a></li>
      </ol>
    </nav>
    <h1>新規申請</h1>
  </div>
  <form class="fj-form" novalidate> … <a href="#screen-requests" class="fui-Button fui-Button--subtle">キャンセル</a> … </form>
</div>
```

- Nav、パンくず、ヘッダーのアプリ名（`a.fj-shell__home`）や「お知らせ」、画面を移るボタンは、行き先の画面の `id` への `<a href="#…">` で書く。見た目がボタンでも `a.fui-Button` にする。行き先のない `#` だけのリンクを置かない。
- パンくずには、いまの画面より上の階層だけを書く。メニューから直接開く画面には付けない。
- `data-screen` には、その画面で Nav のどの項目を選ばれた状態にするかを書く。新規作成のように一覧から開く画面は、一覧の画面の id を書く。
- 画面を移ると、NavItem に `aria-current="page"` が付き、重ねて開いた Nav が閉じ、`h1` にフォーカスが移り、ページの先頭に戻る。ブラウザーの戻る・進むでも画面が戻る。
- スクリプトから画面を移るときは `location.hash = '#screen-requests'` と書く。画面が替わるたびに `document` に `cj-screen` イベントが届くので、前の画面のお知らせを消す、集計を数え直す、といった処理はそこに書く。
- Nav にある項目の画面は、すべて中身を作る。作らない項目は Nav に置かない。
- 行ごとの操作（承認、差し戻しなど）は、最後の列に `div.fj-actions` で小さいボタン（`fui-Button--small`）を並べる。
- TabList は、同じ画面の中で表示を切り替えるときに使う。Nav の行き先の代わりにしない。

## 一覧

```html
<section class="fj-panel" aria-labelledby="list-title">
  <div class="fj-section__header">
    <h2 id="list-title">今月の申請</h2>
    <p class="fj-section__count" id="list-count" aria-live="polite">7件を表示しています</p>
  </div>
  <div role="toolbar" class="fui-Toolbar" aria-label="一覧の操作">
    <div class="fj-toolbar__search">
      <label for="search" class="fj-visually-hidden">申請を絞り込む</label>
      <span class="fui-Input"><span class="fui-Input__contentBefore"><svg data-icon="search" width="20"></svg></span><input id="search" class="fui-Input__input" type="search" placeholder="件名や申請者で絞り込み" /></span>
    </div>
    <a href="#screen-new" class="fui-Button fui-Button--primary fj-toolbar__end"><span class="fui-Button__icon"><svg data-icon="add" width="20"></svg></span>新規申請</a>
  </div>
  <table> … 状況の列は Badge（tint、rounded） … </table>
</section>
```

- 1 つの画面で primary の Button は 1 つにする。
- 絞り込みで 1 件もなくなったときは、空の表の代わりに MessageBar（info）で探し方を書き、`fui-MessageBarActions` に「絞り込みを解除」の Button を置く。
- 入力や検索は、全角の数字や英字（`１２８００`、`Ａ－１０２３`）も半角と同じに扱う（`normalize('NFKC')`）。日本語の入力では全角で打たれることが多い。
- 状況の Badge は、審査中 `fui-Badge--tint fui-Badge--rounded`（brand）、承認済み `--success`、差し戻し `--danger`、下書き `--informative` のように、言葉と色を一緒に使う。

## フォーム

```html
<form class="fj-form" id="form" novalidate>
  <h2>新規申請</h2>
  <div class="fj-form__row fj-form__row--2">
    <div class="fui-Field"> 種別の Select </div>
    <div class="fui-Field"> 利用日の Input </div>
  </div>
  <div class="fui-Field" id="subject-field">
    <label for="subject" class="fui-Label fui-Field__label">件名<span class="fui-Label__required" aria-hidden="true">*</span></label>
    <span class="fui-Input"><input id="subject" class="fui-Input__input" type="text" required aria-required="true" aria-describedby="subject-hint" /></span>
    <div class="fui-Field__validationMessage" id="subject-error" hidden><span class="fui-Field__validationMessageIcon"><svg data-icon="diamond_dismiss_filled" width="12"></svg></span>件名を入力してください</div>
    <div class="fui-Field__hint" id="subject-hint">承認者が一覧で見分けられるように、行き先や品名を入れてください</div>
  </div>
  <div class="fj-form__actions">
    <button type="submit" class="fui-Button fui-Button--primary">申請する</button>
    <button type="button" class="fui-Button" id="save-draft">下書き保存</button>
  </div>
</form>
```

- 入力欄は Field で包み、`fui-Field__label` の label を付ける。必須の印は Label の `fui-Label__required`。
- 入力の誤りは、Field に `fui-Field--error`、入力欄に `aria-invalid="true"` を付け、`fui-Field__validationMessage` を出す。誤りのあいだは補足（`fui-Field__hint`）を隠し、`aria-describedby` を検証メッセージに向ける。
- Fluent では主ボタンを先（左）に置く。
- 部品ごとのマークアップは [components.md](components.md) を読む。

## 動き（`--script`）

検索での絞り込み、フォームの検証、行の追加などは `--script` の JS で書く。

- 要素は `document.createElement` と `textContent` で作る。HTML の文字列を入れない。
- 通信しない。保存は画面の中の表に行を足すだけにする。
- Badge などのクラスを JS で付けるときは、クラス名を文字列のまま書く（`'fui-Badge--success'`）。バンドラーはその文字列を見て CSS を残す。
- 行を足すときは、`tr` に `fui-TableRow`、`td` に `fui-TableCell` と `data-label`（列の見出し）を付ける。数字の列は `fj-num` も付ける。

## バンドル

```sh
node scripts/bundle.mjs --type mockup --title "経費・稟議の申請（業務画面モック）" --input body.html --script behavior.js --output mockup.html
```

## Fluent に決まりがなく、このスキルで足したこと

- アプリのヘッダー（48px、`colorNeutralBackground4`）。Fluent UI React v9 にはアプリのヘッダーの部品がない。
- 1 画面の組み方（Nav の横の内容の余白、題、説明、Toolbar の折り返し）。
- 「本文へ移動」のリンク（`fj-shell__skip`）。Fluent UI React v9 には skip link の部品がないため、primary の Button で作り、フォーカスを受けたときだけ見せる。
- Toolbar は幅が足りないときに隠さず折り返す。Fluent の Toolbar は項目を「…」のメニューに送る（Overflow）が、静的なページでは見えなくなるだけになる。
