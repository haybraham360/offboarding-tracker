// In the browser, classic scripts share one global scope, so config.js's constants are
// already visible here. Node needs a require. Reading them through one object avoids
// redeclaring STATUS etc. as top-level consts, which would throw in the browser.
const statusConfig = typeof module !== 'undefined'
  ? require('./config.js')
  : { CLEARANCE_ITEMS, STATUS };

function countCleared(employee) {
  return statusConfig.CLEARANCE_ITEMS.filter((item) => employee.clearances[item.key] === true).length;
}

function isFullyCleared(employee) {
  return countCleared(employee) === statusConfig.CLEARANCE_ITEMS.length;
}

// 0 is a valid amount, so "entered" means "is a number", not "is truthy".
function hasFinalPayDetails(employee) {
  return typeof employee.finalPay.amount === 'number' && employee.finalPay.payDate !== '';
}

function computeStatus(employee) {
  const { STATUS } = statusConfig;
  if (countCleared(employee) === 0) return STATUS.NOT_STARTED;
  if (!isFullyCleared(employee)) return STATUS.IN_PROGRESS;
  if (hasFinalPayDetails(employee) && employee.finalPay.paid === true) return STATUS.CLOSED;
  return STATUS.READY;
}

// 'YYYY-MM-DD' strings compare correctly as plain strings, so no Date parsing is needed.
function isOverdue(employee, today) {
  if (employee.lastWorkingDay === '') return false;
  return employee.lastWorkingDay < today && computeStatus(employee) !== statusConfig.STATUS.CLOSED;
}

function padTwo(number) {
  return String(number).padStart(2, '0');
}

// Built from local date parts on purpose: toISOString() gives the UTC date, which is
// yesterday in Lagos between 00:00 and 01:00. The parameter exists only for tests.
function todayLocal(date = new Date()) {
  return `${date.getFullYear()}-${padTwo(date.getMonth() + 1)}-${padTwo(date.getDate())}`;
}

// Returns null for blank (not entered), NaN for anything invalid or negative,
// otherwise the number. Up to 2 decimal places (kobo) are allowed.
function parseAmount(text) {
  const cleaned = String(text ?? '').trim().replace(/,/g, '');
  if (cleaned === '') return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return NaN;
  return Number(cleaned);
}

// Dashboard totals. Amounts are summed in kobo (whole numbers) so 0.1 + 0.2 style
// floating-point errors can't creep into the total.
function summarize(employees) {
  const totalKobo = employees.reduce((sum, employee) => {
    const { amount } = employee.finalPay;
    return typeof amount === 'number' ? sum + Math.round(amount * 100) : sum;
  }, 0);
  return {
    totalExits: employees.length,
    fullyCleared: employees.filter(isFullyCleared).length,
    totalFinalPay: totalKobo / 100,
  };
}

// How many employees are at each status, for the status strip above the list.
function countByStatus(employees) {
  const counts = {};
  Object.values(statusConfig.STATUS).forEach((status) => {
    counts[status] = 0;
  });
  employees.forEach((employee) => {
    counts[computeStatus(employee)] += 1;
  });
  return counts;
}

// An empty filter value means "All". Filters combine: an employee must match every one.
// Search is a case-insensitive partial match on the name.
function filterEmployees(employees, filters) {
  const search = filters.search.trim().toLowerCase();
  return employees.filter((employee) =>
    (filters.status === '' || computeStatus(employee) === filters.status)
    && (filters.department === '' || employee.department === filters.department)
    && (search === '' || employee.name.toLowerCase().includes(search)));
}

if (typeof module !== 'undefined') {
  module.exports = {
    computeStatus,
    isFullyCleared,
    hasFinalPayDetails,
    isOverdue,
    todayLocal,
    parseAmount,
    summarize,
    countByStatus,
    filterEmployees,
  };
}
