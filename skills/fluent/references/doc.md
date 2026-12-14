# doc — 報告書・提案書・議事録・社内ガイド

`--type doc` は、Word や Loop のページのような 1 列の読み物を作る。本文は 16px／行の高さ 28px、見出しは Fluent の型の段（`h1` は `title1`、`h2` は `title3`、`h3` は `subtitle1`）で組む。

## 骨組み

```html
<main class="fj-doc">
  <header class="fj-doc__header">
    <h1>2026年度 上期 営業活動報告書</h1>
    <p class="fj-doc__lead">結論を 2〜3 文で書く。読み手が最初に知りたいことから書く。</p>
    <dl class="fj-doc__meta">
      <div><dt>作成</dt><dd>営業企画部</dd></div>
      <div><dt>発行日</dt><dd>2026年10月15日</dd></div>
    </dl>
  </header>

  <section class="fj-section">
    <h2>要約</h2>
    <p>…</p>
  </section>

  <footer class="fj-doc__footer"><p>問い合わせ先や改訂の予定</p></footer>
</main>
```

- `h1` は 1 つだけにする。章は `section.fj-section > h2`、節は `h3` で書く。
- `section.fj-section` が 2 つ以上あると、バンドラーが目次を作る。幅 66rem 以上では左の列に固定の目次（`Link` の subtle）、それより狭い画面では見出しの下に開閉できる目次（Accordion）が入る。左の列の目次は、いま読んでいる章を太字で示す（`aria-current="location"`）。目次を手で書かない。
- 本文の `<ul>` `<ol>` は、素のまま書く。Fluent にはリストの部品がないので、このスキルの CSS が Fluent のトークンで組む。
- `<main class="fj-doc">` を省くと、バンドラーが本文全体を包む。

## 文書の型ごとの書き方

| 文書 | 冒頭に置くもの | よく使う部品 |
|---|---|---|
| 報告書 | 結論のリード文、対象期間 | グラフ、表（`tfoot` に合計）、Card |
| 提案書 | 頼みたいこと（判断事項）を最初の章に | 費用の表、効果のグラフ、注意の MessageBar（warning） |
| 議事録 | 決まったことを最初の章に、日時・出席者は `dl.fj-doc__meta` | 宿題の表（状況は Badge）、`fj-doc__footer` に訂正の連絡先 |
| 社内ガイド | 誰が・いつから・何をするかをリード文に | 手順の `<ol>`、連絡先の表、禁止事項の MessageBar（error）、よくある質問の Accordion |

## 表

素の `<table>` を書けば、バンドラーが Fluent の Table（`fui-Table`、`fui-TableRow`、`fui-TableCell` …）にする。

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
- 行の高さは Fluent の Table と同じ 44px。行の多い表は `<table data-size="small">`（34px）にできる。
- 数字だけの列は自動で右寄せになる（`fj-num`）。
- 見出しが 1 行で 3 列以上の表は、幅 600px 以下で 1 行ずつのカードに組み替わる。各セルには見出しが `data-label` として付く。`colspan` や `rowspan` を使う表は組み替えず、横にスクロールさせる。
- `<caption>` は表の題として表の上に出る。

## 注意と補足

- 読み手に止まってほしい注意は MessageBar（`fui-MessageBar--warning` か `--error`）で 1 つの章に 1 つまでにする。色だけで伝えず、題（`fui-MessageBarTitle`）に「〜しないでください」のように言葉で書く。
- 補足のまとまりは Card（`fui-Card`）に入れる。並べるときは `<div class="fj-cards">` で包む。Card に色の帯や太い片側の線を足さない。
- よくある質問は Accordion（[components.md](components.md)）で書く。文書の中では `fui-AccordionHeader--large`（16px）にすると本文と大きさがそろう。

## バンドル

```sh
node scripts/bundle.mjs --type doc --title "2026年度 上期 営業活動報告書" --input body.html --output report.html
```

## Fluent に決まりがなく、このスキルで足したこと

- 本文の大きさと行の高さ（16px／28px）。Fluent の `body1`（14px／20px）は画面の部品の文字で、日本語の長い文章には詰まりすぎる。
- 目次の置き方（広い画面では左の列、狭い画面では Accordion）と、読んでいる章の示し方（太字と `colorNeutralForeground1`。NavItem の選択の印のような横の棒は付けない）。
- Accordion の見出しが 2 行に折り返したときは、上下に `spacingVerticalS` を足す。Fluent の AccordionHeader は上下の余白が 0 で高さ 44px の最小値だけなので、折り返した見出しが隣とくっつく。1 行の見出しの高さは 44px のまま変わらない。
- 表の合計行（`tfoot`）は太字にし、上に線を引く。Fluent の Table には合計行の決まりがない。
- Fluent の Table は列の幅を固定し、スクリプトで幅を決める（`table-layout: fixed`）。静的なページでは列の幅を中身に合わせる（`auto`）。
