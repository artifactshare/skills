# components — exact markup of Carbon components

The markup here copies the HTML that @carbon/react 1.122 emits, minus only the ids React adds, `dir="auto"` and the tooltip wrapper (`cds--popover-container`). Do not invent class names; write them as shown here. If you write a class starting with `cds--` or `cj-` that exists neither in Carbon nor in this skill's CSS, the bundler reports `[anti-slop] unknown class`.

## Icons

```html
<svg data-icon="checkmark--filled" width="16" height="16"></svg>
<svg data-icon="error--filled" width="20" height="20" class="cds--inline-notification__icon" aria-label="Error"></svg>
```

- The bundler replaces them with the @carbon/icons shapes. Width is 16, 20, 24 or 32.
- Decorative icons get no `aria-label` (they are not read out). Give `aria-label` only to icons that carry meaning.
- Do not use emoji in place of icons.

Available icons (66):

`add` `arrow--down` `arrow--down-right` `arrow--left` `arrow--right` `arrow--up` `arrow--up-right` `attachment` `calendar` `caret--down` `caret--up` `chart--bar` `chart--line` `checkmark` `checkmark--filled` `checkmark--outline` `chevron--down` `chevron--left` `chevron--right` `chevron--up` `circle-dash` `close` `dashboard` `data-table` `document` `download` `edit` `error` `error--filled` `filter` `folder` `help` `home` `in-progress` `incomplete` `information` `information--filled` `launch` `menu` `misuse` `notification` `overflow-menu--vertical` `pending--filled` `printer` `renew` `report` `search` `send` `settings` `subtract` `switcher` `task` `time` `trash-can` `upload` `user--avatar` `user--multiple` `undefined--filled` `unknown--filled` `view` `warning` `warning--alt` `warning--alt--filled` `warning--alt-inverted--filled` `warning--filled` `warning-square--filled`

## Theme zones

`--theme` sets the theme of the whole page. To give part of the page another theme, put one of `cds--white`, `cds--g10`, `cds--g90` or `cds--g100` on that element (for example a slide cover).

## Button

```html
<button class="cds--btn cds--btn--primary" type="button">Save</button>
<button class="cds--btn cds--btn--secondary" type="button">Save draft</button>
<button class="cds--btn cds--btn--tertiary" type="button">Back</button>
<button class="cds--btn cds--btn--ghost cds--btn--sm" type="button">Add</button>
<button class="cds--btn cds--btn--danger" type="button">Delete</button>
<button class="cds--btn cds--btn--primary" type="button">New request<svg data-icon="add" width="16" height="16" class="cds--btn__icon"></svg></button>
<button class="cds--btn cds--btn--ghost cds--btn--icon-only" type="button" aria-label="Previous"><svg data-icon="chevron--left" width="16" height="16" class="cds--btn__icon"></svg></button>
```

- One primary button per screen.
- To place buttons together, wrap them in `<div class="cds--btn-set">` with secondary on the left and primary on the right.
- Always give icon-only buttons an `aria-label`.

## Link

```html
<a class="cds--link" href="#">Link</a>
```

## List

```html
<ul class="cds--list--unordered"><li class="cds--list__item">Item</li></ul>
<ol class="cds--list--ordered"><li class="cds--list__item">Item</li></ol>
```

In doc and slides, write plain `<ul>` and `<ol>` and the bundler adds these classes.

## Tag

```html
<div class="cds--tag cds--tag--green"><span class="cds--tag__label">Approved</span></div>
```

Colors: `red` `magenta` `purple` `blue` `cyan` `teal` `green` `gray` `cool-gray` `warm-gray` `high-contrast` `outline`. For a smaller tag, use `cds--tag--sm`. Do not convey status by Tag color alone; always include words. Keep the words to one to three ("In review", "Not started"). A Tag stays on one line; a long one widens its column.

## Tile

```html
<div class="cds--tile">…</div>
```

Do not add shadows, rounded corners, color stripes or thick one-sided lines to a Tile.

## Inline notification

