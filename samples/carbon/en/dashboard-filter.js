// Filter the sales rep table by division. No network calls; it only shows and hides table rows.
(() => {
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
