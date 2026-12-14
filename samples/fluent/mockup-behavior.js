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

  document.getElementById('to-new').addEventListener('click', () => document.getElementById('tab-new').click());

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
    document.getElementById('notice-title').textContent = draft ? '下書きを保存しました' : '申請しました';
    document.getElementById('notice-text').textContent = draft
      ? `${id} は下書きです。申請するまで承認者には届きません。`
      : `${id} を承認者に送りました。結果はこの一覧の「状況」に出ます。`;
    notice.hidden = false;
    form.reset();
    search.value = '';
    filter();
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
