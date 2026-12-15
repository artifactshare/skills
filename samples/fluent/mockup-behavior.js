// 申請管理の画面の動き。通信はせず、画面の中だけで一覧の絞り込みと申請の追加を行う。
(() => {
  const rows = document.getElementById('rows');
  const search = document.getElementById('search');
  const count = document.getElementById('list-count');
  const form = document.getElementById('form');
  const notice = document.getElementById('notice');
  let next = 1024;

  const empty = document.getElementById('list-empty');
  const region = rows.closest('.fj-table') ?? rows.closest('table');

  // 件数を出し、1件もないときは表の代わりに、探し方と解除のボタンを出す。
  const showCount = () => {
    const visible = Array.from(rows.rows).filter((row) => !row.hidden).length;
    count.textContent = `${visible}件を表示しています`;
    region.hidden = visible === 0;
    empty.hidden = visible !== 0;
  };

  // 全角の英数字（ＩＭＥで打った「Ａ－１０２３」など）も半角と同じに扱う。
  const plain = (text) => text.normalize('NFKC').trim().toLowerCase();

  const filter = () => {
    const word = plain(search.value);
    Array.from(rows.rows).forEach((row) => {
      row.hidden = word !== '' && !plain(row.textContent).includes(word);
    });
    showCount();
  };

  search.addEventListener('input', filter);
  document.getElementById('clear-search').addEventListener('click', () => {
    search.value = '';
    filter();
    search.focus();
  });

  // Fluent の Field の検証表示: Field に fui-Field--error、入力欄に aria-invalid、検証メッセージを出す。
  // エラーのあいだは、補足の文（hint）を検証メッセージに置き換える。
  const setInvalid = (id, invalid) => {
    const field = document.getElementById(`${id}-field`);
    const input = document.getElementById(id);
    const error = document.getElementById(`${id}-error`);
    const hint = document.getElementById(`${id}-hint`);
    field.classList.toggle('fui-Field--error', invalid);
    input.setAttribute('aria-invalid', String(invalid));
    if (hint) hint.hidden = invalid;
    if (invalid) input.setAttribute('aria-describedby', error.id);
    else if (hint) input.setAttribute('aria-describedby', hint.id);
    else input.removeAttribute('aria-describedby');
    error.hidden = !invalid;
    return invalid;
  };

  // 状況の Badge（tint、角丸）。下書きは informative、審査中は既定の brand。
  const badge = (label, draft) => {
    const box = document.createElement('span');
    box.className = draft ? 'fui-Badge fui-Badge--tint fui-Badge--rounded fui-Badge--informative' : 'fui-Badge fui-Badge--tint fui-Badge--rounded';
    box.textContent = label;
    return box;
  };

  const TONES = { 承認済み: 'success', 差し戻し: 'danger', 下書き: 'informative' };
  const statusTag = (label) => {
    const box = badge(label, false);
    if (TONES[label]) box.classList.add(`fui-Badge--${TONES[label]}`);
    return box;
  };
  // 集計の表に足す行とセルのクラス。
  const cells = { row: 'fui-TableRow', cell: 'fui-TableCell', num: 'fj-num' };

  // 金額は全角の数字、桁区切り、「円」も受け付ける（１２，８００円 → 12800）。
  const amountText = () => document.getElementById('amount').value.normalize('NFKC').replace(/[,円\s]/g, '');

  const addRow = (draft) => {
    const subject = document.getElementById('subject').value.trim();
    const amount = Number(amountText());
    const kind = document.getElementById('kind').value;
    const today = new Date();
    const values = [`A-${next}`, subject, kind, '自分', `${amount.toLocaleString('ja-JP')}円`, `${today.getMonth() + 1}月${today.getDate()}日`];
    const head = rows.closest('table').tHead.rows[0];
    const labels = Array.from(head.cells).map((cell) => cell.textContent.trim());
    const row = document.createElement('tr');
    row.className = 'fui-TableRow';
    values.forEach((value, i) => {
      const cell = document.createElement('td');
      cell.textContent = value;
      cell.setAttribute('data-label', labels[i]);
      cell.className = i === 4 ? 'fui-TableCell fj-num' : 'fui-TableCell';
      row.append(cell);
    });
    const state = document.createElement('td');
    state.className = 'fui-TableCell';
    state.setAttribute('data-label', labels[6]);
    state.append(badge(draft ? '下書き' : '審査中', draft));
    row.append(state);
    rows.prepend(row);
    next += 1;
    return values[0];
  };

  const submit = (draft) => {
    const subject = document.getElementById('subject').value.trim();
    const badSubject = setInvalid('subject', subject === '');
    const badAmount = setInvalid('amount', !/^\d+$/.test(amountText()));
    if (badSubject || badAmount) {
      document.getElementById(badSubject ? 'subject' : 'amount').focus();
      return;
    }
    const id = addRow(draft);
    announce(
      notice,
      draft ? '下書きを保存しました' : '申請しました',
      draft ? `${id} は下書きです。申請するまで承認者には届きません。` : `${id} を承認者に送りました。結果はこの一覧の「状況」に出ます。`,
    );
    form.reset();
    search.value = '';
    filter();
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
