# mockup — business-app screen mockups

`--type mockup` builds business screens shaped like Microsoft 365 web apps: a 48px app header at the top, Fluent's Nav (NavDrawer) on the left, and the content on the right. The header and Nav share the Nav background color (`colorNeutralBackground4`); the content sits on `colorNeutralBackground1`.

## Skeleton

```html
<div class="fj-shell">
  <a href="#main-content" class="fui-Button fui-Button--primary fj-shell__skip">Skip to main content</a>
  <header class="fj-shell__header">
    <button type="button" class="fui-Button fui-Button--subtle fj-shell__menu" aria-label="Open menu" aria-controls="side-nav" aria-expanded="false" data-nav-toggle><span class="fui-Button__icon"><svg data-icon="navigation" width="20"></svg></span></button>
    <p class="fj-shell__title"><a href="#screen-requests" class="fj-shell__home">Request management</a><span class="fj-shell__org">General Affairs</span></p>
    <div class="fj-shell__actions">
      <a href="#screen-approvals" class="fui-Button fui-Button--subtle" aria-label="Notifications (requests awaiting approval)"><span class="fui-Button__icon"><svg data-icon="alert" width="20"></svg></span></a>
      <span class="fui-Avatar fui-Avatar--28 fui-Avatar--colorful" aria-label="Ichiro Suzuki"></span>
    </div>
  </header>
  <div class="fj-shell__body">
    <nav id="side-nav" class="fui-NavDrawer fj-shell__nav" aria-label="Main menu">
      <div class="fui-NavDrawerHeader fj-shell__close"><button type="button" class="fui-Button fui-Button--subtle" aria-label="Close menu" aria-controls="side-nav" aria-expanded="false" data-nav-toggle><span class="fui-Button__icon"><svg data-icon="navigation" width="20"></svg></span></button></div>
      <div class="fui-NavDrawerBody">
        <a href="#screen-requests" class="fui-NavItem"><span class="fui-NavItem__icon"><svg data-icon="document" width="20"></svg></span>Requests</a>
        <a href="#screen-approvals" class="fui-NavItem"><span class="fui-NavItem__icon"><svg data-icon="clipboard_task" width="20"></svg></span>Awaiting approval</a>
        <div class="fui-Divider fui-NavDivider" role="separator"></div>
        <a href="#screen-settings" class="fui-NavItem"><span class="fui-NavItem__icon"><svg data-icon="settings" width="20"></svg></span>Settings</a>
      </div>
    </nav>
    <div class="fj-shell__backdrop"></div>
    <main id="main-content" class="fj-shell__main">
      <div class="fj-page" id="screen-requests" data-screen="screen-requests">
        <div class="fj-page__header">
          <h1>Requests</h1>
          <p class="fj-page__description">Say what this screen is for in 1–2 sentences.</p>
        </div>
        … Toolbar, table …
      </div>
      <div class="fj-page" id="screen-new" data-screen="screen-requests" hidden> … </div>
      <div class="fj-page" id="screen-approvals" data-screen="screen-approvals" hidden> … </div>
      <div class="fj-page" id="screen-settings" data-screen="screen-settings" hidden> … </div>
    </main>
  </div>
</div>
```

