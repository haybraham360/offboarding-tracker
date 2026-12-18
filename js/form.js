// The employee form at the top of the page. One form with two modes: Add and Edit.

const EMPLOYEE_FORM_FIELDS = ['name', 'department', 'exitType', 'lastWorkingDay'];

function readEmployeeForm() {
  return {
    name: byId('name').value.trim(),
    department: byId('department').value,
    exitType: byId('exitType').value,
    lastWorkingDay: byId('lastWorkingDay').value,
  };
}

function setFieldError(field, message) {
  byId(`${field}-error`).textContent = message;
  byId(field).setAttribute('aria-invalid', message ? 'true' : 'false');
}

// Shows every message at once and returns the first invalid field, if any.
function showEmployeeFormErrors(errors) {
  EMPLOYEE_FORM_FIELDS.forEach((field) => setFieldError(field, errors[field] || ''));
  return EMPLOYEE_FORM_FIELDS.find((field) => errors[field]);
}

function fillEmployeeForm(employee) {
  EMPLOYEE_FORM_FIELDS.forEach((field) => {
    byId(field).value = employee[field];
  });
}

function setEmployeeFormMode(editing) {
  byId('form-title').textContent = editing ? 'Edit employee' : 'Add employee';
  byId('employee-submit').textContent = editing ? 'Save changes' : 'Add employee';
  byId('cancel-edit').hidden = !editing;
}

function resetEmployeeForm() {
  byId('employee-form').reset();
  showEmployeeFormErrors({});
  setEmployeeFormMode(false);
}
