// 担当者別の表を部門で絞り込む。通信はせず、表の行を出し入れするだけ。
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
    count.textContent = dept ? `${dept}の${shown}人を表示しています` : `${shown}人を表示しています`;
  });
})();
