---
name: fluent
description: Independent third-party skill that uses the official assets of Microsoft's Fluent 2 design system as they are (@fluentui/tokens, the Fluent UI React v9 component styles, the Fluent UI React Charts DataVizPalette and Fluent System Icons, all MIT) to generate business documents as dependency-free single HTML files that sit naturally next to Word, PowerPoint and Teams - reports, proposals, meeting minutes and internal guides (doc), monthly KPI dashboards (dashboard), 16:9 meeting slides (slides) and business-app screen mockups (mockup). Charts are static SVG that follow the shapes and colors of Fluent UI React Charts. Writes the document in the language of the request, Japanese or English (報告書・提案書・議事録・社内ガイド・KPI ダッシュボード・スライド・業務画面のモック).
license: MIT
metadata:
  author: artifactshare
  version: "1.0.0"
---

# fluent — business documents with Fluent 2

> Independent third-party skill maintained by Artifact Share. Not affiliated with, sponsored by, or endorsed by Microsoft. It bundles MIT-licensed assets from Fluent UI (`@fluentui/tokens`, the Fluent UI React v9 component styles, the `@fluentui/react-charts` DataVizPalette and `@fluentui/svg-icons`) with their LICENSE files kept intact. Microsoft, Microsoft 365, Fluent and Segoe are trademarks of the Microsoft group of companies. Segoe UI is not bundled.
> 本スキルは Artifact Share が公開する独立したサードパーティ製スキルで、Microsoft が提供・承認したものではありません。Fluent UI の MIT ライセンスのアセットを、LICENSE を付けたまま同梱しています。Microsoft、Microsoft 365、Fluent、Segoe は Microsoft グループの商標です。Segoe UI は同梱していません。

Everything that affects the look comes from Fluent UI's official assets: colors, spacing, corner radii, shadows and type sizes from CSS variables named as in FluentProvider (`--colorNeutralForeground1`, `--spacingHorizontalM`, `--shadow4` and so on), components from the `fui-` classes that Fluent UI React v9 emits, icons from Fluent System Icons, and chart colors from the DataVizPalette. Only what Fluent has no rule for (Japanese typesetting, slides, dashboard layout) is added, and only with Fluent tokens.

## Language

- Write the document in the language the user writes in, or in the language they ask for. A Japanese request gets a Japanese document; an English request gets an English document.
- Pass that language to the bundler with `--lang` (`ja` is the default, `en` for English). It becomes `<html lang>`, which screen readers and the browser's line breaking rely on.
- Rules marked **Japanese documents** apply only when the document is Japanese. The guides' examples are in English; write the same structure in the document's language.
- In an English document, write headings in sentence case, numbers with comma separators (`1,241`), dates as `Dec 3, 2026` and months as `Jun` or `November 2026`. Keep the currency of the source figures (for yen, `¥238M` or `JPY 238 million`).

## 1. Choose the document type

Decide `--type` from the request, and read the matching guide before you write the body.

| Request examples | `--type` | Guide to read |
|---|---|---|
| Report, proposal, approval request explainer, meeting minutes, internal guide, procedure, policy explainer | `doc` | [references/doc.md](references/doc.md) |
| Monthly or weekly KPIs, sales or progress dashboard, a screen for regular monitoring | `dashboard` | [references/dashboard.md](references/dashboard.md) |
| Slides for an executive meeting, a regular meeting or a proposal (16:9, printable to PDF) | `slides` | [references/slides.md](references/slides.md) |
| Mockups of business-system screens such as request and approval, lists and input forms | `mockup` | [references/mockup.md](references/mockup.md) |

- To add charts or meters, read [references/charts.md](references/charts.md). They are written the same way in every type.
- Write component markup exactly as in [references/components.md](references/components.md). Do not invent class names.

## 2. How to write

1. Put the reader, and what you want the reader to decide or know, into one sentence. Make that the `h1` (each `h2` in slides) and the lead.
2. Write only the body (`body.html`). Do not write `<html>`, `<head>`, `<style>` or any CSS. The bundler turns a plain `<table>` into a Fluent Table.
3. Write charts as `<div data-chart="…"><script type="application/json">{…}</script></div>`. Do not set colors.
4. Only when the screen needs behavior (filtering a table, submitting a form), write a separate JS file. Create elements with `document.createElement` and `textContent`, and make no network requests.
5. Combine everything into one HTML file with the bundled bundler.
6. If `[anti-slop]` appears on standard error, fix the body and bundle again.

