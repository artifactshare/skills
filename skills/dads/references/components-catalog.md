# DADS Component Catalog (Auto-generated)

Below are all 43 components from `digital-go-jp/design-system-example-components-html` (MIT).
Any `.dads-*` class used in your body HTML is automatically detected and tree-shaken into the single HTML output by `scripts/bundle.mjs`.
The table lists the main classes. The `Attributes and markup` section below copies each component's upstream spec: the attributes it reads, such as `data-size` and `data-type`, their values, and its markup rules. Components without an upstream spec have no entry there.

| Component | Primary CSS Classes |
|---|---|
| `accordion` | `.dads-accordion` |
| `blockquote` | `.dads-blockquote` |
| `breadcrumb` | `.dads-breadcrumb` |
| `button` | `.dads-button` |
| `calendar` | `.dads-calendar` |
| `card` | `.dads-card-example-1`, `.dads-card-example-1-list`, `.dads-card-example-2`, `.dads-card-example-2-list` |
| `carousel` | `.dads-carousel`, `.dads-carousel-single` |
| `checkbox` | `.dads-checkbox` |
| `chip-label` | `.dads-chip-label` |
| `date-picker` | `.dads-date-picker` |
| `description-list` | `.dads-description-list` |
| `disclosure` | `.dads-disclosure` |
| `divider` | `.dads-divider` |
| `drawer` | `.dads-drawer` |
| `emergency-banner` | `.dads-emergency-banner` |
| `file-upload` | `.dads-file-upload` |
| `form-control-label` | `.dads-form-control-label` |
| `hamburger-menu-button` | `.dads-hamburger-menu-button` |
| `heading` | `.dads-heading` |
| `horizontal-menu` | `.dads-horizontal-menu` |
| `image` | `.dads-image` |
| `input-text` | `.dads-input-text` |
| `language-selector` | `.dads-language-selector` |
| `link` | `.dads-link` |
| `list` | `.dads-list` |
| `menu-list` | `.dads-menu-list` |
| `menu-list-box` | `.dads-menu-list-box` |
| `modal-dialog` | `.dads-modal-dialog` |
| `notice-block` | `.dads-notice-block` |
| `notification-banner` | `.dads-notification-banner` |
| `page-navigation` | `.dads-page-navigation` |
| `progress-indicator` | `.dads-progress-indicator` |
| `radio` | `.dads-radio` |
| `resource-list` | `.dads-resource-list` |
| `search-box` | `.dads-search-box` |
| `select` | `.dads-select` |
| `step-navigation` | `.dads-step-navigation` |
| `switch` | `.dads-switch-mode`, `.dads-switch-on-off` |
| `tab` | `.dads-tab` |
| `table` | `.dads-table` |
| `textarea` | `.dads-textarea` |
| `toc` | `.dads-toc` |
| `utility-link` | `.dads-utility-link` |

## Attributes and markup

### `button`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-type` | `solid-fill`, `outline`, `text` | ボタンのスタイル |
| `data-size` | `lg`, `md`, `sm`, `xs` | ボタンのサイズ |

### `calendar`

#### 選択可能範囲

`min-date`および`max-date`属性を使用して、ユーザーが選択できる日付の範囲を制限できます。`YYYY-MM-DD`形式で指定します。

```html
<dads-calendar min-date="2023-01-01" max-date="2024-12-31">
  ...
</dads-calendar>
```

指定した日付はいずれも「選択可能」な日付として取り扱われます。日付を指定しない場合、デフォルトで1年前から1年後までの範囲が選択可能になります。

#### イベント

`dads-calendar`は、日付が選択されたときに`date-selected`イベントを発火します。このイベントは、選択された日付を含むオブジェクトを`detail`プロパティに持ちます。

```javascript
const calendar = document.querySelector("dads-calendar");
calendar.addEventListener("date-selected", (e) => {
  const date = e.detail.date;
  if (date) {
    console.log("選択された日付:", date);
  } else {
    console.log("日付が削除されました");
  }
});
```

