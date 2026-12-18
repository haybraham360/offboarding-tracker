// App state and every user action. Rendering lives in cards.js and dashboard.js.

const FORM_FIELDS = ['name', 'department', 'exitType', 'lastWorkingDay'];
const REOPEN_QUESTION = 'This case is closed. Reopen it?';

let employees = [];

// A failed save must be visible: HR would otherwise lose work on the next refresh.
function persist() {
  try {
    saveEmployees(employees);
  } catch (error) {
    showMessage('Your changes could not be saved. Browser storage may be full or turned off.');
  }
}

function renderAll() {
  const visible = filterEmployees(employees, readFilters());
  byId('employee-list').replaceChildren(...visible.map(renderEmployeeCard));
  renderDashboard(employees);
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

// ----- Add employee -----

function readFormValues() {
  return {
    name: byId('name').value.trim(),
    department: byId('department').value,
    exitType: byId('exitType').value,
    lastWorkingDay: byId('lastWorkingDay').value,
  };
}

function validateEmployee(values) {
  const errors = {};
  if (values.name === '') errors.name = "Enter the employee's name.";
  if (!DEPARTMENTS.includes(values.department)) errors.department = 'Choose a department.';
  if (!EXIT_TYPES.includes(values.exitType)) errors.exitType = 'Choose an exit type.';
  if (!DATE_PATTERN.test(values.lastWorkingDay)) errors.lastWorkingDay = 'Choose the last working day.';
  return errors;
}

function setFieldError(field, message) {
  byId(`${field}-error`).textContent = message;
  byId(field).setAttribute('aria-invalid', message ? 'true' : 'false');
}

function createEmployee(values) {
  const now = new Date().toISOString();
  const clearances = {};
  CLEARANCE_ITEMS.forEach((item) => {
    clearances[item.key] = false;
  });
  return {
    id: generateId(),
    ...values,
    clearances,
    finalPay: { amount: null, payDate: '', managementNote: '', paid: false },
    createdAt: now,
    updatedAt: now,
  };
}

function handleAddEmployee(event) {
  event.preventDefault();
  const values = readFormValues();
  const errors = validateEmployee(values);
  FORM_FIELDS.forEach((field) => setFieldError(field, errors[field] || ''));

  const firstInvalid = FORM_FIELDS.find((field) => errors[field]);
  if (firstInvalid) {
    byId(firstInvalid).focus();
    return;
  }

  employees.unshift(createEmployee(values));
  persist();
  renderAll();
  event.target.reset();
  byId('name').focus();
}

// Clears a field's error as soon as HR starts fixing it.
function handleFieldInput(event) {
  if (FORM_FIELDS.includes(event.target.id)) setFieldError(event.target.id, '');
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
    renderAll();
    return;
  }
  Object.assign(employee.finalPay, values);
  saveAndRender(employee);
}

function handleMarkPaid(event) {
  const button = event.target.closest('button[data-action="mark-paid"]');
  if (!button) return;
  const employee = findEmployee(button.dataset.employeeId);
  if (!employee || computeStatus(employee) !== STATUS.READY || !hasFinalPayDetails(employee)) return;

  employee.finalPay.paid = true;
  saveAndRender(employee);
}

// ----- Filters -----

function handleClearFilters() {
  clearFilters();
  renderAll();
  byId('status-filter').focus();
}

function init() {
  const loaded = loadEmployees();
  employees = loaded.employees;
  if (loaded.warning) showMessage(loaded.warning);

  fillSelect(byId('department'), DEPARTMENTS, 'Choose a department');
  fillSelect(byId('exitType'), EXIT_TYPES, 'Choose an exit type');
  fillFilterOptions();

  const form = byId('employee-form');
  form.addEventListener('submit', handleAddEmployee);
  form.addEventListener('input', handleFieldInput);

  const list = byId('employee-list');
  list.addEventListener('change', handleClearanceChange);
  list.addEventListener('submit', handleFinalPaySubmit);
  list.addEventListener('click', handleMarkPaid);

  byId('status-filter').addEventListener('change', renderAll);
  byId('department-filter').addEventListener('change', renderAll);
  byId('clear-filters').addEventListener('click', handleClearFilters);
  renderAll();
}

init();
