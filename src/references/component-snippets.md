# DADS Component Minimal HTML Snippets

These snippets follow the exact DOM contracts required by `digital-go-jp/design-system-example-components-html`.
Skipping required wrapper or icon elements (such as `.dads-notification-banner__icon` or `.dads-select__chevron`) will break the CSS grid/layout.

## Notification Banner (`notification-banner`)

Always include `.dads-notification-banner__icon` as the first child of `.dads-notification-banner__heading`.

```html
<div class="dads-notification-banner" data-style="standard" data-type="error" role="alert">
  <h2 class="dads-notification-banner__heading">
    <svg class="dads-notification-banner__icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="currentcolor" />
      <path d="M11 7h2v6h-2zm0 8h2v2h-2z" fill="#ffffff" />
    </svg>
    <span class="dads-notification-banner__heading-text">Fill in the required fields.</span>
  </h2>
  <div class="dads-notification-banner__body">
    <p>Write any additional explanation here.</p>
  </div>
</div>
```

`data-type`: `info-1` | `info-2` | `success` | `warning` | `error`

## Select (`select`)

Always wrap `<select>` in `.dads-select__control` and include `.dads-select__chevron` (DADS CSS sets `appearance: none`).

```html
<div class="dads-form-control-label" data-size="md">
  <label class="dads-form-control-label__label" for="dept">
    Department
    <span class="dads-form-control-label__requirement" data-required="true">Required</span>
  </label>
  <span class="dads-select">
    <span class="dads-select__control">
      <select class="dads-select__select" id="dept" data-size="md">
        <option value="dev">Product Development</option>
        <option value="biz">Business Development</option>
      </select>
      <svg class="dads-select__chevron" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 17.1 3 8l1.4-1.4 7.6 7.6 7.6-7.6L21 8z" fill="currentcolor" />
      </svg>
    </span>
  </span>
</div>
```

## Input Text & Textarea (`input-text`, `textarea`)

```html
<span class="dads-input-text">
  <input class="dads-input-text__input" id="name" type="text" data-size="md" placeholder="Example input" />
</span>

<span class="dads-textarea">
  <textarea class="dads-textarea__textarea" id="memo" rows="4" placeholder="Enter details"></textarea>
</span>
```

## Button (`button`)

`data-type`: `solid-fill` | `outline` | `text` / `data-size`: `lg` | `md` | `sm` | `xs`

```html
<button type="button" class="dads-button" data-size="md" data-type="outline">Cancel</button>
<button type="submit" class="dads-button" data-size="md" data-type="solid-fill">Save</button>
```

## Checkbox (`checkbox`)

```html
<label class="dads-checkbox" data-size="md">
  <span class="dads-checkbox__checkbox">
    <input class="dads-checkbox__input" type="checkbox" checked />
  </span>
  <span class="dads-checkbox__label">I agree to the terms of use</span>
</label>
```

## Radio (`radio`)

Group the options in a `<fieldset>` and name the group with its `<legend>`. Set `data-size` on every `.dads-radio`. Without it the control falls back to the 13px browser radio, and `scripts/bundle.mjs` warns.

`data-size`: `sm` | `md` | `lg`

```html
<fieldset class="dads-form-control-label" data-size="md">
  <legend class="dads-form-control-label__legend">
    <span class="dads-form-control-label__label">Contact method</span>
  </legend>
  <div class="dads-form-control-label__field">
    <label class="dads-radio" data-size="md">
      <span class="dads-radio__radio">
        <input class="dads-radio__input" type="radio" name="contact" value="email" checked />
      </span>
      <span class="dads-radio__label">Email</span>
    </label>
    <label class="dads-radio" data-size="md">
      <span class="dads-radio__radio">
        <input class="dads-radio__input" type="radio" name="contact" value="phone" />
      </span>
      <span class="dads-radio__label">Phone</span>
    </label>
  </div>
</fieldset>
```

## Chip Label (`chip-label`)

Always set both `data-style` and `data-color`. Without them the chip has no border, background, or color and renders as plain text. `scripts/bundle.mjs` warns when either is missing or not one of the values below.

```html
<span class="dads-chip-label" data-style="outlined" data-color="blue">New feature</span>
<span class="dads-chip-label" data-style="filled-1" data-color="green">Resolved</span>
```

`data-style`: `text` | `outlined` | `filled-1` | `filled-2`
`data-color`: `gray` | `blue` | `light-blue` | `cyan` | `green` | `lime` | `yellow` | `orange` | `red` | `magenta` | `purple`

Use a chip for a status or category next to the thing it describes, such as in a table cell or after a list item title. Do not put a chip above a heading as an eyebrow label. Keep its text to one to three words ("In review", "Not started"): a chip stays on one line, so a long one widens its column.

## Table (`table`)

Always wrap `.dads-table__table` inside `.dads-table`. Add `data-num` on numeric `th`/`td` cells for right-aligned `tabular-nums`.

```html
<div class="dads-table" data-size="dense" data-row-hover-highlight style="width: 100%">
  <table class="dads-table__table" style="width: 100%" data-cell-border="bottom">
    <thead>
      <tr>
        <th class="dads-table__col-header">Item</th>
        <th class="dads-table__col-header" data-num>Amount</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Team plan</td>
        <td data-num>¥4,950</td>
      </tr>
    </tbody>
  </table>
</div>
```

## Accordion (`accordion`)

```html
<details class="dads-accordion">
  <summary class="dads-accordion__summary">
    <span class="dads-accordion__icon" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24"><path d="M12 17.1 3 8l1.4-1.4 7.6 7.6 7.6-7.6L21 8z" fill="currentcolor" /></svg>
    </span>
    FAQ question title
  </summary>
  <div class="dads-accordion__content">
    <p>Write the answer here.</p>
  </div>
</details>
```
