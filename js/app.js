// App state and every user action. Rendering lives in cards.js, dashboard.js and form.js.

const REOPEN_QUESTION = 'This case is closed. Reopen it?';

let employees = [];
let editingId = null;

// Unsaved typing in each card's final pay fields, by employee id. Every change redraws all
// cards from saved data, so without this, ticking a clearance on one card (or typing in the
// search box) would wipe what HR had typed but not yet saved on another card.
const payDrafts = new Map();

// A failed save must be visible: HR would otherwise lose work on the next refresh.
function persist() {
  try {
    saveEmployees(employees);
  } catch (error) {
    showMessage('Your changes could not be saved. Browser storage may be full or turned off.');
  }
}

function renderAll() {
  const filters = readFilters();
  const visible = filterEmployees(employees, filters);
  byId('employee-list').replaceChildren(...visible.map((employee) => renderEmployeeCard(employee, payDrafts.get(employee.id))));
  renderDashboard(employees);
  renderStatusStrip(employees, filters.status);
  renderListSummary(visible.length, employees.length);
}

function saveAndRender(employee) {
  employee.updatedAt = new Date().toISOString();
  persist();
  renderAll();
}

function findEmployee(id) {
  return employees.find((employee) => employee.id === id);
}

// Returns true if the change may go ahead. Reopening a closed case un-pays it (spec F3).
function confirmReopenIfClosed(employee) {
  if (computeStatus(employee) !== STATUS.CLOSED) return true;
  if (!window.confirm(REOPEN_QUESTION)) return false;
  employee.finalPay.paid = false;
  return true;
}

// ----- Add and edit -----

function stopEditing() {
  editingId = null;
  resetEmployeeForm();
}

function startEditing(employee) {
  stopEditing();
  editingId = employee.id;
  fillEmployeeForm(employee);
  setEmployeeFormMode(true);
  byId('employee-form').scrollIntoView({ block: 'start' });
  byId('name').focus({ preventScroll: true });
}

function handleEmployeeFormSubmit(event) {
  event.preventDefault();
  const values = readEmployeeForm();
  const firstInvalid = showEmployeeFormErrors(validateEmployee(values));
  if (firstInvalid) {
    byId(firstInvalid).focus();
    return;
  }

  if (editingId) {
    employees = employees.map((employee) => (employee.id === editingId ? applyEmployeeEdit(employee, values) : employee));
  } else {
    employees.unshift(createEmployee(values));
  }
  persist();
  stopEditing();
  renderAll();
  byId('name').focus();
}

// Clears a field's error as soon as HR starts fixing it.
function handleFieldInput(event) {
  if (EMPLOYEE_FORM_FIELDS.includes(event.target.id)) setFieldError(event.target.id, '');
}

// ----- Clearances -----

// Re-rendering replaces the checkbox, so put keyboard focus back where the user was.
function refocusClearance(employeeId, clearanceKey) {
  const selector = `input[data-employee-id="${CSS.escape(employeeId)}"][data-clearance="${clearanceKey}"]`;
  const checkbox = document.querySelector(selector);
  if (checkbox) checkbox.focus();
}

function handleClearanceChange(event) {
  const checkbox = event.target;
  if (!checkbox.matches('input[data-clearance]')) return;
  const employee = findEmployee(checkbox.dataset.employeeId);
  if (!employee) return;

  if (!checkbox.checked && !confirmReopenIfClosed(employee)) {
    checkbox.checked = true;
    return;
  }
  employee.clearances[checkbox.dataset.clearance] = checkbox.checked;
  saveAndRender(employee);
  refocusClearance(employee.id, checkbox.dataset.clearance);
}

// ----- Final pay -----

function handleFinalPayInput(event) {
  const form = event.target.closest('form.final-pay-form');
  if (!form) return;
  payDrafts.set(form.dataset.employeeId, {
    amount: form.elements.amount.value,
    payDate: form.elements.payDate.value,
    managementNote: form.elements.managementNote.value,
  });
}