```html
<div role="status" class="cds--inline-notification cds--inline-notification--low-contrast cds--inline-notification--warning cds--inline-notification--hide-close-button">
  <div class="cds--inline-notification__details">
    <svg data-icon="warning--filled" width="20" height="20" class="cds--inline-notification__icon" aria-label="Caution"></svg>
    <div class="cds--inline-notification__text-wrapper">
      <div class="cds--inline-notification__title">Caution</div>
      <div class="cds--inline-notification__subtitle">Body text</div>
    </div>
  </div>
</div>
```

| Kind | Class | Icon |
|---|---|---|
| Error, prohibited | `--error` | `error--filled` |
| Caution | `--warning` | `warning--filled` |
| Done | `--success` | `checkmark--filled` |
| Notice | `--info` | `information--filled` |

## Icon indicator (status)

```html
<div class="cds--icon-indicator"><svg data-icon="checkmark--filled" width="16" height="16" class="cds--icon-indicator--succeeded"></svg>Met</div>
```

| kind (class `cds--icon-indicator--…`) | Icon | Use for |
|---|---|---|
| `succeeded` | `checkmark--filled` | Met, done |
| `caution-minor` | `warning--alt--filled` | Caution |
| `caution-major` | `warning--alt-inverted--filled` | Warning |
| `failed` | `error--filled` | Missed, action needed |
| `in-progress` | `in-progress` | In progress |
| `pending` | `pending--filled` | On hold |
| `not-started` | `circle-dash` | Not started |
| `informative` | `warning-square--filled` | Information |

## Accordion

```html
<ul class="cds--accordion cds--accordion--end">
  <li class="cds--accordion__item">
    <button type="button" aria-controls="faq-1" aria-expanded="false" class="cds--accordion__heading"><svg data-icon="chevron--right" width="16" height="16" class="cds--accordion__arrow"></svg><div class="cds--accordion__title">Question</div></button>
    <div class="cds--accordion__wrapper"><div id="faq-1" class="cds--accordion__content"><p>Answer</p></div></div>
  </li>
</ul>
```

The bundled runtime script opens and closes it.

## Data table

Write a plain `<table>` and the bundler turns it into a Carbon Data table ([doc.md](doc.md)). To add a title, description or actions, wrap it in a Table container.

```html
<section class="cds--data-table-container" aria-labelledby="list-title">
  <div class="cds--data-table-header">
    <div class="cds--data-table-header__content">
      <h2 class="cds--data-table-header__title" id="list-title">Requests</h2>
      <p class="cds--data-table-header__description">Description</p>
    </div>
  </div>
  <section role="group" aria-label="Table actions" class="cds--table-toolbar">
    <div class="cds--toolbar-content">
      <div role="search" class="cds--search cds--search--lg cds--toolbar-search-container-persistent">
        <div class="cds--search-magnifier" tabindex="-1"><svg data-icon="search" width="16" height="16" class="cds--search-magnifier-icon"></svg></div>
        <label for="search" class="cds--label">Filter requests</label>
        <input autocomplete="off" class="cds--search-input" id="search" placeholder="Search requests" type="search" />
      </div>
      <button class="cds--btn cds--btn--primary" type="button">New request<svg data-icon="add" width="16" height="16" class="cds--btn__icon"></svg></button>
    </div>
  </section>
  <table class="cds--data-table--lg"> … </table>
</section>
```

Change row height by adding `cds--data-table--xs`, `--sm`, `--md`, `--lg` (default) or `--xl` to the `<table>`. For zebra stripes, use `cds--data-table--zebra`.

## Forms

**Text input**

```html
<div class="cds--form-item cds--text-input-wrapper">
  <div class="cds--text-input__label-wrapper"><label for="name" class="cds--label">Full name</label></div>
  <div class="cds--text-input__field-outer-wrapper">
    <div class="cds--text-input__field-wrapper"><input id="name" type="text" class="cds--text-input" placeholder="Taro Yamada" aria-describedby="name-helper" /></div>
    <div id="name-helper" class="cds--form__helper-text">Helper text</div>
  </div>
</div>
```

