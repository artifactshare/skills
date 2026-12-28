---
name: dads
description: Independent third-party skill that uses the public MIT assets of Japan's Digital Agency Design System (DADS) - design tokens, all 43 components and the 7-color palettes - to generate business documents (doc), KPI dashboards (dashboard), 16:9 presentation slides (slides) and working business-app UI mockups (mockup) as zero-dependency single HTML files. Switches type by argument (doc / dashboard / slides / mockup) or by the request. Writes the document in the language of the request, Japanese or English (デジタル庁デザインシステム・実務ドキュメント・KPI ダッシュボード・スライド・UI モック).
license: MIT
metadata:
  author: artifactshare
  version: "1.1.0"
---

# dads — single HTML documents, dashboards, slides and UI mockups with DADS

> Independent third-party skill maintained by Artifact Share (not affiliated with or endorsed by Japan's Digital Agency). Uses public MIT-licensed design tokens and component CSS from `digital-go-jp`.
> 本スキルは Artifact Share が公開する独立したサードパーティ製スキルです（デジタル庁の公式提供物ではありません）。

## Language

- Write the document in the language the user writes in, or in the language they ask for. A Japanese request gets a Japanese document; an English request gets an English document.
- Pass that language to the bundler with `--lang` (`ja` is the default, `en` for English). It becomes `<html lang>`, which screen readers and the browser's line breaking rely on.
- Rules marked **Japanese documents** apply only when the document is Japanese. The guides' examples are in English unless they show Japanese-specific behavior; write the same structure in the document's language.
- In an English document, write headings in sentence case, numbers with comma separators (`1,241`), dates as `Dec 3, 2026` and months as `Jun` or `November 2026`. Keep the currency of the source figures (for yen, `¥238M` or `JPY 238 million`).

## 1. Choose the type (by argument or by the request)

Depending on the user's argument (for example `/dads doc`, `/dads dashboard`, `/dads slides`, `/dads mockup`) or the request, read the one matching guide in `references/` before generating HTML.

| Argument (`--type`) | Use | Guide to read |
|---|---|---|
| `doc` | Technical evaluations, PR review guides, internal rules and guides, meeting minutes, reports | [references/doc.md](references/doc.md) |
| `dashboard` | Regular KPI monitoring, monthly or daily analysis, sales and progress dashboards | [references/dashboard.md](references/dashboard.md) |
| `slides` | Executive and regular meeting slides, tech talks, proposals (16:9, printable to PDF) | [references/slides.md](references/slides.md) |
| `mockup` | Business screen prototypes, application forms, working admin UI mockups | [references/mockup.md](references/mockup.md) |

For more DADS components, see [references/components-catalog.md](references/components-catalog.md) and [references/component-snippets.md](references/component-snippets.md). For diagrams (flows, architecture, Before/After, sequences, PR diffs) and declarative SVG charts (7 kinds), see [references/diagrams-and-charts.md](references/diagrams-and-charts.md).

## 2. Shared design and anti-slop rules

- **7-color palette (`--palette`)**: `blue` (default, standard), `light-blue` (light), `cyan` (technology, analysis), `green` (growth, health), `orange` (sales, campaigns), `red` (incidents, caution), `solid-gray` (neutral comparison).
- **Project theme**: if the project has its own CSS (for example `.artifactshare/theme.css`), override with `--theme`. Use it to set tokens (`--color-*`, `--dads-*`) such as the brand color. Do not write your own page layout, classes, gradients or table widths in it: build the page from the DADS parts, or the bundler warns.
- **No over-decoration (AI slop)**:
  - No decorative gradients, purple neon color schemes or heavy shadows.
  - Avoid eyebrow or kicker labels above headings (`01 / OVERVIEW` and the like: in English, no label above the `h1`; in Japanese, no English label above any heading) and heavy use of emoji icons, in either language.
  - Do not add a thick one-sided line (`border-left: 4px+` / `border-top: 4px+`) to rounded cards.
  - Do not fill every section with the same 3-column cards.
- **Text that fits**: keep chip label and button text to one to three words; they stay on one line and never wrap. Do not cut document content (headings, card titles, KPI labels, table cells) with `text-overflow: ellipsis` or a line clamp; let it wrap, or shorten the words. Write a date in a table cell as `<time datetime="…">`: it stays on one line.
- **Accessibility**: do not rely on color alone; add a symbol or text. Tables have `<thead>` / `<th>`, forms have `<label>`.
- **Japanese documents**: the bundler sets Japanese typography (`palt`, `line-break: strict`, `word-break: auto-phrase`, `text-autospace`). Keep headings short and conclusion-first, and use half-width digits for numbers.

## 3. Bundling into one HTML file

The AI writes only a clean semantic HTML body (`body.html`), and the bundled `scripts/bundle.mjs` turns it into a single HTML file (the CSS for the `.dads-*` components the body uses is tree-shaken and bundled automatically).

```sh
node scripts/bundle.mjs \
  --type <doc|dashboard|slides|mockup> \
  --palette blue \
  --title "Title" \
  [--lang ja|en] \
  --input body.html \
  --output output.html \
  [--theme custom.css] \
  [--script behavior.js]
```

- If an `[anti-slop]` warning appears on standard error, fix the body before using the output. Bundle once after the body is finished; do not rerun it after every small edit.
