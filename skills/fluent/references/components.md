# components — exact markup of Fluent components

The class names here are exactly the names Fluent UI React v9 puts on component elements (`fui-Button`, `fui-Button__icon` …). React applies visual variants (appearance, size, shape and so on) with unnamed CSS classes, so this skill writes the same variants as `fui-Component--value` classes (for example `<Button appearance="primary" size="small">` is `fui-Button fui-Button--primary fui-Button--small`). The CSS for each value is the official `@fluentui/react-*` styles (`*.styles.raw.js`, MIT) translated to CSS. Which component was translated from which version is listed in `assets/fluent-components/sources.json`.

- Without a value class, a component takes its default values (for Button, `secondary`, `medium`, `rounded`).
- If you write a class starting with `fui-` or `fj-` that exists neither in Fluent nor in this skill's CSS, the bundler reports `[anti-slop] unknown class`. Do not invent class names.
- Write states such as selected, expanded or disabled as attributes, not classes (`aria-selected="true"`, `aria-expanded="true"`, `aria-current="page"`, `disabled`, `aria-invalid="true"`). As in Fluent UI, the CSS reads those attributes.

## Icons

```html
<svg data-icon="add" width="20"></svg>
<svg data-icon="checkmark_circle_filled" width="16"></svg>
<svg data-icon="warning_filled" width="1em" aria-label="Caution"></svg>
```

- The bundler replaces them with Fluent System Icons (`@fluentui/svg-icons`) shapes; `fill="currentColor"` gives them the text color.
- Width is 16, 20 or 24. `1em` draws the 20 shape at the surrounding text size (as Fluent UI React icons do when no size is given, for example inside a Badge). Use 12 only for Field validation message icons.
- Append `_filled` to a name for the filled shape. NavItem and Tab icons switch to the filled shape automatically when selected.
- Decorative icons get no `aria-label` (they are not read out). Give `aria-label` only to icons that carry meaning.
- Do not use emoji in place of icons.

Available icons (regular, 16, 20 and 24; `task_list_ltr` in 20 and 24):

`add` `airplane` `alert` `approvals_app` `apps` `arrow_clockwise` `arrow_down` `arrow_download` `arrow_export_ltr` `arrow_left` `arrow_right` `arrow_sort_down` `arrow_sort_up` `arrow_sync` `arrow_trending` `arrow_trending_down` `arrow_up` `arrow_upload` `attach` `board` `book_open` `briefcase` `building` `calendar_clock` `calendar_ltr` `calendar_month` `chat` `checkmark` `checkmark_circle` `chevron_down` `chevron_left` `chevron_right` `chevron_up` `clipboard_task` `clipboard_text_ltr` `clock` `comment_multiple` `copy` `data_bar_vertical` `data_line` `data_pie` `data_trending` `delete` `dismiss` `dismiss_circle` `document` `document_bullet_list` `document_checkmark` `document_text` `edit` `error_circle` `eye` `filter` `flag` `folder` `globe` `grid` `home` `hourglass_half` `info` `laptop` `lightbulb` `link` `location` `lock_closed` `mail` `money` `more_horizontal` `more_vertical` `navigation` `note` `open` `panel_left` `people` `people_team` `person` `phone` `print` `question_circle` `receipt` `search` `send` `settings` `shield_checkmark` `star` `subtract` `table` `target` `task_list_ltr` `text_bullet_list_ltr` `timer` `vehicle_car` `video` `wallet` `warning`

Filled (20; ★ also comes in 16, ☆ also in 12 and 16):

`alert_filled` `apps_filled` `board_filled` `calendar_ltr_filled` `chat_filled` `checkmark_circle_filled`☆ `checkmark_filled`☆ `circle_filled` `clipboard_task_filled` `data_bar_vertical_filled` `diamond_dismiss_filled`☆ `dismiss_circle_filled` `document_filled` `error_circle_filled` `folder_filled` `grid_filled` `home_filled` `info_filled`★ `money_filled` `people_filled` `person_filled` `receipt_filled` `settings_filled` `square_filled`☆ `star_filled` `task_list_ltr_filled` `warning_filled`☆

Presence marks (used by PresenceBadge, 16): `presence_available_filled` `presence_away_filled` `presence_busy_filled` `presence_dnd_filled` `presence_offline` `presence_oof` `presence_unknown` `presence_blocked`

## Theme zones

`--theme light|dark` sets the theme of the whole page. To give part of the page another theme, put `data-fluent-theme="dark"` (or `"light"`) on that element. As with a nested FluentProvider, the tokens and the background and text colors inside that element change.

## Button