When the input is invalid, put `data-invalid="true"` on `cds--text-input__field-wrapper` and `cds--text-input--invalid` and `aria-invalid="true"` on the `input`, place `<svg data-icon="warning--filled" width="16" height="16" class="cds--text-input__invalid-icon"></svg>` after the `input`, and place `<div class="cds--form-requirement" id="name-error">Enter your name</div>` after the `field-wrapper`.

**Select**

```html
<div class="cds--form-item">
  <div class="cds--select">
    <label for="dept" class="cds--label">Department</label>
    <div class="cds--select-input__wrapper">
      <select id="dept" class="cds--select-input"><option class="cds--select-option" value="a">Sales</option></select>
      <svg data-icon="chevron--down" width="16" height="16" class="cds--select__arrow"></svg>
    </div>
  </div>
</div>
```

In table actions and filters, make it inline: use `cds--select cds--select--inline` and wrap `cds--select-input__wrapper` in `<div class="cds--select-input--inline__wrapper">`.

**Text area**

```html
<div class="cds--form-item">
  <div class="cds--text-area__label-wrapper"><label for="memo" class="cds--label">Notes</label></div>
  <div class="cds--text-area__wrapper"><textarea id="memo" class="cds--text-area" rows="4"></textarea></div>
</div>
```

**Checkbox**

```html
<div class="cds--form-item cds--checkbox-wrapper">
  <input type="checkbox" class="cds--checkbox" id="cb" />
  <label for="cb" class="cds--checkbox-label"><div class="cds--checkbox-label-text">I agree</div></label>
</div>
```

**Radio button**

```html
<div class="cds--form-item">
  <fieldset class="cds--radio-button-group cds--radio-button-group--label-right">
    <legend class="cds--label">Type</legend>
    <div class="cds--radio-button-wrapper"><input type="radio" class="cds--radio-button" id="ra" name="r" value="a" checked /><label for="ra" class="cds--radio-button__label"><span class="cds--radio-button__appearance"></span><span class="cds--radio-button__label-text">New</span></label></div>
  </fieldset>
</div>
```

**Date picker (simple)**

```html
<div class="cds--form-item">
  <div class="cds--date-picker cds--date-picker--simple">
    <div class="cds--date-picker-container">
      <label for="dp" class="cds--label">Start date</label>
      <div class="cds--date-picker-input__wrapper"><span><input id="dp" placeholder="yyyy/mm/dd" type="text" class="cds--date-picker__input cds--date-picker__input--md" /></span></div>
    </div>
  </div>
</div>
```

There is no calendar popup. For a date range, write two simple pickers side by side.

**Toggle**

```html
<div class="cds--toggle">
  <button id="tg" class="cds--toggle__button" role="switch" type="button" aria-checked="false" aria-labelledby="tg_label"></button>
  <label id="tg_label" for="tg" class="cds--toggle__label"><span class="cds--toggle__label-text">Notifications</span><div class="cds--toggle__appearance"><div class="cds--toggle__switch"></div><span class="cds--toggle__text" aria-hidden="true">Off</span></div></label>
</div>
```

## Tabs and Content switcher

Use the forms shown in [mockup.md](mockup.md) for Tabs and in [dashboard.md](dashboard.md) for the Content switcher. For both, write the panel ids in `aria-controls` and the runtime script does the switching. Content switcher size is `cds--content-switcher--sm` (toolbars) or `--md`.

## Breadcrumb

```html
<nav aria-label="Breadcrumb">
  <ol class="cds--breadcrumb">
    <li class="cds--breadcrumb-item"><a class="cds--link" href="#">Home</a></li>
    <li class="cds--breadcrumb-item"><a class="cds--link" href="#">General Affairs help desk</a></li>
  </ol>
</nav>
```

## Progress indicator

