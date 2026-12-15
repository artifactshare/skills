// Behaviour of the request management screens. No network calls; filtering the list and adding requests happen on the page only.
(() => {
  const rows = document.getElementById('rows');
  const search = document.getElementById('search');
  const count = document.getElementById('list-count');
  const form = document.getElementById('form');
  const notice = document.getElementById('notice');
  let next = 1024;

  const empty = document.getElementById('list-empty');
  const region = rows.closest('.fj-table') ?? rows.closest('table');

  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  // Show the count; when nothing matches, show search tips and a clear button instead of the table.
  const showCount = () => {
    const visible = Array.from(rows.rows).filter((row) => !row.hidden).length;
    count.textContent = `Showing ${plural(visible, 'request')}`;
    region.hidden = visible === 0;
    empty.hidden = visible !== 0;
  };

  // Treat full-width characters (typed with a Japanese IME) the same as half-width ones.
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

  // Fluent Field validation: fui-Field--error on the Field, aria-invalid on the input, and the validation message.
  // While the error shows, the validation message replaces the hint.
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

  // Status Badge (tint, rounded). Drafts are informative; in review uses the default brand color.
  const badge = (label, draft) => {
    const box = document.createElement('span');
    box.className = draft ? 'fui-Badge fui-Badge--tint fui-Badge--rounded fui-Badge--informative' : 'fui-Badge fui-Badge--tint fui-Badge--rounded';
    box.textContent = label;
    return box;
  };

  const TONES = { Approved: 'success', Returned: 'danger', Draft: 'informative' };
  const statusTag = (label) => {
    const box = badge(label, false);
    if (TONES[label]) box.classList.add(`fui-Badge--${TONES[label]}`);
    return box;
  };
  // Classes for rows and cells added to the report tables.
  const cells = { row: 'fui-TableRow', cell: 'fui-TableCell', num: 'fj-num' };

  // Accept full-width digits, thousands separators and a yen sign (e.g. a full-width "¥12,800" becomes 12800).
  const amountText = () => document.getElementById('amount').value.normalize('NFKC').replace(/[,¥￥\s]|yen/gi, '');

  const yen = (n) => `¥${n.toLocaleString('en-US')}`;

  const addRow = (draft) => {
    const subject = document.getElementById('subject').value.trim();
    const amount = Number(amountText());
    const kind = document.getElementById('kind').value;
    const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const values = [`A-${next}`, subject, kind, 'Me', yen(amount), today];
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
    state.append(badge(draft ? 'Draft' : 'In review', draft));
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
      draft ? 'Draft saved' : 'Request submitted',
      draft ? `${id} is a draft. Your approver will not see it until you submit it.` : `${id} was sent to your approver. The result will appear under Status in this list.`,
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


  // The bundled runtime switches screens (menu, breadcrumb, link buttons) by the URL hash.
  // On a screen change, hide notices from the previous screen, keeping only one raised just before the move.
  const notices = ['notice', 'approve-notice', 'settings-notice'].map((id) => document.getElementById(id));
  let keep = null;
  const announce = (box, title, text) => {
    document.getElementById(`${box.id}-title`).textContent = title;
    document.getElementById(`${box.id}-text`).textContent = text;
    box.hidden = false;
    box.tabIndex = -1;
    keep = box;
  };

  // Update the Status cell in the request list.
  const setStatus = (row, label) => {
    const cell = row.cells[row.cells.length - 1];
    cell.replaceChildren(statusTag(label));
  };

  // Awaiting approval: approving or returning removes the row and updates its status in the request list.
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
    document.getElementById('approve-count').textContent = plural(left, 'request');
    approveTable.hidden = left === 0;
    document.getElementById('approve-empty').hidden = left !== 0;
    const listed = Array.from(rows.rows).find((r) => r.cells[0].textContent.trim() === id);
    if (listed) setStatus(listed, approved ? 'Approved' : 'Returned');
    const box = document.getElementById('approve-notice');
    announce(box, approved ? 'Approved' : 'Returned', `The requester has been notified about ${id}.`);
    box.focus();
  });

  // Reports: recount the request list by type and by status, excluding drafts.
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
      .filter((item) => item.state !== 'Draft');
    const group = (keys, pick) =>
      keys.map((key) => {
        const hit = items.filter((item) => pick(item) === key);
        return [key, String(hit.length), yen(hit.reduce((sum, item) => sum + item.amount, 0))];
      });
    const total = ['Total', String(items.length), yen(items.reduce((sum, item) => sum + item.amount, 0))];
    fillReport(document.getElementById('report-kind-rows'), [...group(['Expense', 'Travel', 'Equipment', 'Approval request'], (item) => item.kind), total]);
    fillReport(document.getElementById('report-state-rows'), group(['In review', 'Approved', 'Returned'], (item) => item.state));
  };

  document.addEventListener('cj-screen', () => {
    notices.forEach((box) => {
      if (box !== keep) box.hidden = true;
    });
    keep = null;
    updateReports();
  });

  // Settings: saving shows a notice right away.
  document.getElementById('settings-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const box = document.getElementById('settings-notice');
    announce(box, 'Settings saved', `New requests will go to ${document.getElementById('approver').value}.`);
    box.focus();
  });
})();
