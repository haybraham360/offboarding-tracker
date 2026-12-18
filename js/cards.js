// Builds one employee card. Display only: every change is handled in app.js.

const FINAL_PAY_NOTICE = 'Final pay will be paid when salaries are paid, except where stated otherwise by Management.';

function renderCardHeader(employee, status) {
  const badges = makeElement('div', 'badges');
  badges.append(makeElement('span', `badge badge-${statusSlug(status)}`, status));
  if (isOverdue(employee, todayLocal())) badges.append(makeElement('span', 'badge badge-overdue', 'Overdue'));

  const avatar = makeElement('span', 'avatar', initialsOf(employee.name));
  avatar.setAttribute('aria-hidden', 'true');
  const header = makeElement('div', 'card-header');
  header.append(avatar, makeElement('h3', 'card-name', employee.name || 'Unnamed employee'), badges);
  return header;
}

// The visible text stays short; the aria-label names the employee for screen readers.
function makeActionButton(employee, action, text, className) {
  const button = makeElement('button', className, text);
  button.type = 'button';
  button.dataset.action = action;
  button.dataset.employeeId = employee.id;
  button.setAttribute('aria-label', `${text} ${employee.name || 'employee'}`);
  return button;
}

function renderDetailList(rows) {
  const list = makeElement('dl', 'card-details');
  rows.forEach(([label, value]) => {
    const row = makeElement('div', 'detail');
    row.append(makeElement('dt', '', label), makeElement('dd', '', value));
    list.append(row);
  });
  return list;
}

function renderEmployeeDetails(employee) {
  return renderDetailList([
    ['Department', employee.department || 'Not entered'],
    ['Exit type', employee.exitType || 'Not entered'],
    ['Last working day', formatDate(employee.lastWorkingDay)],
  ]);
}

function renderClearanceToggle(employee, item) {
  const done = employee.clearances[item.key];
  const toggle = makeElement('label', done ? 'toggle toggle-done' : 'toggle toggle-pending');
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = done;
  checkbox.dataset.employeeId = employee.id;
  checkbox.dataset.clearance = item.key;
  toggle.append(checkbox, makeElement('span', 'toggle-label', item.label), makeElement('span', 'toggle-state', done ? 'Done' : 'Pending'));
  return toggle;
}

// One segment per clearance, in checklist order, so HR sees WHICH are missing, not just how many.
function renderProgress(employee) {
  const progress = makeElement('div', 'progress');
  const bar = makeElement('div', 'progress-bar');
  bar.setAttribute('aria-hidden', 'true');
  CLEARANCE_ITEMS.forEach((item) => {
    bar.append(makeElement('span', employee.clearances[item.key] ? 'segment segment-done' : 'segment'));
  });
  progress.append(makeElement('p', 'progress-text', `${countCleared(employee)} of ${CLEARANCE_ITEMS.length} done`), bar);
  return progress;
}

function renderChecklist(employee) {
  const checklist = makeElement('fieldset', 'checklist');
  const grid = makeElement('div', 'checklist-grid');
  CLEARANCE_ITEMS.forEach((item) => grid.append(renderClearanceToggle(employee, item)));
  checklist.append(makeElement('legend', '', 'Clearance checklist'), renderProgress(employee), grid);
  return checklist;
}

function renderPayField(employee, name, labelText, control) {
  const field = makeElement('div', 'field');
  const label = makeElement('label', '', labelText);
  control.id = `${name}-${employee.id}`;
  control.name = name;
  label.htmlFor = control.id;
  field.append(label, control);
  return field;
}

