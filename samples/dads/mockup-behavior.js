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

  document.getElementById('to-new').addEventListener('click', () => document.getElementById('tab-new').click());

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
    document.getElementById('notice-title').textContent = draft ? '下書きを保存しました' : '申請しました';
    document.getElementById('notice-text').textContent = draft
      ? `${id} は下書きです。申請するまで承認者には届きません。`
      : `${id} を承認者に送りました。結果はこの一覧の「状況」に出ます。`;
    notice.hidden = false;
    form.reset();
    search.value = '';
    Array.from(rows.rows).forEach((row) => {
      row.hidden = false;
    });
    showCount();
    document.getElementById('tab-list').click();
    notice.focus();
  };

  notice.tabIndex = -1;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit(false);
  });
  document.getElementById('save-draft').addEventListener('click', () => submit(true));
})();