#### キーボード操作

カレンダーグリッド内では、以下のキーボード操作がサポートされています。

| キー | 動作 |
| --- | --- |
| 矢印キー（上下左右） | 日付間を移動 |
| Enter / Space | 日付を選択 |

### `carousel`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `breakpoint-rem` | 数値（例：`64`） | レスポンシブのブレークポイント。単位は`rem` |
| `data-js-unit` | 文字列（例：`スライド`） | スライドの番号に前置きする単位 |

### `checkbox`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-size` | `sm`, `md`, `lg` | チェックボックスのサイズ |

### `chip-label`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-style` | `text`, `outlined`, `filled-1`, `filled-2` | チップラベルのスタイル |
| `data-color` | `gray`, `blue`, `light-blue`, `cyan`, `green`, `lime`, `yellow`, `orange`, `red`, `magenta`, `purple` | チップラベルの色 |

### `date-picker`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-type` | `consolidated`, `separated` | 日付ピッカーの表示タイプ |
| `data-size`（controls要素） | `sm`, `md`, `lg` | コントロールのサイズ |

#### 2タイプの日付ピッカー

##### Consolidated（統合型）

年、月、日の3つの入力欄がひとつのまとまった操作領域として表示されます。キーボードの左右キーによるフィールド間のナビゲーションをサポートしています。

Consolidated

##### Separated（分割型）

年、月、日の各フィールドが視覚的に分割されて表示されます。キーボードの左右キーによるフィールド間のナビゲーションは行えません。

Separated

#### カレンダー機能

カレンダーアイコンをクリックして開くポップアップから日付を選択できます。カレンダー機能は任意で追加できる機能のため、ConsolidatedおよびSeparatedそれぞれに、カレンダー付きのバリエーションを用意しています。

ConsolidatedWithCalendar

SeparatedWithCalendar

#### date-picker.js の機能

- カスタム要素 `<dads-date-picker>` を定義
- Consolidatedタイプでキーボードナビゲーション（←→キーによるフィールド間移動）を実装
- カレンダーアイコンのクリックでポップアップを開閉
- カレンダーで日付を選択すると各入力欄に値を反映
- `Esc`キーによる閉じる操作、`Tab`キーによるフォーカストラップをサポート
- バリデーション機構は含まない

#### calendar.js の機能

- カスタム要素 `<dads-calendar>` を定義
- `min-date` / `max-date` 属性で日付範囲を設定可能
- 日付選択時に `date-selected` カスタムイベントを発火
- 「前月／次月」「今日」「削除」ボタンをサポート
- カレンダーUIにおける標準的なキーボードナビゲーションをサポート

### `description-list`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-marker` | `bullet`, `custom` | マーカーの種類 |

### `divider`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-color` | `solid-gray-420`, `solid-gray-536`, `black` | 線の色 |
| `data-style` | `solid`, `dashed` | 線のスタイル |
| `data-width` | `1`, `2`, `3`, `4` | 線の太さ（px） |

### `drawer`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-placement` | `left`, `right` | ドロワーの表示位置 |

### `file-upload`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `max-files` | 数値 | 選択可能なファイル数の上限 |
| `max-file-size` | サイズ文字列（例：`5MB`） | 1ファイルあたりのサイズ上限 |
| `max-total-size` | サイズ文字列（例：`10MB`） | 全ファイルの合計サイズ上限 |

サイズの単位は `B`, `KB`, `MB`, `GB` が使用できます。

#### 機能仕様

- **ファイル選択**: ボタンクリックまたはドラッグ＆ドロップでファイルを選択
- **バリデーション**: ファイル数、ファイルサイズ、ファイル形式のクライアントサイド検証。エラーがあるファイルは一覧内で個別にハイライト表示される
- **ドロップエリア拡張**: チェックボックスでブラウザウィンドウ全体をドロップエリアに拡張可能
- **スクリーンリーダー対応**: ドラッグ＆ドロップ時のライブリージョンによる読み上げ

