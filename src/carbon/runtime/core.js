/* Carbon's part of the page behavior: which Carbon classes the shared accordion, tab and
   data-table runtime toggles, and the UI shell menu button. No network, no HTML strings. */
cjDisclosure({
  accordionButton: '.cds--accordion__heading',
  accordionItem: '.cds--accordion__item',
  accordionOpen: 'cds--accordion__item--active',
  tabSelected: [['cds--content-switcher-btn', 'cds--content-switcher--selected'], ['', 'cds--tabs__nav-item--selected']],
  visuallyHidden: 'cds--visually-hidden',
});

document.querySelectorAll('.cds--header__menu-toggle').forEach((button) => {
  const nav = document.getElementById(button.getAttribute('aria-controls') || '');
  if (!nav) return;
  const overlay = document.querySelector('.cds--side-nav__overlay');
  const setOpen = (open) => {
    button.setAttribute('aria-expanded', String(open));
    button.classList.toggle('cds--header__action--active', open);
    nav.classList.toggle('cds--side-nav--expanded', open);
    overlay?.classList.toggle('cds--side-nav__overlay-active', open);
  };
  button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
  overlay?.addEventListener('click', () => setOpen(false));
  // Choosing a screen in the menu closes the overlaid menu, as a page load would.
  document.addEventListener('cj-screen', () => {
    if (button.getAttribute('aria-expanded') === 'true') setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      button.focus();
    }
  });
});