```html
<ul class="cds--progress cds--progress--vertical" aria-label="Timeline">
  <li class="cds--progress-step cds--progress-step--complete">
    <div class="cds--progress-step-button cds--progress-step-button--unclickable"><svg data-icon="checkmark--outline" width="16" height="16"></svg><div class="cds--progress-text"><span class="cds--progress-label">Request</span><p class="cds--progress-optional">Dec 1</p></div><span class="cds--assistive-text">Complete</span><span class="cds--progress-line"></span></div>
  </li>
  <li class="cds--progress-step cds--progress-step--current">
    <div class="cds--progress-step-button cds--progress-step-button--unclickable"><svg data-icon="incomplete" width="16" height="16"></svg><div class="cds--progress-text"><span class="cds--progress-label">Approval</span></div><span class="cds--assistive-text">Current</span><span class="cds--progress-line"></span></div>
  </li>
  <li class="cds--progress-step cds--progress-step--incomplete">
    <div class="cds--progress-step-button cds--progress-step-button--unclickable"><svg data-icon="circle-dash" width="16" height="16"></svg><div class="cds--progress-text"><span class="cds--progress-label">Done</span></div><span class="cds--assistive-text">Not started</span><span class="cds--progress-line"></span></div>
  </li>
</ul>
```

For a horizontal layout, drop `cds--progress--vertical`. @carbon/react renders each step as a `button`; in documents where pressing does nothing, use `div`.

## Progress bar

```html
<div class="cds--progress-bar cds--progress-bar--small">
  <div class="cds--progress-bar__label" id="pb-label"><span class="cds--progress-bar__label-text">Progress</span></div>
  <div class="cds--progress-bar__track" role="progressbar" aria-labelledby="pb-label" aria-valuemin="0" aria-valuemax="100" aria-valuenow="60"><div class="cds--progress-bar__bar" style="transform: scaleX(0.6)"></div></div>
  <div class="cds--progress-bar__helper-text">60%</div>
</div>
```

Size is `--small` or `--big`.

## Structured list

```html
<div role="table" class="cds--structured-list" aria-label="Contacts">
  <div role="rowgroup" class="cds--structured-list-thead"><div role="row" class="cds--structured-list-row cds--structured-list-row--header-row"><span class="cds--structured-list-th" role="columnheader">Desk</span><span class="cds--structured-list-th" role="columnheader">Extension</span></div></div>
  <div role="rowgroup" class="cds--structured-list-tbody"><div role="row" class="cds--structured-list-row"><div class="cds--structured-list-td" role="cell">Human Resources</div><div class="cds--structured-list-td" role="cell">1300</div></div></div>
</div>
```

## Valid classes with no rule in Carbon's CSS

@carbon/react emits the following classes, but Carbon's CSS has no rules for them. Writing them changes nothing visually, but they are accepted as official markup: `cds--btn--lg` `cds--content-switcher--md` `cds--data-table-header__content` `cds--date-picker__input--md` `cds--modal-tall` `cds--number--helpertext` `cds--progress-bar--default` `cds--search--lg` `cds--side-nav__icon--small` `cds--tag--md`

## This skill's `cj-` classes

Only layouts Carbon does not have are added as `cj-`. No class changes color or shape.

| Classes | Type | Details |
|---|---|---|
| `cj-doc` `cj-doc__header` `cj-doc__lead` `cj-doc__meta` `cj-section` `cj-doc__footer` | doc | [doc.md](doc.md) |
| `cj-dash__header` `cj-dash__heading` `cj-dash__meta` `cj-dash__toolbar` `cj-dash__grid` `cj-dash__stack` `cj-kpi` `cj-kpi__label` `cj-kpi__value` `cj-kpi__unit` `cj-kpi__delta` | dashboard | [dashboard.md](dashboard.md) |
| `cj-slide` `cj-slide--cover` `cj-slide__meta` `cj-slide__lead` `cj-slide__note` `cj-slide__body` `cj-cols` `cj-cols--2` `cj-cols--3` `cj-cols--wide-left` `cj-stat__value` `cj-stat__unit` `cj-stat__label` | slides | [slides.md](slides.md) |
| `cj-page` `cj-page__header` `cj-page__description` `cj-detail` `cj-form` `cj-form__row` `cj-form__row--2` | mockup | [mockup.md](mockup.md) |
| `cj-num` | All | Right-aligns a numeric column (automatic in tables) |