### `form-control-label`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-size` | `sm`, `md`, `lg` | ラベルのサイズ |

### `hamburger-menu-button`

#### バリエーション

このコンポーネントには2種類のスタイルがあります。

##### デスクトップ・モバイル共通コンポーネント

原則としてこちらを使用します。

DesktopAndMobile

##### モバイル条件付きコンポーネント

ヘッダーの領域が限定され、デスクトップ・モバイル共通コンポーネントを使用するために十分な領域が確保できない場合に限り使用できるコンポーネントです。

MobileConditional

MobileConditionalEn

### `heading`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-size` | `64`, `57`, `45`, `36`, `32`, `28`, `24`, `20`, `18`, `16` | 見出しのフォントサイズ（px相当） |
| `data-chip` | （属性の有無） | 左端に縦線を表示 |
| `data-rule` | `8`, `6`, `4`, `2` | 下線の太さ（px相当） |

### `horizontal-menu`

#### 機能仕様

- **リンク項目**: `<a>`要素を使用し、`href`属性で遷移先を指定します
- **サブメニュー付き項目**: `<button>`要素を使用し、`aria-expanded`属性でサブメニューの開閉状態を示します
- **現在地表示**: `aria-current`属性を設定すると、現在のページであることを視覚的に示します

### `input-text`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-size` | `sm`, `md`, `lg` | インプットテキストの高さ |

### `language-selector`

#### 機能仕様

ランゲージセレクターは`<dads-language-selector>`カスタム要素として実装されており、以下の機能を提供します。

##### キーボード操作

| キー | 動作 |
| --- | --- |
| `Enter` / `Space` | メニューの開閉 |
| `↓` | 次のメニュー項目にフォーカス移動（開いている場合） |
| `↑` | 前のメニュー項目にフォーカス移動（開いている場合） |
| `Home` | 最初のメニュー項目にフォーカス移動 |
| `End` | 最後のメニュー項目にフォーカス移動 |
| `Escape` | メニューを閉じてボタンにフォーカス移動 |

##### その他の動作

- メニュー外をクリックするとメニューが閉じます
- メニュー項目をクリックするとメニューが閉じてボタンにフォーカスが戻ります
- フォーカスがメニュー外に移動するとメニューが閉じます

### `list`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-spacing` | `4`, `8`, `12` | リスト項目間の垂直方向の間隔（px）|
| `data-marker` | `number` | 番号付きリストとして表示 |

### `menu-list`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-type` | `standard`, `box` | メニュー項目のスタイル。`standard`は角丸、`box`は矩形 |
| `data-size` | `regular`, `small` | メニュー項目のサイズ |

#### 状態属性

| 属性 | 説明 |
| --- | --- |
| `data-current` | 現在選択中のメニュー項目を示す |
| `data-expanded` | 子メニューが展開されていることを示す（エンドアイコンが180度回転） |

#### CSSカスタムプロパティ

| プロパティ | 説明 |
| --- | --- |
| `--menu-list-indentation` | インデントレベル（子メニューに`1`、孫メニューに`2`など） |

### `menu-list-box`

#### バリエーション

| 属性 | 要素 | 値 | 説明 |
| --- | --- | --- | --- |
| `data-size` | opener | `sm`, `md` | オープナーボタンのサイズ |
| `data-style` | opener | `text`, `outlined`, `filled` | オープナーボタンのスタイル |
| `data-text-weight` | opener | `normal`, `bold` | オープナーボタンのフォントウェイト |

#### 機能仕様

##### カスタム要素

`<dads-menu-list-box>`はカスタム要素として実装されており、以下の機能を提供します。

- メニューの開閉
- キーボードナビゲーション
- フォーカス管理
- 外部クリックでの閉じ処理

##### キーボード操作