```html
<button type="button" class="fui-Button fui-Button--primary">Submit</button>
<button type="button" class="fui-Button">Save draft</button>
<button type="button" class="fui-Button fui-Button--outline">Back</button>
<button type="button" class="fui-Button fui-Button--subtle fui-Button--small">Add</button>
<button type="button" class="fui-Button fui-Button--transparent">Learn more</button>
<button type="button" class="fui-Button fui-Button--primary"><span class="fui-Button__icon"><svg data-icon="add" width="20"></svg></span>New request</button>
<button type="button" class="fui-Button fui-Button--subtle" aria-label="Notifications"><span class="fui-Button__icon"><svg data-icon="alert" width="20"></svg></span></button>
```

- appearance: default (secondary), `--primary`, `--outline`, `--subtle`, `--transparent`. size: `--small`, default (medium), `--large`. shape: default (rounded), `--circular`, `--square`. To put the icon after the text, use `--after`.
- One primary button per screen. When the primary button sits with other buttons, put the primary first (on the left), per Fluent 2's Button usage guidance.
- Always give icon-only buttons an `aria-label`. Small buttons use `width="16"` icons; others use 20.

## Link

```html
<a class="fui-Link" href="#">Link</a>
<a class="fui-Link fui-Link--inline" href="#">Link in a sentence</a>
<a class="fui-Link fui-Link--subtle" href="#">Subtle link</a>
```

Make links inside sentences `--inline` (underlined).

## Badge

```html
<span class="fui-Badge">New</span>
<span class="fui-Badge fui-Badge--tint fui-Badge--success"><span class="fui-Badge__icon"><svg data-icon="checkmark_circle_filled" width="1em"></svg></span>Met</span>
<span class="fui-Badge fui-Badge--tint fui-Badge--rounded fui-Badge--informative">Draft</span>
<span class="fui-CounterBadge fui-Badge" aria-label="3 unread">3</span>
```

- appearance: default (filled), `--tint`, `--outline`, `--ghost`. color: default (brand), `--success`, `--warning`, `--danger`, `--severe`, `--important`, `--informative`, `--subtle`. shape: default (circular), `--rounded`, `--square`. size: `--tiny` to `--extra-large`.
- Use `--tint` for status in sentences and tables. Filled is loud; keep it for counts (CounterBadge).
- Always include words when showing a status.
- Keep the words to one to three ("In review", "Not started"). A Badge stays on one line; a long one widens its column.

## Card

```html
<section class="fui-Card fui-Card--large">
  <h3>Heading</h3>
  <p>Body text</p>
</section>
```

- appearance: default (filled: `colorNeutralBackground1` and `shadow4`), `--filled-alternative`, `--outline`, `--subtle`. size: `--small` (8px padding), default (12px), `--large` (16px).
- Children stack vertically with the same gap as the Card's padding.
- Do not add color stripes, thick one-sided lines or custom shadows to a Card.

## MessageBar

```html
<div class="fui-MessageBar fui-MessageBar--warning fui-MessageBar--multiline">
  <span class="fui-MessageBar__icon"></span>
  <div class="fui-MessageBarBody"><span class="fui-MessageBarTitle">Decide before the switch</span>The mapping of account codes to department codes must be final by the end of February.</div>
</div>
```

- intent: default (info), `--success`, `--warning`, `--error`. The bundler adds the icon for the intent (InfoFilled, CheckmarkCircleFilled, WarningFilled, DiamondDismissFilled, as in Fluent UI).
- When the title and body do not fit on one line, add `--multiline`.
- For actions, put Buttons in `<div class="fui-MessageBarActions">`.

## Accordion

```html
<div class="fui-Accordion">
  <div class="fui-AccordionItem">
    <h3 class="fui-AccordionHeader fui-AccordionHeader--large"><button type="button" class="fui-AccordionHeader__button" aria-expanded="false" aria-controls="faq-1"><span class="fui-AccordionHeader__expandIcon"></span>Can I work from my family home or while traveling?</button></h3>
    <div class="fui-AccordionPanel" id="faq-1" role="region" hidden><p>Answer</p></div>
  </div>
</div>
```

- The bundler adds the expand arrow, which turns 90 degrees when open. The bundled runtime script opens and closes items.
- To put the arrow on the right, use `fui-AccordionHeader--end`. size is `--small`, default, `--large` or `--extra-large`.

## Table

Write a plain `<table>` and the bundler adds `fui-Table`, `fui-TableHeader`, `fui-TableBody`, `fui-TableRow`, `fui-TableHeaderCell` and `fui-TableCell`. For smaller rows, use `<table data-size="small">` or `"extra-small"`. To put a name beside an icon or Avatar in a cell, use TableCellLayout.

```html
<td><div class="fui-TableCellLayout">
  <div class="fui-TableCellLayout__media"><span class="fui-Avatar fui-Avatar--24 fui-Avatar--colorful" data-name="Ken Sato" aria-hidden="true"></span></div>
  <div class="fui-TableCellLayout__content"><span class="fui-TableCellLayout__main">Ken Sato</span></div>
</div></td>
```

