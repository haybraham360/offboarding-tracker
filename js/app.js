const FORM_FIELDS = ['name', 'department', 'exitType', 'lastWorkingDay'];
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const dateFormatter = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

let employees = [];

function byId(id) {
  return document.getElementById(id);
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function showMessage(text) {
  const banner = byId('app-message');
  banner.textContent = text;
  banner.hidden = false;
}

// A failed save must be visible: HR would otherwise lose work on the next refresh.
function persist() {
  try {
    saveEmployees(employees);
  } catch (error) {
    showMessage('Your changes could not be saved. Browser storage may be full or turned off.');
  }
}

// Builds the date from its parts so the display can't shift a day by timezone.
function formatDate(isoDate) {
  if (!DATE_PATTERN.test(isoDate)) return 'Not set';
  const [year, month, day] = isoDate.split('-').map(Number);
  return dateFormatter.format(new Date(year, month - 1, day));
}

function fillSelect(select, options, placeholder) {
  select.append(new Option(placeholder, ''), ...options.map((option) => new Option(option, option)));
}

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

function showFieldErrors(errors) {
  FORM_FIELDS.forEach((field) => setFieldError(field, errors[field] || ''));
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
  showFieldErrors(errors);

  const firstInvalid = FORM_FIELDS.find((field) => errors[field]);
  if (firstInvalid) {
    byId(firstInvalid).focus();
    return;
  }

  employees.unshift(createEmployee(values));
  persist();
  renderEmployeeList();
  event.target.reset();
  byId('name').focus();
}

// Clears a field's error as soon as HR starts fixing it.
function handleFieldInput(event) {
  if (FORM_FIELDS.includes(event.target.id)) setFieldError(event.target.id, '');
}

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

function renderDetails(employee) {
  const details = makeElement('dl', 'card-details');
  const rows = [
    ['Department', employee.department || 'Not set'],
    ['Exit type', employee.exitType || 'Not set'],
    ['Last working day', formatDate(employee.lastWorkingDay)],
  ];
  rows.forEach(([label, value]) => {
    const row = makeElement('div', 'detail');
    row.append(makeElement('dt', '', label), makeElement('dd', '', value));
    details.append(row);
  });
  return details;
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

function renderEmployeeCard(employee) {
  const card = makeElement('li', 'card');
  card.append(renderCardHeader(employee), renderDetails(employee), renderChecklist(employee));
  return card;
}

function renderEmployeeList() {
  byId('employee-list').replaceChildren(...employees.map(renderEmployeeCard));
  byId('empty-message').hidden = employees.length > 0;
}

// Re-rendering replaces the checkbox, so put keyboard focus back where the user was.
function refocusClearance(employeeId, clearanceKey) {
  const selector = `input[data-employee-id="${CSS.escape(employeeId)}"][data-clearance="${clearanceKey}"]`;
  const checkbox = document.querySelector(selector);
  if (checkbox) checkbox.focus();
}

function handleClearanceChange(event) {
  const checkbox = event.target;
  if (!checkbox.matches('input[data-clearance]')) return;
  const employee = employees.find((candidate) => candidate.id === checkbox.dataset.employeeId);
  if (!employee) return;

  employee.clearances[checkbox.dataset.clearance] = checkbox.checked;
  employee.updatedAt = new Date().toISOString();
  persist();
  renderEmployeeList();
  refocusClearance(employee.id, checkbox.dataset.clearance);
}

function init() {
  const loaded = loadEmployees();
  employees = loaded.employees;
  if (loaded.warning) showMessage(loaded.warning);

  fillSelect(byId('department'), DEPARTMENTS, 'Choose a department');
  fillSelect(byId('exitType'), EXIT_TYPES, 'Choose an exit type');

  const form = byId('employee-form');
  form.addEventListener('submit', handleAddEmployee);
  form.addEventListener('input', handleFieldInput);
  byId('employee-list').addEventListener('change', handleClearanceChange);
  renderEmployeeList();
}

init();
