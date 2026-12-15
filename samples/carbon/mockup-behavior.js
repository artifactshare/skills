// 申請管理の画面の動き。通信はせず、画面の中だけで一覧の絞り込みと申請の追加を行う。
(() => {
  const rows = document.getElementById('rows');
  const search = document.getElementById('search');
  const count = document.getElementById('list-count');
  const form = document.getElementById('form');
  const notice = document.getElementById('notice');
  let next = 1024;

  const showCount = () => {
    const visible = Array.from(rows.rows).filter((row) => !row.hidden).length;
    count.textContent = `${visible}件を表示しています`;
  };

  search.addEventListener('input', () => {
    const word = search.value.trim().toLowerCase();
    Array.from(rows.rows).forEach((row) => {
      row.hidden = word !== '' && !row.textContent.toLowerCase().includes(word);
    });
    showCount();
  });

  // Carbon の入力エラー表示: 枠に data-invalid、入力欄に cds--text-input--invalid、エラー文と警告アイコンを出す。
  // エラーのあいだは、Carbon と同じく補足の文（helper text）をエラー文に置き換える。
  const setInvalid = (id, invalid) => {
    const wrapper = document.getElementById(`${id}-wrapper`);
    const input = document.getElementById(id);
    const error = document.getElementById(`${id}-error`);
    const helper = document.getElementById(`${id}-helper`);
    if (invalid) wrapper.setAttribute('data-invalid', 'true');
    else wrapper.removeAttribute('data-invalid');
    input.classList.toggle('cds--text-input--invalid', invalid);
    input.setAttribute('aria-invalid', String(invalid));
    if (helper) helper.hidden = invalid;
    if (invalid) input.setAttribute('aria-describedby', error.id);
    else if (helper) input.setAttribute('aria-describedby', helper.id);
    else input.removeAttribute('aria-describedby');
    error.hidden = !invalid;
    wrapper.querySelector('.cds--text-input__invalid-icon').toggleAttribute('hidden', !invalid);
    return invalid;
  };

  const tag = (label, color) => {
    const box = document.createElement('div');
    box.className = `cds--tag cds--tag--${color}`;
    const text = document.createElement('span');
    text.className = 'cds--tag__label';
    text.textContent = label;
    box.append(text);
    return box;
  };

  const COLORS = { 審査中: 'blue', 承認済み: 'green', 差し戻し: 'red', 下書き: 'gray' };
  const statusTag = (label) => tag(label, COLORS[label]);
  // 集計の表に足す行とセルのクラス。
  const cells = { num: 'cj-num' };

  const addRow = (status, color) => {
    const subject = document.getElementById('subject').value.trim();
    const amount = Number(document.getElementById('amount').value.replace(/[,，円\s]/g, ''));
    const kind = document.getElementById('kind').value;
    const today = new Date();
    const values = [`A-${next}`, subject, kind, '自分', `${amount.toLocaleString('ja-JP')}円`, `${today.getMonth() + 1}月${today.getDate()}日`];
    const labels = Array.from(rows.closest('table').tHead.rows[0].cells).map((cell) => cell.textContent.trim());
    const row = document.createElement('tr');
    values.forEach((value, i) => {
      const cell = document.createElement('td');
      cell.textContent = value;
      cell.setAttribute('data-label', labels[i]);
      if (i === 4) cell.className = 'cj-num';
      row.append(cell);
    });
    const state = document.createElement('td');
    state.setAttribute('data-label', labels[6]);
    state.append(tag(status, color));
    row.append(state);
    rows.prepend(row);
    next += 1;
    return values[0];
  };

  const submit = (draft) => {
    const subject = document.getElementById('subject').value.trim();
    const amount = document.getElementById('amount').value.replace(/[,，円\s]/g, '');
    const badSubject = setInvalid('subject', subject === '');
    const badAmount = setInvalid('amount', !/^\d+$/.test(amount));
    if (badSubject || badAmount) {
      document.getElementById(badSubject ? 'subject' : 'amount').focus();
      return;
    }
    const id = draft ? addRow('下書き', 'gray') : addRow('審査中', 'blue');
    announce(
      notice,
      draft ? '下書きを保存しました' : '申請しました',
      draft ? `${id} は下書きです。申請するまで承認者には届きません。` : `${id} を承認者に送りました。結果はこの一覧の「状況」に出ます。`,
    );
    form.reset();
    search.value = '';
    Array.from(rows.rows).forEach((row) => {
      row.hidden = false;
    });
    showCount();
    location.hash = '#screen-requests';
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit(false);
  });
  document.getElementById('save-draft').addEventListener('click', () => submit(true));



  // 画面の切り替え（メニュー、パンくず、リンクのボタン）は、同梱の実行時スクリプトが URL の # で行う。
  // 画面を移ったら、前の画面のお知らせは消す。移る直前に出したお知らせだけ残す。
  const notices = ['notice', 'approve-notice', 'settings-notice'].map((id) => document.getElementById(id));
  let keep = null;
  const announce = (box, title, text) => {
    document.getElementById(`${box.id}-title`).textContent = title;
    document.getElementById(`${box.id}-text`).textContent = text;
    box.hidden = false;
    box.tabIndex = -1;
    keep = box;
  };

  // 一覧の「状況」を書き換える。
  const setStatus = (row, label) => {
    const cell = row.cells[row.cells.length - 1];
    cell.replaceChildren(statusTag(label));
  };

  // 承認待ち: 承認か差し戻しを選ぶと、その行を消し、申請一覧の状況にも反映する。
  const approveRows = document.getElementById('approve-rows');
  const approveTable = approveRows.closest('.dads-table, .fj-table') ?? approveRows.closest('table');
  approveRows.addEventListener('click', (event) => {
    const button = event.target instanceof Element && event.target.closest('[data-approve], [data-reject]');
    if (!button) return;
    const row = button.closest('tr');
    const id = row.dataset.id;
    const approved = button.hasAttribute('data-approve');
    row.remove();
    const left = approveRows.rows.length;
    document.getElementById('approve-count').textContent = `${left}件`;
    approveTable.hidden = left === 0;
    document.getElementById('approve-empty').hidden = left !== 0;
    const listed = Array.from(rows.rows).find((r) => r.cells[0].textContent.trim() === id);
    if (listed) setStatus(listed, approved ? '承認済み' : '差し戻し');
    const box = document.getElementById('approve-notice');
    announce(box, approved ? '承認しました' : '差し戻しました', `${id} の結果を申請者に知らせました。`);
    box.focus();
  });

  // 集計レポート: 申請一覧の表から、下書きを除いて種別ごと・状況ごとに数え直す。
  const yen = (n) => `${n.toLocaleString('ja-JP')}円`;
  const fillReport = (tbody, groups) => {
    const labels = Array.from(tbody.closest('table').tHead.rows[0].cells).map((cell) => cell.textContent.trim());
    tbody.replaceChildren(
      ...groups.map((values) => {
        const row = document.createElement('tr');
        if (cells.row) row.className = cells.row;
        if (cells.roles) row.setAttribute('role', 'row');
        values.forEach((value, i) => {
          const cell = document.createElement('td');
          cell.textContent = value;
          cell.setAttribute('data-label', labels[i]);
          const names = [cells.cell, i > 0 && cells.num].filter(Boolean).join(' ');
          if (names) cell.className = names;
          if (cells.roles) cell.setAttribute('role', 'cell');
          if (i > 0 && cells.numAttribute) cell.setAttribute(cells.numAttribute, '');
          row.append(cell);
        });
        return row;
      }),
    );
  };
  const updateReports = () => {
    const items = Array.from(rows.rows)
      .map((r) => ({ kind: r.cells[2].textContent.trim(), amount: Number(r.cells[4].textContent.replace(/[^\d]/g, '')), state: r.cells[6].textContent.trim() }))
      .filter((item) => item.state !== '下書き');
    const group = (keys, pick) =>
      keys.map((key) => {
        const hit = items.filter((item) => pick(item) === key);
        return [key, `${hit.length}件`, yen(hit.reduce((sum, item) => sum + item.amount, 0))];
      });
    const total = ['合計', `${items.length}件`, yen(items.reduce((sum, item) => sum + item.amount, 0))];
    fillReport(document.getElementById('report-kind-rows'), [...group(['経費精算', '出張', '備品購入', '稟議'], (item) => item.kind), total]);
    fillReport(document.getElementById('report-state-rows'), group(['審査中', '承認済み', '差し戻し'], (item) => item.state));
  };

  document.addEventListener('cj-screen', () => {
    notices.forEach((box) => {
      if (box !== keep) box.hidden = true;
    });
    keep = null;
    updateReports();
  });

  // 設定: 保存すると、その場でお知らせを出す。
  document.getElementById('settings-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const box = document.getElementById('settings-notice');
    announce(box, '設定を保存しました', `新しい申請は、${document.getElementById('approver').value}さんに届きます。`);
    box.focus();
  });
})();
