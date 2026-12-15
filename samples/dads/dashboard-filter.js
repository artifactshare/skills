// 集計単位（月次・四半期）でグラフを切り替え、担当者別の表を部門で絞り込む。通信はせず、画面の中で表示を出し入れするだけ。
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
    count.textContent = dept ? `${dept}の${shown}人を表示しています` : `${shown}人を表示しています`;
  });
})();
