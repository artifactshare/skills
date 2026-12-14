/* Static-page behavior shared by the design-system skills: accordions, tab lists and content
   switchers, and the chart data-table button. Each skill calls cjDisclosure with the classes its
   design system toggles. No network, no HTML strings. */
function cjDisclosure(c) {
  document.querySelectorAll(c.accordionButton).forEach((button) => {
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(open));
      if (c.accordionItem) button.closest(c.accordionItem)?.classList.toggle(c.accordionOpen, open);
      if (c.hidePanels) {
        const panel = document.getElementById(button.getAttribute('aria-controls') || '');
        if (panel) panel.hidden = !open;
      }
    });
  });

  const selectedClass = (tab) => (c.tabSelected || []).find(([match]) => !match || tab.classList.contains(match))?.[1];
  document.querySelectorAll('[role="tablist"]').forEach((list) => {
    const tabs = Array.from(list.querySelectorAll('[role="tab"]'));
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        const selected = selectedClass(t);
        if (selected) t.classList.toggle(selected, on);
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
      table.classList.toggle(c.visuallyHidden, !open);
    });
  });
}