## 3. Bundle

```sh
node scripts/bundle.mjs \
  --type doc|dashboard|slides|mockup \
  --title "Document title" \
  --input body.html \
  --output output.html \
  [--lang ja|en] \
  [--theme light|dark] \
  [--script behavior.js]
```

- Only the CSS for the components the body uses is taken from the CSS translated from the Fluent UI React v9 styles and embedded. The output is one HTML file, with no separate image or CSS files and no external requests.
- `--theme` is Fluent's web light theme (`webLightTheme`) or dark theme (`webDarkTheme`). The default is `light`. Chart colors follow the theme. To make only part of the page dark, put `data-fluent-theme="dark"` on that element (for example a slide cover).
- The bundler adds icons and the content Fluent UI inserts itself (the Checkbox check mark, the Select arrow, the MessageBar intent icon, Avatar initials).
- Bundle once, after the body is finished. Do not run it after every small edit.

## 4. Type and Japanese typesetting (applied automatically)

- No web fonts are loaded. Segoe UI cannot be redistributed, so only the fonts on the reader's device can be used. An English page uses Fluent 2's own font stack (Segoe UI first). A Japanese page puts the order Fluent UI uses for Japanese first (Yu Gothic UI, Meiryo UI, Meiryo), followed by Hiragino Kaku Gothic for macOS and iOS, Segoe UI, and Noto Sans JP for Android and others. On Windows the page uses the same fonts as Microsoft 365.
- Type sizes follow Fluent's type ramp (`body1` 14px, `subtitle1` 20px, `title1` 32px and so on). Only doc body text is 16px with a 28px line height, because `body1`'s line height is too tight for running Japanese text.
- Numbers use tabular figures (`tabular-nums`). Numeric table columns are right-aligned.

Japanese documents also get:

- Line breaks that never start a line with punctuation or a small っ (`line-break: strict`), breaks between phrases (`word-break: auto-phrase`), and space between Japanese and Latin letters or digits (`text-autospace`).
- Tighter spacing (`palt`) on headings only; body text is not tightened.

## 5. Don'ts

The bundler reports most of these as `[anti-slop]` when it bundles.

- Use only Fluent's shadow tokens (`var(--shadow2)` to `var(--shadow64)`). Card already has `shadow4`. No large blurred shadows, glows, gradients or text shadows.
- Use only Fluent's corner radius tokens (`var(--borderRadiusMedium)` and so on). Do not add a thick one-sided line (a color stripe) to cards.
- Do not paint large areas in the brand blue (`colorBrandBackground`). Use it only for the primary button, selection marks and small accents.
- No small label above a heading (eyebrow, such as `OVERVIEW`) in either language: in English, no label above the `h1`; in Japanese, no English label above any heading.
- No emoji in place of icons. Use Fluent System Icons (`<svg data-icon="…">`).
- No hard-coded colors (`#0f6cbd`, `rgb()` and so on). UI colors come only from the `--color*` tokens, chart colors only from the DataVizPalette.
- Do not show a status (met, caution, missed) by color alone. Show it with a Badge, a MessageBar or a Field validation message, together with an icon and words. Put an arrow icon on KPI changes.
- Do not set `font-family`.
- Keep Badge and button text to one to three words: they stay on one line and never wrap. Do not cut document content (headings, card titles, KPI labels, table cells) with `text-overflow: ellipsis` or a line clamp; let it wrap, or shorten the words. Write a date in a table cell as `<time datetime="…">`: it stays on one line.
- Every table has a `<thead>`. Use one `h1` (except in slides).

## 6. Final check

- [ ] The `h1` and the lead alone tell what the document is and what it wants to say.
- [ ] Every number has its unit and says what it is compared with. Chart titles state the takeaway.
- [ ] Bundling prints no `[anti-slop]`.
- [ ] It reads with `--theme dark` too (it does as long as no color is hard-coded).
- [ ] Nothing overflows sideways at 390px wide (tables turn into cards or scroll sideways). For slides, check every slide.
- [ ] `--lang` matches the language the document is written in.
- [ ] No real customer names, personal contact details or confidential figures appear in samples or examples.
