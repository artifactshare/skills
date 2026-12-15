// Behaviour for the requests screens. No network calls: filtering the list and adding requests happen in the page only.
(() => {
  const rows = document.getElementById('rows');
  const search = document.getElementById('search');
  const count = document.getElementById('list-count');
  const form = document.getElementById('form');
  const notice = document.getElementById('notice');
  let next = 1024;

  const showCount = () => {
    const visible = Array.from(rows.rows).filter((row) => !row.hidden).length;
    count.textContent = `Showing ${visible} ${visible === 1 ? 'request' : 'requests'}`;
  };

  search.addEventListener('input', () => {
    const word = search.value.trim().toLowerCase();
    Array.from(rows.rows).forEach((row) => {
      row.hidden = word !== '' && !row.textContent.toLowerCase().includes(word);
    });
    showCount();
  });

  // Carbon invalid state: data-invalid on the wrapper, cds--text-input--invalid on the input, plus the error text and warning icon.
  // While invalid, the helper text is replaced by the error text, as in Carbon.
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

  const COLORS = { 'In review': 'blue', Approved: 'green', Returned: 'red', Draft: 'gray' };
  const statusTag = (label) => tag(label, COLORS[label]);
  // Classes for the rows and cells added to the report tables.
  const cells = { num: 'cj-num' };

  const addRow = (status, color) => {
    const subject = document.getElementById('subject').value.trim();
    const amount = Number(document.getElementById('amount').value.replace(/[,¥\s]/g, ''));
    const kind = document.getElementById('kind').value;
    const today = new Date();
    const values = [`A-${next}`, subject, kind, 'Me', `¥${amount.toLocaleString('en-US')}`, today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })];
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
    const amount = document.getElementById('amount').value.replace(/[,¥\s]/g, '');
    const badSubject = setInvalid('subject', subject === '');
    const badAmount = setInvalid('amount', !/^\d+$/.test(amount));
    if (badSubject || badAmount) {
      document.getElementById(badSubject ? 'subject' : 'amount').focus();
      return;
    }
    const id = draft ? addRow('Draft', 'gray') : addRow('In review', 'blue');
    announce(
      notice,
      draft ? 'Draft saved' : 'Request submitted',
      draft ? `${id} is a draft. Your approver won't see it until you submit it.` : `${id} was sent to your approver. The decision will appear under Status in this list.`,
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



  // Screen switching (menu, breadcrumb, link buttons) is handled by the bundled runtime script via the URL hash.
  // On each screen change, hide the previous screen's notifications, except one raised just before the change.
  const notices = ['notice', 'approve-notice', 'settings-notice'].map((id) => document.getElementById(id));
  let keep = null;
  const announce = (box, title, text) => {
    document.getElementById(`${box.id}-title`).textContent = title;
    document.getElementById(`${box.id}-text`).textContent = text;
    box.hidden = false;
    box.tabIndex = -1;
    keep = box;
  };

  // Update the Status cell in the list.
  const setStatus = (row, label) => {
    const cell = row.cells[row.cells.length - 1];
    cell.replaceChildren(statusTag(label));
  };

  // Awaiting approval: approving or returning removes the row and updates the status in the request list.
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
    document.getElementById('approve-count').textContent = `${left} ${left === 1 ? 'request' : 'requests'}`;
    approveTable.hidden = left === 0;
    document.getElementById('approve-empty').hidden = left !== 0;
    const listed = Array.from(rows.rows).find((r) => r.cells[0].textContent.trim() === id);
    if (listed) setStatus(listed, approved ? 'Approved' : 'Returned');
    const box = document.getElementById('approve-notice');
    announce(box, approved ? 'Approved' : 'Returned', `The requester has been notified of the decision on ${id}.`);
    box.focus();
  });

  // Reports: recount the request list by type and by status, excluding drafts.
  const yen = (n) => `¥${n.toLocaleString('en-US')}`;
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
    fillReport(document.getElementById('report-kind-rows'), [...group(['Expense claim', 'Business trip', 'Equipment', 'Approval request'], (item) => item.kind), total]);
    fillReport(document.getElementById('report-state-rows'), group(['In review', 'Approved', 'Returned'], (item) => item.state));
  };

  document.addEventListener('cj-screen', () => {
    notices.forEach((box) => {
      if (box !== keep) box.hidden = true;
    });
    keep = null;
    updateReports();
  });

  // Settings: show a notification as soon as the form is saved.
  document.getElementById('settings-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const box = document.getElementById('settings-notice');
    announce(box, 'Settings saved', `New requests will go to ${document.getElementById('approver').value}.`);
    box.focus();
  });
})();
