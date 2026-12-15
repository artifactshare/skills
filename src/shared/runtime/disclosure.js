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

  // The data table opens in the flow, or, where the skill's CSS lifts it out (a slide), as a popover
  // under its button: then Escape and a click outside close it, as with any popover.
  const tables = [];
  const setOpen = (button, table, open) => {
    button.setAttribute('aria-expanded', String(open));
    table.classList.toggle(c.visuallyHidden, !open);
    if (open && getComputedStyle(table).position === 'absolute' && table.offsetParent) place(button, table);
  };
  // Beside the chart, level with its button, on whichever side of the slide has room, so the whole
  // plot stays in view; otherwise under the button. The slide may be scaled to fit, so positions
  // are converted back to its own units.
  const place = (button, table) => {
    const parent = table.offsetParent.getBoundingClientRect();
    const scale = parent.height / table.offsetParent.offsetHeight || 1;
    const at = button.getBoundingClientRect();
    const chart = (button.closest('figure') || button).getBoundingClientRect();
    const slide = (button.closest('[aria-roledescription="スライド"], [aria-roledescription="slide"]') || document.body).getBoundingClientRect();
    const need = table.getBoundingClientRect().width + 24 * scale;
    const side = slide.right - chart.right > need ? 'right' : chart.left - slide.left > need ? 'left' : '';
    const px = (v) => `${v / scale}px`;
    table.style.insetBlockStart = px(side ? at.top - parent.top : at.bottom - parent.top + 4 * scale);
    table.style.insetInlineStart = side === 'right' ? px(chart.right - parent.left + 8 * scale) : 'auto';
    table.style.insetInlineEnd = side === 'left' ? px(parent.right - chart.left + 8 * scale) : side ? 'auto' : '0px';
    table.style.maxInlineSize = side ? 'none' : '';
  };
  const isPopover = (table) => !table.classList.contains(c.visuallyHidden) && getComputedStyle(table).position === 'absolute';
  document.querySelectorAll('[data-table-toggle]').forEach((button) => {
    const table = document.getElementById(button.getAttribute('aria-controls') || '');
    if (!table) return;
    tables.push([button, table]);
    button.addEventListener('click', () => setOpen(button, table, button.getAttribute('aria-expanded') !== 'true'));
  });
  if (!tables.length) return;
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    tables.forEach(([button, table]) => {
      if (!isPopover(table)) return;
      setOpen(button, table, false);
      if (table.contains(document.activeElement)) button.focus();
    });
  });
  document.addEventListener('click', (e) => {
    tables.forEach(([button, table]) => {
      if (isPopover(table) && !button.contains(e.target) && !table.contains(e.target)) setOpen(button, table, false);
    });
  });
}
