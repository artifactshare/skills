---
name: carbon
description: Independent third-party skill that generates business documents as single HTML files from templates built with IBM's Carbon Design System (Apache-2.0) official CSS, icons and Carbon Charts palettes - reports, proposals, meeting minutes and internal guides, monthly KPI dashboards, 16:9 meeting slides and business-app screen mockups (web / cloud AI edition, no scripts needed). Writes the document in the language of the request, Japanese or English (報告書・提案書・議事録・社内ガイド・KPI ダッシュボード・スライド・業務画面のモック).
license: MIT
compatibility: gemini, gemini-in-chrome, claude-web
---

# carbon — business documents with the Carbon Design System (web / cloud AI edition)

> Independent third-party skill maintained by Artifact Share. Not affiliated with, sponsored by, or endorsed by IBM. The templates contain Apache-2.0 CSS and icons from the Carbon Design System (`@carbon/styles`, `@carbon/charts`, `@carbon/icons`); their LICENSE files are in `LICENSES/`. IBM Plex is licensed under the SIL Open Font License.
> 本スキルは Artifact Share が公開する独立したサードパーティ製スキルで、IBM が提供・承認したものではありません。

This edition is for web AIs that cannot run scripts. Instead of the local edition's bundler, it uses finished HTML templates. The only theme is white.

## Language

- Write the document in the language the user writes in, or in the language they ask for. A Japanese request gets a Japanese document; an English request gets an English document.
- Set `lang` on the template's `<html>` to match: keep `lang="ja"` for Japanese, change it to `lang="en"` for English. Change nothing else in `<head>`.
- Rules about Japanese typesetting apply only to Japanese documents. The finished examples in the templates and in `charts.md` are in Japanese; for an English document, keep their structure and write the text in English.
- In an English document, write headings in sentence case, numbers with comma separators (`1,241`), dates as `Dec 3, 2026` and months as `Jun` or `November 2026`. Keep the currency of the source figures (for yen, `¥238M` or `JPY 238 million`). The data table button's label and the screen reader labels in the examples are Japanese; write them in English too.

## 1. Choose the document type

| Request examples | Template |
|---|---|
| Report, proposal, meeting minutes, internal guide, procedure | `references/template-doc.md` |
| Monthly or weekly KPIs, sales or progress dashboard | `references/template-dashboard.md` |
| Slides for an executive meeting, a regular meeting or a proposal (16:9) | `references/template-slides.md` |
| Business screen mockups such as request and approval, lists and input forms | `references/template-mockup.md` |

- For charts, copy a finished chart from `references/charts.md` and change only the values and coordinates.
- For icons, copy the `<svg>` in `references/icons.md` as it is.
- Write component markup as in `references/components.md`.

## 2. Steps

1. Read one template from the table above.
2. Use the template's `<head>`, `<style>` and `<script>` as they are, without leaving anything out or rewriting it (only `lang` on `<html>` may change).
3. Replace `{{TITLE}}` with the document title and `<!-- CONTENT_HERE -->` with the body, and output a complete single HTML file. Write the body in the same shape as the template's finished body example (table classes, `data-label`, the `div` around tables, the table of contents and so on).
4. Where Gemini's Canvas or Claude's Artifacts are available, output it as a single HTML file that previews as it is.

## 3. Rules

- Do not invent class names. Use only classes in the template's CSS. Do not add colors, shadows, rounded corners or gradients with `style` attributes.
- No hard-coded colors. Chart colors are set by the palette classes such as `fill-…`.
- Do not show a status (met, caution, missed) by color alone; show it with an Icon indicator or a Tag, together with words. Put an arrow icon on KPI changes.
- No small label above a heading (eyebrow) in either language: in English, no label above the `h1`; in Japanese, no English label above any heading. No emoji.
- Every table has a `<thead>`, and numeric columns are right-aligned (`cj-num`). Use one `h1` (in slides, only on the cover).
- Do not use real customer names or personal contact details in examples.
