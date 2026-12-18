// Rules for creating and editing an employee record. Pure, so it is unit-tested in Node.

const employeeDeps = typeof module !== 'undefined'
  ? { ...require('./config.js'), ...require('./storage.js') }
  : { DEPARTMENTS, EXIT_TYPES, CLEARANCE_ITEMS, DATE_PATTERN, generateId };

// Returns { field: message } for every problem; an empty object means valid.
function validateEmployee(values) {
  const errors = {};
  if (values.name === '') errors.name = "Enter the employee's name.";
  if (!employeeDeps.DEPARTMENTS.includes(values.department)) errors.department = 'Choose a department.';
  if (!employeeDeps.EXIT_TYPES.includes(values.exitType)) errors.exitType = 'Choose an exit type.';
  if (!employeeDeps.DATE_PATTERN.test(values.lastWorkingDay)) errors.lastWorkingDay = 'Choose the last working day.';
  return errors;
}

function createEmployee(values, now = new Date().toISOString()) {
  const clearances = {};
  employeeDeps.CLEARANCE_ITEMS.forEach((item) => {
    clearances[item.key] = false;
  });
  return {
    id: employeeDeps.generateId(),
    name: values.name,
    department: values.department,
    exitType: values.exitType,
    lastWorkingDay: values.lastWorkingDay,
    clearances,
    finalPay: { amount: null, payDate: '', managementNote: '', paid: false },
    createdAt: now,
    updatedAt: now,
  };
}

// Edit changes ONLY the four form fields (spec B2). Clearances and final pay are carried
// over untouched, and fields are picked by name so nothing else in `values` can leak in.
function applyEmployeeEdit(employee, values, now = new Date().toISOString()) {
  return {
    ...employee,
    name: values.name,
    department: values.department,
    exitType: values.exitType,
    lastWorkingDay: values.lastWorkingDay,
    updatedAt: now,
  };
}

if (typeof module !== 'undefined') {
  module.exports = { validateEmployee, createEmployee, applyEmployeeEdit };
}
