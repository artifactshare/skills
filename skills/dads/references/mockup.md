# mockup — 動く業務画面 UI モックガイド

## 目的

開発前の合意形成や業務フロー確認のために、DADS の公開フォーム・ナビゲーション・フィードバックコンポーネントを使った**操作可能な単一 HTML UI モック**を生成する。

## 設計原則

1. **DADS コンポーネントクラスをそのまま使う**：[components-catalog.md](components-catalog.md) と [component-snippets.md](component-snippets.md) を参照し、`dads-button`、`dads-input-text`、`dads-select`（`.dads-select__chevron` 必須）、`dads-checkbox`、`dads-radio`、`dads-textarea`、`dads-form-control-label`、`dads-table`、`dads-notification-banner`（`.dads-notification-banner__icon` 必須）、`dads-accordion` 等を正確な DOM 構造で記述する。
2. **「操作できる」実在感を作る**：
   - メニュー、パンくず、ヘッダーのリンクは、どれも実際に画面を切り替える。行き先のない `#` だけのリンクを置かない（下の「画面を切り替える」）。
   - タブ切替（`role="tablist"` / `role="tab"` / `aria-controls`）は `scripts/bundle.mjs` が自動配線する。同じ画面の中で表示を切り替えるときだけ使い、メニューの行き先の代わりにしない。
   - 申請・保存・ステータス更新などの主要操作は、軽量なインライン JS（`--script`）で画面状態（一覧への追加、確認バナー表示、バリデーションエラー表示など）が実際に動くようにする。
3. **現実的な日本語業務データを入れる**：`Lorem ipsum` や `テスト1` ではなく、実際の業務に近い項目名・金額・ステータス・エラー文言を使う。
4. **アクセシビリティ**：すべての入力に `<label>` と必須/任意表示（`dads-form-control-label`）、フォーカス移動、エラー表示（`aria-invalid`）を備える。
5. 見た目を整えるためだけに独自 CSS を大量に書かず、DADS コンポーネントと `.dads-mock-*` シェルクラスを使う。

## 画面を切り替える

業務画面のモックは、メニューの項目ごとに画面を持つ。画面は `main` の中に並べ、それぞれに `id` と `data-screen` を付ける。最初の画面のほかは `hidden` にしておく。切り替えは `scripts/bundle.mjs` が同梱する実行時スクリプトが、URL の `#` で行う。

```html
<a class="dads-menu-list__item" data-type="standard" data-size="regular" href="#screen-requests">申請一覧</a>
<a class="dads-menu-list__item" data-type="standard" data-size="regular" href="#screen-approvals">承認待ち</a>

<main id="main-content" class="dads-mock-main" tabindex="-1">
  <div id="screen-requests" data-screen="screen-requests"> h1、一覧、<a href="#screen-new" class="dads-button" …>新規申請</a> </div>
  <div id="screen-new" data-screen="screen-requests" hidden> パンくず（申請一覧へ）、h1、フォーム </div>
  <div id="screen-approvals" data-screen="screen-approvals" hidden> … </div>
</main>
```

- メニュー、パンくず、ヘッダーのアプリ名や「お知らせ」、画面を移るボタンは、行き先の画面の `id` への `<a href="#…">` で書く。見た目がボタンでも `a.dads-button` にする。
- `data-screen` には、その画面でメニューのどの項目を選ばれた状態にするかを書く。新規作成のように一覧から開く画面は、一覧の画面の id を書く。
- 画面を移ると、メニューの項目に `aria-current="page"` と `data-current` が付き、開いているドロワーが閉じ、`h1` にフォーカスが移り、ページの先頭に戻る。ブラウザーの戻る・進むでも画面が戻る。
- スクリプトから画面を移るときは `location.hash = '#screen-requests'` と書く（申請したら一覧に戻る、など）。画面が替わるたびに `document` に `cj-screen` イベントが届くので、前の画面のお知らせを消す、集計を数え直す、といった処理はそこに書く。
- メニューにある項目の画面は、すべて中身を作る。作らない項目はメニューに置かない。

## バンドル例

```sh
node scripts/bundle.mjs \
  --type mockup \
  --palette blue \
  --title "業務画面 UI モック" \
  --input body.html \
  --output output.html \
  [--script mock-behavior.js]
```