// `draft` is unsaved typing for this card, if any; it wins over the saved values.
function renderFinalPayForm(employee, draft) {
  const form = makeElement('form', 'final-pay-form');
  form.dataset.employeeId = employee.id;
  form.noValidate = true;

  const amount = document.createElement('input');
  amount.type = 'text';
  amount.inputMode = 'decimal';
  amount.placeholder = 'e.g. 1,500,000';
  amount.value = draft ? draft.amount : formatAmountForInput(employee.finalPay.amount);

  const payDate = document.createElement('input');
  payDate.type = 'date';
  payDate.value = draft ? draft.payDate : employee.finalPay.payDate;

  const note = document.createElement('textarea');
  note.rows = 2;
  note.value = draft ? draft.managementNote : employee.finalPay.managementNote;

  form.append(
    renderPayField(employee, 'amount', 'Final pay (NGN)', amount),
    renderPayField(employee, 'payDate', 'Pay date', payDate),
    renderPayField(employee, 'managementNote', 'Management note (optional)', note),
    makeElement('p', 'field-error final-pay-error'),
    makeElement('button', 'button-secondary', 'Save final pay'),
  );
  return form;
}

function paidHint(employee, status) {
  if (status !== STATUS.READY) return 'Complete all 6 clearances first.';
  if (!hasFinalPayDetails(employee)) return 'Enter and save the amount and pay date first.';
  return '';
}

function renderMarkPaid(employee) {
  const status = computeStatus(employee);
  if (status === STATUS.CLOSED) return makeElement('p', 'paid-message', 'Final pay has been marked as paid. This case is closed.');

  const wrapper = makeElement('div', 'mark-paid');
  const button = makeActionButton(employee, 'mark-paid', 'Mark final pay as paid', 'button-primary');
  const hint = paidHint(employee, status);
  button.disabled = hint !== '';
  wrapper.append(button);
  if (hint) wrapper.append(makeElement('p', 'hint', hint));
  return wrapper;
}

function renderNotice(employee) {
  const notice = makeElement('div', 'notice');
  notice.append(makeElement('p', 'notice-text', FINAL_PAY_NOTICE));
  if (employee.finalPay.managementNote) {
    const note = makeElement('p', 'management-note');
    note.append(makeElement('strong', '', 'Management note: '), document.createTextNode(employee.finalPay.managementNote));
    notice.append(note);
  }
  return notice;
}

// The inputs stay folded away unless they're HR's next job: all 6 clearances done and
// nothing saved yet. They also stay open while HR has unsaved typing in them.
function renderPayEditor(employee, draft) {
  const { amount, payDate, managementNote } = employee.finalPay;
  const hasSaved = amount !== null || payDate !== '' || managementNote !== '';
  const isNextStep = !hasSaved && computeStatus(employee) === STATUS.READY;
  const editor = makeElement('details', 'pay-editor');
  editor.open = isNextStep || Boolean(draft);
  editor.append(makeElement('summary', '', hasSaved ? 'Change final pay' : 'Enter final pay'), renderFinalPayForm(employee, draft));
  return editor;
}

function renderFinalPay(employee, draft) {
  const section = makeElement('section', 'final-pay');
  section.append(
    makeElement('h4', '', 'Final pay'),
    renderDetailList([
      ['Amount', formatMoney(employee.finalPay.amount)],
      ['Pay date', formatDate(employee.finalPay.payDate)],
    ]),
    renderPayEditor(employee, draft),
    renderMarkPaid(employee),
    renderNotice(employee),
  );
  return section;
}

function renderCardActions(employee) {
  const actions = makeElement('div', 'card-actions');
  actions.append(
    makeActionButton(employee, 'edit', 'Edit', 'button-secondary'),
    makeActionButton(employee, 'delete', 'Delete', 'button-danger'),
  );
  return actions;
}

function renderEmployeeCard(employee, draft) {
  const status = computeStatus(employee);
  const card = makeElement('li', `card card-${statusSlug(status)}`);
  card.append(
    renderCardHeader(employee, status),
    renderEmployeeDetails(employee),
    renderChecklist(employee),
    renderFinalPay(employee, draft),
    renderCardActions(employee),
  );
  return card;
}
