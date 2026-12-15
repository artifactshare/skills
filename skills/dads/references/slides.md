# slides — 16:9 HTML presentation slide guide

## Purpose

Generate accessible 16:9 fixed-ratio HTML slides with no external libraries. They come with keyboard control (`←` / `→` / `Space` / `Home` / `End`), page links by URL hash (`#3`), and one-slide-per-page PDF output through the browser's print.

## Slide design principles (assertion-evidence)

- **One message per slide**: make the heading (`h2`) a **complete claim**, not a topic label. In English, write a full sentence ("Duplicate charges fell to zero after the fix", not "Background"); in Japanese, avoid noun-ending labels (体言止め, such as 「背景」) and write a statement that commits to the point.
- **Do not cram**: keep each slide to 2–3 columns of `.dads-slide-card` or a short bulleted list.
- **Show the evidence numbers large**: use `.dads-slide-stat` for key numbers.
- **Vary the layout**: do not make every slide the same 3-column cards; switch between two-column contrasts, number highlights, tables and so on to suit the content.

## Bundle example

```sh
node scripts/bundle.mjs \
  --type slides \
  --palette blue \
  --title "Presentation title" \
  --lang en \
  --input body.html \
  --output output.html
```