| キー | オープナーにフォーカス時 | メニュー項目にフォーカス時 |
| --- | --- | --- |
| `Enter` / `Space` | メニューを開閉 | 項目を選択 |
| `↓` | メニューを開き最初の項目にフォーカス | 次の項目にフォーカス |
| `↑` | メニューを開き最後の項目にフォーカス | 前の項目にフォーカス |
| `Home` | — | 最初の項目にフォーカス |
| `End` | — | 最後の項目にフォーカス |
| `Escape` | — | メニューを閉じてオープナーにフォーカス |

##### カスタムイベント

メニュー項目が選択されると`menuitemselect`イベントが発火します。

```javascript
menuListBox.addEventListener('menuitemselect', (event) => {
  console.log(event.detail.selectedItem);   // 選択されたDOM要素
  console.log(event.detail.selectedValue);  // 選択された項目のテキスト
  console.log(event.detail.selectedIndex);  // 選択された項目のインデックス
});
```

### `notice-block`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-style` | `border-rounded` | 白い背景、枠線、角丸 |
| `data-style` | `border-solid` | 白い背景、枠線、左側の太い線 |
| `data-style` | `fill-rounded` | 色付きの背景、枠線、角丸 |
| `data-style` | `fill-solid` | 色付きの背景、枠線、左側の太い線 |
| `data-color` | `gray`, `light-blue` | 枠線と背景の色 |

### `notification-banner`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-style` | `standard`, `color-chip` | バナーのスタイル。`standard`は角丸とボーダー、`color-chip`は左側にカラーチップを表示 |
| `data-type` | `success`, `error`, `warning`, `info-1`, `info-2` | バナーのタイプ。メッセージの種類に応じた色とアイコンを表示 |

#### タイプ別の用途

| タイプ | 用途 |
| --- | --- |
| `success` | 操作が正常に完了したことを伝える |
| `error` | エラーや問題が発生したことを伝える |
| `warning` | 注意が必要な状況を伝える |
| `info-1` | 情報を伝える（プライマリーカラー） |
| `info-2` | 情報を伝える（グレー） |

### `progress-indicator`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-type` | `stacked`, `inlined`, `stacked-underlay` | レイアウトタイプ。`stacked`はインジケーターとラベルを縦並び、`inlined`は横並び、`stacked-underlay`は縦並び+背景パネル付き |
| `intent` | `explicit`, `passive` | スクリーンリーダーへの通知方法。`explicit`はユーザーの明示的な操作で起動する場合（通知あり）、`passive`はスクロール等の暗黙的な操作で起動する場合（通知なし） |
| `value` | `0`〜`100`の数値 | 進捗率。指定すると確定進捗（Fill）モード、省略すると不確定進捗（Loop）モード |
| `announce-interval` | 秒単位の正の数値 | スクリーンリーダーへの進捗通知間隔（秒）。省略時は`5`。`intent="explicit"`のときのみ有効 |

##### インジケーターの形状

インジケーターの形状はマークアップ内のSVG要素で決まります。サイズによってSVGのパスが異なるため、使用するサイズのSVGをコピーして使用してください。

###### スピナー（大・48px）

```html
<svg class="dads-progress-indicator__spinner" data-js-indicator width="48" height="48" viewBox="0 0 48 48" stroke="currentcolor" fill="none" aria-hidden="true">
  <circle class="dads-progress-indicator__track" cx="24" cy="24" r="22" stroke-width="4"></circle>
  <g><g><circle class="dads-progress-indicator__bar" cx="24" cy="24" r="22" stroke-width="4" pathLength="100"></circle></g></g>
  <circle class="dads-progress-indicator__border" cx="24" cy="24" r="23.5" stroke-width="1"></circle>
</svg>
```

###### スピナー（小・24px）

```html
<svg class="dads-progress-indicator__spinner" data-js-indicator width="24" height="24" viewBox="0 0 24 24" stroke="currentcolor" fill="none" aria-hidden="true">
  <circle class="dads-progress-indicator__track" cx="12" cy="12" r="8" stroke-width="3"></circle>
  <g><g><circle class="dads-progress-indicator__bar" cx="12" cy="12" r="8" stroke-width="3" pathLength="100"></circle></g></g>
  <circle class="dads-progress-indicator__border" cx="12" cy="12" r="9.5" stroke-width="1"></circle>
</svg>
```

