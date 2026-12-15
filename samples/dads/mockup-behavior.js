// 申請管理の画面の動き。通信はせず、画面の中だけでメニューの開閉、一覧の絞り込み、申請の追加を行う。
(() => {
  const rows = document.getElementById('rows');
  const search = document.getElementById('search');
  const count = document.getElementById('list-count');
  const form = document.getElementById('form');
  const notice = document.getElementById('notice');
  let next = 1024;

  // 本文へ移動のリンクは、キーボードで移ったときだけ見せる。
  const skip = document.getElementById('skip-link');
  skip.addEventListener('focus', () => {
    skip.style.transform = 'none';
  });
  skip.addEventListener('blur', () => {
    skip.style.transform = 'translateY(-200%)';
  });

  // DADS のドロワー: dialog をモーダルで開き、閉じるボタン、Esc、背景のクリックで閉じる。
  const drawer = document.getElementById('side-nav');
  const opener = document.getElementById('menu-open');
  opener.addEventListener('click', () => drawer.showModal());
  document.getElementById('menu-close').addEventListener('click', () => drawer.close());
  drawer.addEventListener('click', (event) => {
    if (event.target !== drawer) return;
    const box = drawer.getBoundingClientRect();
    const inside = event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
    if (!inside) drawer.close();
  });
  drawer.addEventListener('close', () => opener.focus());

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

  // DADS の入力エラー表示: 入力欄に aria-invalid、欄の下にエラー文（＊から始まる文）を出す。
  // 補足の文（support text）はエラーのあいだも残し、エラー文と一緒に読み上げる。
  const setInvalid = (id, invalid) => {
    const input = document.getElementById(id);
    const error = document.getElementById(`${id}-error`);
    const support = document.getElementById(`${id}-support`);
    input.setAttribute('aria-invalid', String(invalid));
    error.hidden = !invalid;
    const describedBy = [support && support.id, invalid && error.id].filter(Boolean).join(' ');
    if (describedBy) input.setAttribute('aria-describedby', describedBy);
    else input.removeAttribute('aria-describedby');
    return invalid;
  };

  const chip = (label, style, color) => {
    const box = document.createElement('span');
    box.className = 'dads-chip-label';
    box.setAttribute('data-style', style);
    box.setAttribute('data-color', color);
    box.textContent = label;
    return box;
  };

  const CHIPS = { 審査中: ['filled-1', 'blue'], 承認済み: ['filled-1', 'green'], 差し戻し: ['filled-1', 'red'], 下書き: ['outlined', 'gray'] };
  const statusTag = (label) => chip(label, ...CHIPS[label]);
  // 集計の表に足す行とセル。bundle.mjs がスマホ幅のカード表示のために付ける role と data-num をそろえる。
  const cells = { roles: true, numAttribute: 'data-num' };

  // 追加する行は、bundle.mjs がスマホ幅のカード表示のために既存の行へ付けた role と data-label をそろえる。
  const addRow = (status, style, color) => {
    const subject = document.getElementById('subject').value.trim();
    const amount = Number(document.getElementById('amount').value.replace(/[,，円\s]/g, ''));
    const kind = document.getElementById('kind').value;
    const today = new Date();
    const values = [`A-${next}`, subject, kind, '自分', `${amount.toLocaleString('ja-JP')}円`, `${today.getMonth() + 1}月${today.getDate()}日`];
    const labels = Array.from(rows.closest('table').tHead.rows[0].cells).map((cell) => cell.textContent.trim());
    const row = document.createElement('tr');
    row.setAttribute('role', 'row');
    const cell = (i) => {
      const td = document.createElement('td');
      td.setAttribute('role', 'cell');
      td.setAttribute('data-label', labels[i]);
      return td;
    };
    values.forEach((value, i) => {
      const td = cell(i);
      td.textContent = value;
      if (i === 4) td.setAttribute('data-num', '');
      row.append(td);
    });
    const state = cell(6);
    state.append(chip(status, style, color));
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
    const id = draft ? addRow('下書き', 'outlined', 'gray') : addRow('審査中', 'filled-1', 'blue');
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