## Avatar

```html
<span class="fui-Avatar fui-Avatar--28 fui-Avatar--colorful" aria-label="鈴木 一郎"></span>
<span class="fui-Avatar fui-Avatar--40 fui-Avatar--brand" aria-label="Taro Yamada"></span>
```

- Leave it empty. The bundler adds initials with the same rules as Fluent UI's `getInitials`. Names that start with kana or kanji (such as `鈴木 一郎`) get no initials and show a person icon (as in Fluent UI). To set the initials yourself, write them, as in `data-initials="鈴木"` or `data-initials="TY"`.
- `--colorful` picks one of 30 colors from the name with the same calculation as Fluent UI. You can also pick a color directly with `--brand`, `--dark-red` and so on.
- size is `--16` to `--128`. The default 32 takes no class (do not write `fui-Avatar--32`). When the name need not be read out (for example a table with the name written beside it), write `data-name` and `aria-hidden="true"` instead of `aria-label`.

## TabList and Tab

```html
<div role="tablist" class="fui-TabList" aria-label="Switch view">
  <button type="button" role="tab" id="tab-a" class="fui-Tab" aria-controls="panel-a" aria-selected="true" tabindex="0"><span class="fui-Tab__icon"><svg data-icon="task_list_ltr" width="20"></svg></span><span class="fui-Tab__content">Requests</span></button>
  <button type="button" role="tab" id="tab-b" class="fui-Tab" aria-controls="panel-b" aria-selected="false" tabindex="-1"><span class="fui-Tab__content">New request</span></button>
</div>
```

- appearance: default (transparent), `--subtle`. size: `--small`, default, `--large`. For a vertical list, put `aria-orientation="vertical"` on the TabList.
- The selected Tab's text turns bold. So the width does not change, the bundler adds an invisible copy of the same text (`fui-Tab__content--reserved-space`).
- `aria-controls` can list several panel ids separated by spaces. The bundled runtime script does the switching.

## Breadcrumb

```html
<nav aria-label="Breadcrumb">
  <ol class="fui-Breadcrumb__list">
    <li class="fui-BreadcrumbItem"><a href="#" class="fui-Button fui-Button--subtle fui-BreadcrumbButton">Home</a></li>
    <li class="fui-BreadcrumbDivider" aria-hidden="true"></li>
    <li class="fui-BreadcrumbItem"><a href="#" class="fui-Button fui-Button--subtle fui-BreadcrumbButton" aria-current="page">General Affairs help desk</a></li>
  </ol>
</nav>
```

The bundler adds the divider arrows. Put `aria-current="page"` on the current page.

## Forms

A Field groups the label, input, hint and validation message.

```html
<div class="fui-Field">
  <label for="subject" class="fui-Label fui-Field__label">Subject<span class="fui-Label__required" aria-hidden="true">*</span></label>
  <span class="fui-Input"><input id="subject" class="fui-Input__input" type="text" required aria-required="true" /></span>
  <div class="fui-Field__hint">Include the destination or item name</div>
</div>

<div class="fui-Field fui-Field--error">
  <label for="amount" class="fui-Label fui-Field__label">Amount (JPY)</label>
  <span class="fui-Input"><input id="amount" class="fui-Input__input" type="text" inputmode="numeric" aria-invalid="true" aria-describedby="amount-error" /><span class="fui-Input__contentAfter">JPY</span></span>
  <div class="fui-Field__validationMessage" id="amount-error"><span class="fui-Field__validationMessageIcon"></span>Enter the amount in digits</div>
</div>
```

- Field: validation is `--error`, `--warning` or `--success` (leave the validation message icon empty and the bundler fills it; for a message JS shows later, write `<svg data-icon="diamond_dismiss_filled" width="12">` in it). To put the label on the left, use `--horizontal`.
- Input: `fui-Input__contentBefore` / `fui-Input__contentAfter` before and after (icons or units). appearance is default (outline), `--underline`, `--filled-darker` or `--filled-lighter`.

```html
<span class="fui-Select"><select id="kind" class="fui-Select__select"><option>Expense claim</option></select><span class="fui-Select__icon"></span></span>

<span class="fui-Textarea"><textarea id="memo" class="fui-Textarea__textarea" rows="3"></textarea></span>

<span class="fui-Checkbox"><input type="checkbox" class="fui-Checkbox__input" id="receipt" /><span class="fui-Checkbox__indicator" aria-hidden="true"></span><label for="receipt" class="fui-Label fui-Checkbox__label">I attached an image of the receipt</label></span>

<div class="fui-RadioGroup fui-RadioGroup--horizontal" role="radiogroup" aria-labelledby="pay-label">
  <span class="fui-Radio"><input type="radio" class="fui-Radio__input" id="pay-self" name="pay" checked /><span class="fui-Radio__indicator"></span><label for="pay-self" class="fui-Label fui-Radio__label">Paid personally</label></span>
</div>

<span class="fui-Switch"><input type="checkbox" role="switch" class="fui-Switch__input" id="notify" /><span class="fui-Switch__indicator" aria-hidden="true"></span><label for="notify" class="fui-Label fui-Switch__label">Notify me by email</label></span>
```

