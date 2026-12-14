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

  document.getElementById('to-new').addEventListener('click', () => document.getElementById('tab-new').click());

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
