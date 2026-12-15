// Behaviour for the requests screens. No network calls: it opens and closes the menu, filters the list and adds requests, all within the page.
(() => {
  const rows = document.getElementById('rows');
  const search = document.getElementById('search');
  const count = document.getElementById('list-count');
  const form = document.getElementById('form');
  const notice = document.getElementById('notice');
  let next = 1024;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  // Show the skip link only when it receives keyboard focus.
  const skip = document.getElementById('skip-link');
  skip.addEventListener('focus', () => {
    skip.style.transform = 'none';
  });
  skip.addEventListener('blur', () => {
    skip.style.transform = 'translateY(-200%)';
  });

  // DADS drawer: open the dialog as a modal; close it with the Close button, Esc, or a click on the backdrop.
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
    count.textContent = `Showing ${plural(visible, 'request')}`;
  };

  search.addEventListener('input', () => {
    const word = search.value.trim().toLowerCase();
    Array.from(rows.rows).forEach((row) => {
      row.hidden = word !== '' && !row.textContent.toLowerCase().includes(word);
    });
    showCount();
  });

  // DADS input errors: set aria-invalid on the field and show the error text (starting with *) below it.
  // Support text stays visible during the error and is announced together with the error text.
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

  const CHIPS = { 'In review': ['filled-1', 'blue'], Approved: ['filled-1', 'green'], Returned: ['filled-1', 'red'], Draft: ['outlined', 'gray'] };
  const statusTag = (label) => chip(label, ...CHIPS[label]);
  // Rows and cells added to the report tables carry the same role and data-num that bundle.mjs adds for the mobile card layout.
  const cells = { roles: true, numAttribute: 'data-num' };

  // New list rows carry the same role and data-label that bundle.mjs added to existing rows for the mobile card layout.
  const addRow = (status, style, color) => {
    const subject = document.getElementById('subject').value.trim();
    const amount = Number(document.getElementById('amount').value.replace(/[,¥\s]/g, ''));
    const kind = document.getElementById('kind').value;
    const today = new Date();
    const values = [`A-${next}`, subject, kind, 'Me', `¥${amount.toLocaleString('en-US')}`, `${MONTHS[today.getMonth()]} ${today.getDate()}`];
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
    const amount = document.getElementById('amount').value.replace(/[,¥\s]/g, '');
    const badSubject = setInvalid('subject', subject === '');
    const badAmount = setInvalid('amount', !/^\d+$/.test(amount));
    if (badSubject || badAmount) {
      document.getElementById(badSubject ? 'subject' : 'amount').focus();
      return;
    }
    const id = draft ? addRow('Draft', 'outlined', 'gray') : addRow('In review', 'filled-1', 'blue');
    announce(
      notice,
      draft ? 'Draft saved' : 'Request submitted',
      draft ? `${id} is a draft. Your approver will not see it until you submit it.` : `${id} has been sent to your approver. The result will appear under Status in this list.`,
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

  // Screen switching (menu, breadcrumb, link buttons) is handled by the bundled runtime through the URL hash.
  // When the screen changes, hide the previous screen's notices; keep only the one shown just before the move.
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

  // Awaiting approval: approving or returning a request removes its row and updates its status in the request list.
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

  // Settings: show a confirmation notice on save.
  document.getElementById('settings-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const box = document.getElementById('settings-notice');
    announce(box, 'Settings saved', `New requests will go to ${document.getElementById('approver').value}.`);
    box.focus();
  });
})();