- At 1024px (Fluent 2's x-large) and wider, the Nav sits beside the content (inline drawer). On narrower screens, the header's menu button opens the Nav over the content (overlay drawer, `shadow64`, with `colorBackgroundOverlay` behind it). It closes with the button inside the Nav, the backdrop or the Esc key. The bundled runtime script handles this.
- The first `a.fj-shell__skip` is a "Skip to main content" link that appears only on the first Tab press from the keyboard. It skips the header and Nav and moves to `main`.
- The runtime script puts `aria-current="page"` on the selected NavItem (see "Switching screens" below). As in Fluent UI, its icon switches to the filled shape when selected.
- The screen title is `h1` (`title3`, 24px) and block titles are `h2` (`subtitle1`, 20px).
- The whole page scrolls as one document. The header stays at the top and the Nav at the left.

## Switching screens

Each Nav item has its own screen. Place one `div.fj-page` per screen inside `main`, give each an `id` and `data-screen`, and make every screen except the first `hidden`. The bundled runtime script switches screens by the URL `#`.

```html
<div class="fj-page" id="screen-new" data-screen="screen-requests" hidden>
  <div class="fj-page__header">
    <nav aria-label="Breadcrumb">
      <ol class="fui-Breadcrumb__list">
        <li class="fui-BreadcrumbItem"><a href="#screen-requests" class="fui-Button fui-Button--subtle fui-BreadcrumbButton">Requests</a></li>
      </ol>
    </nav>
    <h1>New request</h1>
  </div>
  <form class="fj-form" novalidate> … <a href="#screen-requests" class="fui-Button fui-Button--subtle">Cancel</a> … </form>
</div>
```

- Write the Nav, breadcrumbs, the header's app name (`a.fj-shell__home`) and notifications, and buttons that move between screens as `<a href="#…">` to the target screen's `id`. Even when it looks like a button, make it `a.fui-Button`. Do not leave bare `#` links with no target.
- Breadcrumbs list only the levels above the current screen. Screens opened directly from the menu have no breadcrumbs.
- In `data-screen`, write which Nav item is selected on that screen. For a screen opened from a list, such as a new-item form, write the list screen's id.
- When the screen changes, the NavItem gets `aria-current="page"`, an overlaid Nav closes, focus moves to the `h1`, and the page scrolls to the top. The browser's back and forward buttons also switch screens.
- To change screens from a script, write `location.hash = '#screen-requests'`. Each screen change sends a `cj-screen` event to `document`; clear the previous screen's notices or recount totals there.
- Build out every screen that the Nav lists. Do not list items you do not build.
- Put row actions (approve, send back and so on) in the last column as small buttons (`fui-Button--small`) inside `div.fj-actions`.
- Use a TabList to switch views within one screen. Do not use it in place of Nav destinations.

## Lists

```html
<section class="fj-panel" aria-labelledby="list-title">
  <div class="fj-section__header">
    <h2 id="list-title">This month's requests</h2>
    <p class="fj-section__count" id="list-count" aria-live="polite">Showing 7 requests</p>
  </div>
  <div role="toolbar" class="fui-Toolbar" aria-label="List actions">
    <div class="fj-toolbar__search">
      <label for="search" class="fj-visually-hidden">Filter requests</label>
      <span class="fui-Input"><span class="fui-Input__contentBefore"><svg data-icon="search" width="20"></svg></span><input id="search" class="fui-Input__input" type="search" placeholder="Filter by subject or requester" /></span>
    </div>
    <a href="#screen-new" class="fui-Button fui-Button--primary fj-toolbar__end"><span class="fui-Button__icon"><svg data-icon="add" width="20"></svg></span>New request</a>
  </div>
  <table> … status column as a Badge (tint, rounded) … </table>
</section>
```

- One primary Button per screen.
- When a filter leaves no rows, show a MessageBar (info) that explains how to search instead of an empty table, with a "Clear filters" Button in `fui-MessageBarActions`.
- Treat full-width digits and letters (`１２８００`, `Ａ－１０２３`) the same as half-width ones in inputs and search (`normalize('NFKC')`). Japanese input methods often type full-width characters, so do this in every mockup that may take Japanese input.
- Use words and color together for status Badges, for example In review `fui-Badge--tint fui-Badge--rounded` (brand), Approved `--success`, Sent back `--danger`, Draft `--informative`.

## Forms

```html
<form class="fj-form" id="form" novalidate>
  <h2>New request</h2>
  <div class="fj-form__row fj-form__row--2">
    <div class="fui-Field"> Type Select </div>
    <div class="fui-Field"> Date-of-use Input </div>
  </div>
  <div class="fui-Field" id="subject-field">
    <label for="subject" class="fui-Label fui-Field__label">Subject<span class="fui-Label__required" aria-hidden="true">*</span></label>
    <span class="fui-Input"><input id="subject" class="fui-Input__input" type="text" required aria-required="true" aria-describedby="subject-hint" /></span>
    <div class="fui-Field__validationMessage" id="subject-error" hidden><span class="fui-Field__validationMessageIcon"><svg data-icon="diamond_dismiss_filled" width="12"></svg></span>Enter a subject</div>
    <div class="fui-Field__hint" id="subject-hint">Include the destination or item name so approvers can tell requests apart in the list</div>
  </div>
  <div class="fj-form__actions">
    <button type="submit" class="fui-Button fui-Button--primary">Submit</button>
    <button type="button" class="fui-Button" id="save-draft">Save draft</button>
  </div>
</form>
```

- Wrap each input in a Field with a `fui-Field__label` label. Mark required fields with the Label's `fui-Label__required`.
- For input errors, put `fui-Field--error` on the Field and `aria-invalid="true"` on the input, and show `fui-Field__validationMessage`. While the error shows, hide the hint (`fui-Field__hint`) and point `aria-describedby` at the validation message.
- In Fluent, the primary button comes first (on the left).
- For each component's markup, read [components.md](components.md).

## Behavior (`--script`)

Write search filtering, form validation, adding rows and similar behavior in the `--script` JS.

- Create elements with `document.createElement` and `textContent`. Do not insert HTML strings.
- Make no network requests. Saving only adds a row to a table on the page.
- When JS adds classes such as Badge variants, write the class names as whole strings (`'fui-Badge--success'`). The bundler reads those strings and keeps the CSS.
- When adding rows, give `tr` the class `fui-TableRow` and `td` the class `fui-TableCell` plus `data-label` (the column header). Numeric cells also get `fj-num`.

## Bundle

```sh
node scripts/bundle.mjs --type mockup --title "Expense and approval requests (screen mockup)" --lang en --input body.html --script behavior.js --output mockup.html
```

## What this skill adds where Fluent has no rule

- The app header (48px, `colorNeutralBackground4`). Fluent UI React v9 has no app header component.
- The layout of one screen (content padding beside the Nav, title, description, Toolbar wrapping).
- The "Skip to main content" link (`fj-shell__skip`). Fluent UI React v9 has no skip link component, so it is built from a primary Button and shown only when focused.
- When space runs out, the Toolbar wraps instead of hiding items. Fluent's Toolbar moves items into a "…" menu (Overflow), but on a static page they would simply disappear.
