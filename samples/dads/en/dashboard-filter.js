// Switches the charts between monthly and quarterly views and filters the sales rep table by division. No network calls; it only shows and hides content on the page.
(() => {
  const units = Array.from(document.querySelectorAll('[data-unit]'));
  units.forEach((button) => {
    button.addEventListener('click', () => {
      const unit = button.getAttribute('data-unit');
      units.forEach((other) => {
        const active = other === button;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-pressed', String(active));
      });
      ['trend', 'mix'].forEach((chart) => {
        document.getElementById(`${chart}-month`).hidden = unit !== 'month';
        document.getElementById(`${chart}-quarter`).hidden = unit !== 'quarter';
      });
    });
  });

  const select = document.getElementById('dept');
  const rows = Array.from(document.getElementById('people').rows);
  const count = document.getElementById('table-count');
  select.addEventListener('change', () => {
    const dept = select.value;
    rows.forEach((row) => {
      row.hidden = dept !== '' && row.cells[1].textContent.trim() !== dept;
    });
    const shown = rows.filter((row) => !row.hidden).length;
    const reps = shown === 1 ? 'rep' : 'reps';
    count.textContent = dept ? `Showing ${shown} ${reps} in ${dept}` : `Showing ${shown} ${reps}`;
  });
})();
