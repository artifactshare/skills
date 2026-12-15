/* Fluent's part of the page behavior: which Fluent UI classes the shared accordion, tab and
   data-table runtime toggles, and the app shell's navigation drawer on narrow screens.
   Fluent UI reads selection from aria-selected and aria-expanded, so tabs and accordions
   need no extra classes. No network, no HTML strings. */
cjDisclosure({
  accordionButton: '.fui-AccordionHeader__button',
  hidePanels: true,
  visuallyHidden: 'fj-visually-hidden',
});

// Below 1024px the Nav is an overlay drawer: the header's menu button opens it, and the button in
// its NavDrawerHeader, the backdrop and Escape close it. Focus moves into the drawer and back.
document.querySelectorAll('.fj-shell').forEach((shell) => {
  const buttons = Array.from(shell.querySelectorAll('[data-nav-toggle]'));
  const nav = shell.querySelector('.fj-shell__nav');
  if (!buttons.length || !nav) return;
  const opener = buttons.find((button) => !nav.contains(button)) ?? buttons[0];
  const isOpen = () => shell.classList.contains('fj-shell--nav-open');
  const setOpen = (open) => {
    shell.classList.toggle('fj-shell--nav-open', open);
    buttons.forEach((button) => button.setAttribute('aria-expanded', String(open)));
    if (open) nav.querySelector('button, a[href]')?.focus();
    else if (nav.contains(document.activeElement)) opener.focus();
  };
  buttons.forEach((button) => button.addEventListener('click', () => setOpen(!isOpen())));
  shell.querySelector('.fj-shell__backdrop')?.addEventListener('click', () => setOpen(false));
  // Choosing a screen in the menu closes the drawer, as a page load would.
  document.addEventListener('cj-screen', () => {
    if (isOpen()) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !isOpen()) return;
    setOpen(false);
    opener.focus();
  });
});

// The table of contents beside a document marks the section being read with
// aria-current="location": the last section whose heading has passed the top quarter of the window.
document.querySelectorAll('.fj-toc').forEach((toc) => {
  const links = Array.from(toc.querySelectorAll('a[href^="#"]'));
  const targets = links.map((link) => document.getElementById(decodeURIComponent(link.getAttribute('href').slice(1))));
  if (!links.length || targets.some((target) => !target)) return;
  let frame = 0;
  const update = () => {
    frame = 0;
    const line = window.innerHeight / 4;
    let current = 0;
    targets.forEach((target, i) => {
      if (target.getBoundingClientRect().top <= line) current = i;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) current = targets.length - 1;
    links.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };
  window.addEventListener('scroll', () => {
    if (!frame) frame = requestAnimationFrame(update);
  }, { passive: true });
  update();
});
