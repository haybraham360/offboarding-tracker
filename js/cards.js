// Builds one employee card. Display only: every change is handled in app.js.

const FINAL_PAY_NOTICE = 'Final pay will be paid when salaries are paid, except where stated otherwise by Management.';

function statusClassName(status) {
  return `badge badge-${status.toLowerCase().replace(/\s+/g, '-')}`;
}

function renderCardHeader(employee) {
  const status = computeStatus(employee);
  const header = makeElement('div', 'card-header');
  header.append(
    makeElement('h3', 'card-name', employee.name || 'Unnamed employee'),
    makeElement('span', statusClassName(status), status),
  );
  return header;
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

function renderChecklist(employee) {
  const checklist = makeElement('fieldset', 'checklist');
  const grid = makeElement('div', 'checklist-grid');
  CLEARANCE_ITEMS.forEach((item) => grid.append(renderClearanceToggle(employee, item)));
  checklist.append(makeElement('legend', '', 'Clearance checklist'), grid);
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

function renderFinalPayForm(employee) {
  const form = makeElement('form', 'final-pay-form');
  form.dataset.employeeId = employee.id;
  form.noValidate = true;

  const amount = document.createElement('input');
  amount.type = 'text';
  amount.inputMode = 'decimal';
  amount.placeholder = 'e.g. 1,500,000';
  amount.value = formatAmountForInput(employee.finalPay.amount);

  const payDate = document.createElement('input');
  payDate.type = 'date';
  payDate.value = employee.finalPay.payDate;

  const note = document.createElement('textarea');
  note.rows = 2;
  note.value = employee.finalPay.managementNote;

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
  const button = makeElement('button', 'button-primary', 'Mark final pay as paid');
  button.type = 'button';
  button.dataset.action = 'mark-paid';
  button.dataset.employeeId = employee.id;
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

function renderFinalPay(employee) {
  const section = makeElement('section', 'final-pay');
  section.append(
    makeElement('h4', '', 'Final pay'),
    renderDetailList([
      ['Amount', formatMoney(employee.finalPay.amount)],
      ['Pay date', formatDate(employee.finalPay.payDate)],
    ]),
    renderFinalPayForm(employee),
    renderMarkPaid(employee),
    renderNotice(employee),
  );
  return section;
}

function renderEmployeeCard(employee) {
  const card = makeElement('li', 'card');
  card.append(renderCardHeader(employee), renderEmployeeDetails(employee), renderChecklist(employee), renderFinalPay(employee));
  return card;
}