The bundler adds the Select arrow, the Checkbox check mark and the Switch thumb.

## ProgressBar

```html
<div class="fui-ProgressBar" role="progressbar" aria-label="Form progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="60"><div class="fui-ProgressBar__bar" style="width:60%"></div></div>
```

shape: default (rounded), `--square`. thickness: default, `--large`. color: default (brand), `--success`, `--warning`, `--error`. Values can also be shown with the chart meter ([charts.md](charts.md)).

## Divider

```html
<div class="fui-Divider" role="separator"></div>
<div class="fui-Divider fui-Divider--start" role="separator"><div class="fui-Divider__wrapper">December 2026</div></div>
```

## Toolbar

```html
<div role="toolbar" class="fui-Toolbar" aria-label="List actions">
  <button type="button" class="fui-Button fui-Button--subtle fui-ToolbarButton"><span class="fui-Button__icon"><svg data-icon="arrow_download" width="20"></svg></span>Export</button>
  <div class="fui-ToolbarDivider fui-Divider" role="separator" aria-orientation="vertical"></div>
  <button type="button" class="fui-Button fui-Button--primary">New request</button>
</div>
```

## Tag

```html
<div class="fui-TagGroup" role="list" aria-label="Selected filters">
  <span class="fui-Tag" role="listitem"><span class="fui-Tag__primaryText">East Japan</span></span>
  <span class="fui-Tag fui-Tag--brand fui-Tag--small" role="listitem"><span class="fui-Tag__primaryText">This month</span></span>
</div>
```

Use Tags as name tags for filters and categories. Show status (met, caution) with a Badge.

## Nav (NavDrawer)

The skeleton is in [mockup.md](mockup.md). Items are `a.fui-NavItem` (icon inside `span.fui-NavItem__icon`), dividers are `div.fui-Divider.fui-NavDivider`, and group headings are `<h3 class="fui-NavSectionHeader">`. Put `aria-current="page"` on the selected item.

## Valid classes with no rule in Fluent UI's CSS

`fui-Accordion`, `fui-AccordionItem`, `fui-Breadcrumb`, `fui-CardPreview`, `fui-Nav`, `fui-NavCategory`, `fui-ToolbarGroup` and `fui-Text` are names Fluent UI React puts on elements, with no styles of their own. You may write them. The bundler replaces `fui-Avatar--colorful` with a color name.

## This skill's `fj-` classes

| Classes | Where |
|---|---|
| `fj-doc`, `fj-doc__header`, `fj-doc__lead`, `fj-doc__meta`, `fj-doc__footer`, `fj-section`, `fj-cards` | doc skeleton ([doc.md](doc.md)) |
| `fj-dash`, `fj-dash__header`, `fj-dash__heading`, `fj-dash__meta`, `fj-dash__toolbar`, `fj-dash__grid`, `fj-dash__stack`, `fj-span-3` to `fj-span-12`, `fj-kpi`, `fj-kpi__label`, `fj-kpi__value`, `fj-kpi__unit`, `fj-kpi__delta`, `fj-tile__header`, `fj-tile__title`, `fj-tile__description` | dashboard ([dashboard.md](dashboard.md)) |
| `fj-slide`, `fj-slide--cover`, `fj-slide__body`, `fj-slide__lead`, `fj-slide__meta`, `fj-slide__note`, `fj-cols`, `fj-cols--2`, `fj-cols--3`, `fj-cols--wide-left`, `fj-stat__value`, `fj-stat__unit`, `fj-stat__label`, `fj-steps`, `fj-steps__item`, `fj-steps__title`, `fj-steps__when` | slides ([slides.md](slides.md)) |
| `fj-shell`, `fj-shell__skip`, `fj-shell__header`, `fj-shell__menu`, `fj-shell__title`, `fj-shell__org`, `fj-shell__actions`, `fj-shell__body`, `fj-shell__nav`, `fj-shell__close`, `fj-shell__backdrop`, `fj-shell__main`, `fj-page`, `fj-page__header`, `fj-page__description`, `fj-panel`, `fj-section__header`, `fj-section__count`, `fj-toolbar__search`, `fj-toolbar__end`, `fj-form`, `fj-form__row`, `fj-form__row--2`, `fj-form__actions` | mockup ([mockup.md](mockup.md)) |
| `fj-num` | Numeric table cells (added by the bundler) |
| `fj-visually-hidden` | Text that is read out but not shown (labels and so on) |
