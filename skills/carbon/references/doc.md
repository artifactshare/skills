# doc — 報告書・提案書・議事録・社内ガイド

`--type doc` は、Carbon の 2x Grid に乗せた読み物のレイアウトを作る。本文は 16px／24px（`body-02`）で組む。

## 骨組み

```html
<main class="cj-doc">
  <header class="cj-doc__header">
    <h1>2026年度 上期 営業活動報告書</h1>
    <p class="cj-doc__lead">結論を 2〜3 文で書く。読み手が最初に知りたいことから書く。</p>
    <dl class="cj-doc__meta">
      <div><dt>作成</dt><dd>営業企画部</dd></div>
      <div><dt>発行日</dt><dd>2026年10月15日</dd></div>
    </dl>
  </header>

  <section class="cj-section">
    <h2>要約</h2>
    <p>…</p>
  </section>

  <footer class="cj-doc__footer"><p>問い合わせ先や改訂の予定</p></footer>
</main>
```

- `h1` は 1 つだけにする。章は `section.cj-section > h2`、節は `h3` で書く。
- `section.cj-section` が 2 つ以上あると、バンドラーが目次を作る。幅 66rem 以上では左の列に固定の目次、それより狭い画面では見出しの下に開閉できる目次（Accordion）が入る。目次を手で書かない。
- 本文の `<ul>` `<ol>` は、そのまま書けば Carbon のリスト（`cds--list--unordered` / `cds--list--ordered`）になる。
- `<main class="cj-doc">` を省くと、バンドラーが本文全体を包む。

## 文書の型ごとの書き方

| 文書 | 冒頭に置くもの | よく使う部品 |
|---|---|---|
| 報告書 | 結論のリード文、対象期間 | グラフ、表（`tfoot` に合計）、Tile |
| 提案書 | 頼みたいこと（判断事項）を最初の章に | 費用の表、効果のグラフ、注意の Inline notification |
| 議事録 | 決まったことを最初の章に、日時・出席者は `dl.cj-doc__meta` | 宿題の表（状況は Tag）、`cj-doc__footer` に訂正の連絡先 |
| 社内ガイド | 誰が・いつから・何をするかをリード文に | 手順の `<ol>`、連絡先の表、よくある質問の Accordion |

## 表

素の `<table>` を書けば、バンドラーが Carbon の Data table にする。

```html
<table>
  <caption>部門別の売上高</caption>
  <thead><tr><th>部門</th><th>売上高（百万円）</th><th>計画比</th></tr></thead>
  <tbody>
    <tr><td>法人ソリューション部</td><td>540</td><td>106%</td></tr>
  </tbody>
  <tfoot><tr><td>合計</td><td>1,241</td><td>104%</td></tr></tfoot>
</table>
```

- 必ず `<thead>` と `<th>` を書く。単位は見出しに書き、セルには数字だけを書く。
- 数字だけの列は自動で右寄せになる（`cj-num`）。
- 見出しが 1 行で 3 列以上の表は、幅 600px 以下で 1 行ずつのカードに組み替わる。各セルには見出しが `data-label` として付く。`colspan` や `rowspan` を使う表は組み替えず、横にスクロールさせる。
- `<caption>` は表の題として Carbon の表題の見た目で出る。題と説明を出したいときは [components.md](components.md) の Table container を使う。

## 注意と補足

- 読み手に止まってほしい注意は Inline notification（`--warning` か `--error`）で 1 つの章に 1 つまでにする。色だけで伝えず、題に「〜しないでください」のように言葉で書く。
- 補足のまとまりは `div.cds--tile` に入れる。Tile に色の帯や太い片側の線を足さない。
- よくある質問は Accordion（[components.md](components.md)）で書く。

## バンドル

```sh
node scripts/bundle.mjs --type doc --title "2026年度 上期 営業活動報告書" --input body.html --output report.html
```
