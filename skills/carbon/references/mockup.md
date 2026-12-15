# mockup — business-app screen mockups

`--type mockup` builds business screens inside Carbon's UI shell (Header and Side nav). Everything works within the page; nothing goes over the network. Copy the exact component markup from [components.md](components.md).

## Skeleton

```html
<header class="cds--header" aria-label="Request management">
  <a href="#main-content" class="cds--skip-to-content">Skip to main content</a>
  <button type="button" class="cds--header__action cds--header__menu-trigger cds--header__menu-toggle cds--header__menu-toggle__hidden" aria-label="Open menu" aria-controls="side-nav" aria-expanded="false"><svg data-icon="menu" width="20" height="20"></svg></button>
  <a href="#screen-requests" class="cds--header__name"><span class="cds--header__name--prefix">General Affairs</span>&nbsp;<span>Request management</span></a>
  <div class="cds--header__global">
    <button type="button" class="cds--header__action cds--btn cds--btn--lg cds--btn--ghost cds--btn--icon-only" aria-label="Notifications"><svg data-icon="notification" width="20" height="20"></svg></button>
  </div>
</header>
<div class="cds--side-nav__overlay"></div>
<nav id="side-nav" class="cds--side-nav__navigation cds--side-nav cds--side-nav--ux" aria-label="Main menu">
  <ul class="cds--side-nav__items">
    <li class="cds--side-nav__item"><a href="#screen-requests" class="cds--side-nav__link"><div class="cds--side-nav__icon cds--side-nav__icon--small"><svg data-icon="document" width="16" height="16"></svg></div><span class="cds--side-nav__link-text">Requests</span></a></li>
  </ul>
</nav>
<main id="main-content" class="cds--content">
  <div class="cj-page" id="screen-requests" data-screen="screen-requests">
    <div class="cj-page__header">
      <h1>Requests</h1>
      <p class="cj-page__description">Say what this screen is for in 1–2 sentences.</p>
    </div>
    <!-- Table container and so on -->
  </div>
  <div class="cj-page" id="screen-new" data-screen="screen-requests" hidden> … </div>
</main>
```

- The Side nav is always open at 66rem and wider; on narrower screens it opens over the content from the Header's menu button. The bundled runtime script opens and closes it, closes it when the overlay is pressed, and closes it on Esc.
- Breadcrumbs list only the levels above the current screen and get `cds--breadcrumb--no-trailing-slash`. The current screen's name goes in the `h1`. Screens opened directly from the menu have no breadcrumbs.
- In the Header name, put `&nbsp;` after the prefix (`cds--header__name--prefix`), as @carbon/react does.

## Switching screens

Each menu item has its own screen. Place one `div.cj-page` per screen inside `main`, give each an `id` and `data-screen`, and make every screen except the first `hidden`. The bundled runtime script switches screens by the URL `#`.

```html
<li class="cds--side-nav__item"><a href="#screen-approvals" class="cds--side-nav__link"> … Awaiting approval</a></li>

<div class="cj-page" id="screen-new" data-screen="screen-requests" hidden>
  <div class="cj-page__header">
    <nav aria-label="Breadcrumb">
      <ol class="cds--breadcrumb cds--breadcrumb--no-trailing-slash">
        <li class="cds--breadcrumb-item"><a class="cds--link" href="#screen-requests">Requests</a></li>
      </ol>
    </nav>
    <h1>New request</h1>
  </div>
  <form class="cj-form" novalidate> … <a href="#screen-requests" class="cds--btn cds--btn--ghost">Cancel</a> … </form>
</div>
```

- Write the Side nav, breadcrumbs, the Header name and actions, and buttons that move between screens as `<a href="#…">` to the target screen's `id`. Even when it looks like a button, make it `a.cds--btn` (as @carbon/react does when a Button gets `href`). Do not leave bare `#` links with no target.
- In `data-screen`, write which Side nav item is selected on that screen. For a screen opened from a list, such as a new-item form, write the list screen's id.
- When the screen changes, the Side nav item gets `cds--side-nav__link--current` and `aria-current="page"`, an overlaid Side nav closes, focus moves to the `h1`, and the page scrolls to the top. The browser's back and forward buttons also switch screens.
- To change screens from a script, write `location.hash = '#screen-requests'`. Each screen change sends a `cj-screen` event to `document`; clear the previous screen's notices or recount totals there.
- Build out every screen that the Side nav lists. Do not list items you do not build.
- Use Tabs to switch views within one screen. Do not use them in place of Side nav destinations.

## Forms

- Wrap forms in `<form class="cj-form" novalidate>`. They are at most 40rem wide.
- To put two fields side by side, wrap them in `div.cj-form__row.cj-form__row--2`. They stack at 768px and narrower.
- Mark required fields in the label, as "(required)" (in Japanese documents, 「（必須）」).
- Show input errors in Carbon's invalid style. Write the error text and warning icon from the start with `hidden`, and show or hide them from the script. While an error shows, hide the helper text and show only the error text, as Carbon does.

```js
const setInvalid = (id, invalid) => {
  const wrapper = document.getElementById(`${id}-wrapper`);
  const input = document.getElementById(id);
  const error = document.getElementById(`${id}-error`);
  const helper = document.getElementById(`${id}-helper`);
  if (invalid) wrapper.setAttribute('data-invalid', 'true');
  else wrapper.removeAttribute('data-invalid');
  input.classList.toggle('cds--text-input--invalid', invalid);
  input.setAttribute('aria-invalid', String(invalid));
  if (helper) helper.hidden = invalid;
  if (invalid) input.setAttribute('aria-describedby', error.id);
  else if (helper) input.setAttribute('aria-describedby', helper.id);
  else input.removeAttribute('aria-describedby');
  error.hidden = !invalid;
  wrapper.querySelector('.cds--text-input__invalid-icon').toggleAttribute('hidden', !invalid);
  return invalid;
};
```

SVG elements have no `hidden` property, so show and hide icons with `toggleAttribute('hidden', …)`.

## Behavior (`--script`)

Write screen behavior in a separate JS file and pass it with `--script behavior.js`.

- Create elements with `document.createElement` and `textContent`. Do not inject HTML strings.
- Make no network requests. Do not load external files or libraries. Keep data only in the body's tables and in arrays inside the script.
- When adding rows to a table, give each cell its header as `data-label` (so it turns into a card on phones).
- Classes written as `'cds--…'` strings in the script count as used, so their CSS is kept.
- For completion messages (such as a submitted request), place an Inline notification (`--success`, `role="status"`) with `hidden` and show it.
- Put row actions (approve, send back and so on) in the last column as small buttons (`cds--btn--sm`) inside `div.cj-actions`.

## Bundle

```sh
node scripts/bundle.mjs --type mockup --title "Request management" --lang en --input body.html --output mockup.html --script behavior.js
```
