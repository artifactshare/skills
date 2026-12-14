/* Carbon component behavior for a static page: accordion, tabs and content switcher,
   chart data tables, the UI shell menu button. No network, no HTML strings. */
(() => {
  document.querySelectorAll('.cds--accordion__heading').forEach((button) => {
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      button.closest('.cds--accordion__item')?.classList.toggle('cds--accordion__item--active', open);
    });
  });

  const selectedClass = (tab) =>
    tab.classList.contains('cds--content-switcher-btn') ? 'cds--content-switcher--selected' : 'cds--tabs__nav-item--selected';
  document.querySelectorAll('[role="tablist"]').forEach((list) => {
    const tabs = Array.from(list.querySelectorAll('[role="tab"]'));
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        t.classList.toggle(selectedClass(t), on);
        (t.getAttribute('aria-controls') || '').split(/\s+/).forEach((id) => {
          const panel = id && document.getElementById(id);
          if (panel) panel.hidden = !on;
        });
      });
      if (focus) tab.focus();
      list.dispatchEvent(new CustomEvent('cj-select', { bubbles: true, detail: { tab } }));
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab, false));
      tab.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        select(tabs[(i + step + tabs.length) % tabs.length], true);
      });
    });
  });

  document.querySelectorAll('[data-table-toggle]').forEach((button) => {
    const table = document.getElementById(button.getAttribute('aria-controls') || '');
    if (!table) return;
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      table.classList.toggle('cds--visually-hidden', !open);
    });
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
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && button.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        button.focus();
      }
    });
  });
})();