###### リニア（大・240px）

```html
<svg class="dads-progress-indicator__linear" data-js-indicator width="240" height="4" viewBox="0 0 240 4" stroke="currentcolor" fill="none" aria-hidden="true">
  <line class="dads-progress-indicator__track" x1="0" y1="2" x2="240" y2="2" stroke-width="4"></line>
  <line class="dads-progress-indicator__bar" x1="0" y1="2" x2="240" y2="2" stroke-width="4" pathLength="100"></line>
  <line class="dads-progress-indicator__border" x1="0" y1="3.5" x2="240" y2="3.5" stroke-width="1"></line>
</svg>
```

###### リニア（小・80px）

```html
<svg class="dads-progress-indicator__linear" data-js-indicator width="80" height="4" viewBox="0 0 80 4" stroke="currentcolor" fill="none" aria-hidden="true">
  <line class="dads-progress-indicator__track" x1="0" y1="2" x2="80" y2="2" stroke-width="4"></line>
  <line class="dads-progress-indicator__bar" x1="0" y1="2" x2="80" y2="2" stroke-width="4" pathLength="100"></line>
  <line class="dads-progress-indicator__border" x1="0" y1="3.5" x2="80" y2="3.5" stroke-width="1"></line>
</svg>
```

###### 静的インジケーター（大・48px）

```html
<svg class="dads-progress-indicator__static" data-js-indicator width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
  <path fill="currentcolor" d="M17 15c0 2.5 2.2 7 7 7s7-5 7-7H17ZM15 42h18c0-2-1-4.5-1-4.5L24 34l-8 3.5S15 40 15 42Z"/>
  <path fill="none" stroke="currentcolor" stroke-width="2" d="M24 24C34.5 24 35.5 6 35.5 4.8V4M24 24C13.5 24 12.5 6 12.5 4.8V4M24 24c7 0 11.5 11.8 11.5 18.3V44M24 24c-7 0-11.5 11.8-11.5 18.3V44M9 4h30M9 44h30"/>
  <circle cx="24" cy="28" r="1" fill="currentcolor"/>
  <circle cx="24" cy="31" r="1" fill="currentcolor"/>
</svg>
```

###### 静的インジケーター（小・24px）

```html
<svg class="dads-progress-indicator__static" data-js-indicator width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
  <path fill="currentcolor" d="M9 6c0 1.8 1.1 5 3.5 5S16 7.4 16 6H9ZM8 21h9c0-1-.5-2.2-.5-2.2l-4-1.8-4 1.8S8 20 8 21Z"/>
  <path fill="none" stroke="currentcolor" d="M4 1.5h17m-17 21h17M6 1.5C6 5.1 7.6 12 12.5 12S18.9 5 19 1.5M19 22.5c.3-3.7-2.2-10.5-6.5-10.5S5.7 18.8 6 22.5"/>
  <circle cx="12.5" cy="13.5" r=".5" fill="currentcolor"/>
  <circle cx="12.5" cy="15.5" r=".5" fill="currentcolor"/>
</svg>
```

#### 機能仕様

##### 進捗モード

- **Loop（不確定進捗）**: `value`属性を省略した場合。処理時間が不明な場合に使用します。インジケーターがループアニメーションを表示します。
- **Fill（確定進捗）**: `value`属性を指定した場合。進捗率が把握できる場合に使用します。`value`の値に応じてインジケーターが充填されます。パーセンテージ表示用の`dads-progress-indicator__percentage`要素がある場合、自動的に進捗率が表示されます。

##### スクリーンリーダー通知（`intent="explicit"`の場合）

`intent="explicit"`が設定されている場合、以下のタイミングでスクリーンリーダーに通知されます。