function readFinalPayForm(form) {
  return {
    amount: parseAmount(form.elements.amount.value),
    payDate: form.elements.payDate.value,
    managementNote: form.elements.managementNote.value.trim(),
  };
}

function validateFinalPay(values) {
  if (Number.isNaN(values.amount)) return 'Enter the amount as a number of 0 or more, for example 1,500,000.';
  if (values.payDate !== '' && !DATE_PATTERN.test(values.payDate)) return 'Choose a valid pay date.';
  return '';
}

function handleFinalPaySubmit(event) {
  const form = event.target;
  if (!form.matches('form.final-pay-form')) return;
  event.preventDefault();
  const employee = findEmployee(form.dataset.employeeId);
  if (!employee) return;

  const values = readFinalPayForm(form);
  const error = validateFinalPay(values);
  form.querySelector('.final-pay-error').textContent = error;
  if (error) return;

  // Only amount and pay date decide Closed; a note-only edit doesn't reopen the case.
  const payDetailsChanged = values.amount !== employee.finalPay.amount || values.payDate !== employee.finalPay.payDate;
  if (payDetailsChanged && !confirmReopenIfClosed(employee)) {
    payDrafts.delete(employee.id);
    renderAll();
    return;
  }
  payDrafts.delete(employee.id);
  Object.assign(employee.finalPay, values);
  saveAndRender(employee);
}

// ----- Card buttons -----

function markPaid(employee) {
  if (computeStatus(employee) !== STATUS.READY || !hasFinalPayDetails(employee)) return;
  employee.finalPay.paid = true;
  saveAndRender(employee);
}

function deleteEmployee(employee) {
  const name = employee.name || 'this employee';
  if (!window.confirm(`Delete ${name}? This cannot be undone.`)) return;
  employees = employees.filter((candidate) => candidate.id !== employee.id);
  payDrafts.delete(employee.id);
  if (editingId === employee.id) stopEditing();
  persist();
  renderAll();
}

const CARD_ACTIONS = { 'mark-paid': markPaid, edit: startEditing, delete: deleteEmployee };

function handleCardAction(event) {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const employee = findEmployee(button.dataset.employeeId);
  const action = CARD_ACTIONS[button.dataset.action];
  if (employee && action) action(employee);
}

// ----- Filters -----

// Pressing the active status again turns that filter off.
function handleStatusStripClick(event) {
  const button = event.target.closest('button[data-status]');
  if (!button) return;
  const select = byId('status-filter');
  select.value = select.value === button.dataset.status ? '' : button.dataset.status;
  renderAll();
}

function handleClearFilters() {
  clearFilters();
  renderAll();
  byId('search').focus();
}

function init() {
  const loaded = loadEmployees();
  employees = loaded.employees;
  if (loaded.warning) showMessage(loaded.warning);
  byId('today-date').textContent = formatDate(todayLocal());

  fillSelect(byId('department'), DEPARTMENTS, 'Choose a department');
  fillSelect(byId('exitType'), EXIT_TYPES, 'Choose an exit type');
  fillFilterOptions();

  const form = byId('employee-form');
  form.addEventListener('submit', handleEmployeeFormSubmit);
  form.addEventListener('input', handleFieldInput);
  byId('cancel-edit').addEventListener('click', stopEditing);

  const list = byId('employee-list');
  list.addEventListener('change', handleClearanceChange);
  list.addEventListener('input', handleFinalPayInput);
  list.addEventListener('submit', handleFinalPaySubmit);
  list.addEventListener('click', handleCardAction);

  byId('search').addEventListener('input', renderAll);
  byId('status-filter').addEventListener('change', renderAll);
  byId('department-filter').addEventListener('change', renderAll);
  byId('clear-filters').addEventListener('click', handleClearFilters);
  byId('status-strip').addEventListener('click', handleStatusStripClick);
  renderAll();
}

init();
