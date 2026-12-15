# mockup — working business screen UI mockup guide

## Purpose

Generate an **interactive single HTML UI mockup** with DADS's public form, navigation and feedback components, for reaching agreement and checking business flows before development.

## Design principles

1. **Use the DADS component classes as they are**: following [components-catalog.md](components-catalog.md) and [component-snippets.md](component-snippets.md), write `dads-button`, `dads-input-text`, `dads-select` (`.dads-select__chevron` required), `dads-checkbox`, `dads-radio`, `dads-textarea`, `dads-form-control-label`, `dads-table`, `dads-notification-banner` (`.dads-notification-banner__icon` required), `dads-accordion` and others with the exact DOM structure.
2. **Make it feel like it really works**:
   - Menu, breadcrumb and header links all actually switch screens. Do not leave bare `#` links with no target (see "Switching screens" below).
   - `scripts/bundle.mjs` wires up tabs (`role="tablist"` / `role="tab"` / `aria-controls`) automatically. Use them only to switch views within one screen, not in place of menu destinations.
   - Make the main actions (submit, save, status updates) actually change the screen state (add to a list, show a confirmation banner, show validation errors) with light inline JS (`--script`).
3. **Use realistic business data in the document's language**: instead of `Lorem ipsum` or `Test 1` (`テスト1`), use item names, amounts, statuses and error messages close to real work.
4. **Accessibility**: every input has a `<label>`, a required/optional mark (`dads-form-control-label`), focus movement, and error display (`aria-invalid`).
5. Do not write lots of custom CSS just to adjust the look; use DADS components and the `.dads-mock-*` shell classes.

## Switching screens

A business screen mockup has one screen per menu item. Place the screens inside `main`, give each an `id` and `data-screen`, and make every screen except the first `hidden`. The runtime script that `scripts/bundle.mjs` bundles switches screens by the URL `#`.

```html
<a class="dads-menu-list__item" data-type="standard" data-size="regular" href="#screen-requests">Requests</a>
<a class="dads-menu-list__item" data-type="standard" data-size="regular" href="#screen-approvals">Awaiting approval</a>

<main id="main-content" class="dads-mock-main" tabindex="-1">
  <div id="screen-requests" data-screen="screen-requests"> h1, list, <a href="#screen-new" class="dads-button" …>New request</a> </div>
  <div id="screen-new" data-screen="screen-requests" hidden> breadcrumb (to Requests), h1, form </div>
  <div id="screen-approvals" data-screen="screen-approvals" hidden> … </div>
</main>
```

- Write the menu, breadcrumbs, the header's app name and notifications, and buttons that move between screens as `<a href="#…">` to the target screen's `id`. Even when it looks like a button, make it `a.dads-button`.
- In `data-screen`, write which menu item is selected on that screen. For a screen opened from a list, such as a new-item form, write the list screen's id.
- When the screen changes, the menu item gets `aria-current="page"` and `data-current`, an open drawer closes, focus moves to the `h1`, and the page scrolls to the top. The browser's back and forward buttons also switch screens.
- To change screens from a script, write `location.hash = '#screen-requests'` (for example, back to the list after submitting). Each screen change sends a `cj-screen` event to `document`; clear the previous screen's notices or recount totals there.
- Build out every screen the menu lists. Do not list items you do not build.

## Bundle example

```sh
node scripts/bundle.mjs \
  --type mockup \
  --palette blue \
  --title "Business screen UI mockup" \
  --lang en \
  --input body.html \
  --output output.html \
  [--script mock-behavior.js]
```