| タイミング | 通知内容 |
| --- | --- |
| ローディング開始時 | 「読み込みを開始しました」 |
| 開始から`announce-interval`秒後 | 不確定進捗: 「読み込み中です」 / 確定進捗: 「\{value\}% 読み込みました。」 |
| 以降`announce-interval`秒ごと | 同上（繰り返し通知） |
| ローディング完了時 | 「読み込みが完了しました」 |

##### `prefers-reduced-motion`

`prefers-reduced-motion: reduce`が有効な環境では、スピナーおよびリニアのアニメーションが停止されます。

### `radio`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-size` | `sm`, `md`, `lg` | ラジオボタンのサイズ |

### `resource-list`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-style` | `list`, `frame` | リストアイテムのスタイル。`list`は下線のみ、`frame`は枠で囲む |
| `data-interaction` | `whole` | 行全体をクリック可能にする場合に設定（チェックボックス／ラジオボタン付きの場合のみ） |

### `search-box`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-size` | `lg`（デフォルト）, `md`, `sm` | 検索ボックスのサイズ |

### `select`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-size` | `sm`, `md`, `lg` | セレクトボックスの高さ |

### `step-navigation`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-orientation` | `horizontal`, `vertical` | ステップナビゲーションの向き |
| `data-size` | `normal`, `small` | ステップナビゲーションのサイズ |

#### ステップの位置属性

| 属性 | 説明 |
| --- | --- |
| `data-first` | 最初のステップであることを示す（上部/左部の接続線を非表示にする） |
| `data-last` | 最後のステップであることを示す（下部/右部の接続線を非表示にする） |

### `switch`

スイッチには用途が異なる2タイプがあります。

| タイプ | 説明 | 内部要素 |
| --- | --- | --- |
| オン／オフ（`dads-switch-on-off`） | オン・オフの2値を切り替える | `<button role="switch">` |
| モード（`dads-switch-mode`） | 2つの選択肢を左右のラベル付きで切り替える | `<button role="switch">` × 2 |

#### 機能仕様

`<dads-switch-on-off>`・`<dads-switch-mode>` カスタム要素は以下の操作をサポートします：

- **クリック**: `role="switch"` の `<button>` をクリックすると状態が切り替わります。ネイティブの `<button>` 要素であるため、フォーカスした状態でのスペースキー・エンターキーによる操作も同様に機能します。
- **モードスイッチでは、どちらの選択肢をクリックしても状態がトグルします**（2択のため、選択中の側をクリックした場合も反対側に切り替わります）。

切り替え時は、クリックされた `<button>` から `change` イベントおよび `input` イベントが発火します（`bubbles: true`）。

### `table`

#### バリエーション

##### サイズ・レイアウト

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-size` | `dense` | テーブルの行の高さを小さくし、データテーブルの表示にする |
| `data-width` | `full` | テーブルの幅をコンテナ幅まで広げる |
| `data-layout` | `fixed` | テーブルレイアウトを固定（`table-layout: fixed`）に設定する |

##### 行のスタイリング

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-row-stripe` | （値なし） | 偶数行に背景色を付けてストライプ表示にする |
| `data-row-hover-highlight` | （値なし） | 行にホバーした際のハイライト表示を有効にする |
| `data-selectable` | （値なし） | チェックボックスで選択された行のハイライト表示を有効にする |

##### 背景色

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-bg` | `white` | 背景色を白に設定する |
| `data-bg` | `solid-gray-50` | 背景色をグレー50に設定する |
| `data-bg` | `solid-gray-100` | 背景色をグレー100に設定する |
| `data-bg` | `transparent` | 背景色を透明に設定する |

##### ボーダー

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-border` | （値なし）, `top`, `bottom`, `left`, `right`, `hidden`, `*-hidden` | 指定した要素自体にボーダーを表示する |
| `data-cell-border` | （値なし）, `top`, `bottom`, `left`, `right` | 指定した要素の子孫であるセル（`<td>`および`<th>`）にボーダーを表示する |

### `toc`

#### バリエーション

| 属性 | 値 | 説明 |
| --- | --- | --- |
| `data-border` | なし（デフォルト）, `dotted`, `solid` | 枠線のスタイル |
