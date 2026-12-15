/* Screens of a mockup: each `[data-screen]` element is one screen, and the URL hash names the one
   shown (`#screen-new`). Any link to a screen's id moves there, so the side menu, breadcrumbs and
   buttons written as links all work, and so do the browser's back and forward buttons. The menu
   link whose href names the screen's `data-screen` value is marked current. No network, no HTML
   strings. */
function cjScreens(c) {
  const screens = Array.from(document.querySelectorAll('[data-screen]'));
  if (!screens.length) return;
  const menu = Array.from(document.querySelectorAll(c.menuLink));
  const show = (moved) => {
    const id = decodeURIComponent(location.hash.slice(1));
    const screen = screens.find((s) => s.id === id) || screens[0];
    screens.forEach((s) => {
      s.hidden = s !== screen;
    });
    const section = `#${screen.dataset.screen || screen.id}`;
    menu.forEach((link) => {
      const on = link.getAttribute('href') === section;
      if (on) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
      if (c.currentClass) link.classList.toggle(c.currentClass, on);
      if (c.currentAttribute) link.toggleAttribute(c.currentAttribute, on);
    });
    const heading = screen.querySelector('h1');
    if (heading) document.title = `${heading.textContent.trim()} | ${c.appName || document.title.split(' | ').pop()}`;
    document.dispatchEvent(new CustomEvent('cj-screen', { detail: { screen } }));
    if (!moved) return;
    window.scrollTo(0, 0);
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
  };
  window.addEventListener('hashchange', () => show(true));
  show(false);
}
