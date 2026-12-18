const test = require('node:test');
const assert = require('node:assert');
const { STATUS } = require('../js/config.js');
const {
  computeStatus, isFullyCleared, hasFinalPayDetails, isOverdue, todayLocal, parseAmount, summarize, countByStatus, filterEmployees,
} = require('../js/status.js');

const ALL_DONE = { handover: true, manager: true, it: true, admin: true, finance: true, hr: true };
const NONE_DONE = { handover: false, manager: false, it: false, admin: false, finance: false, hr: false };

function makeEmployee({ clearances = {}, finalPay = {}, lastWorkingDay = '2026-12-01' } = {}) {
  return {
    lastWorkingDay,
    clearances: { ...NONE_DONE, ...clearances },
    finalPay: { amount: null, payDate: '', managementNote: '', paid: false, ...finalPay },
  };
}

const PAID_IN_FULL = { amount: 1500000, payDate: '2026-12-31', paid: true };

test('computeStatus: 0 of 6 done is Not Started', () => {
  assert.strictEqual(computeStatus(makeEmployee()), STATUS.NOT_STARTED);
});

test('computeStatus: 1 to 5 done is In Progress', () => {
  assert.strictEqual(computeStatus(makeEmployee({ clearances: { it: true } })), STATUS.IN_PROGRESS);
  const fiveDone = { ...ALL_DONE, hr: false };
  assert.strictEqual(computeStatus(makeEmployee({ clearances: fiveDone })), STATUS.IN_PROGRESS);
});

test('computeStatus: all 6 done with no final pay is Ready for Final Pay', () => {
  assert.strictEqual(computeStatus(makeEmployee({ clearances: ALL_DONE })), STATUS.READY);
});

test('computeStatus: all 6 done with amount, pay date and paid is Closed', () => {
  assert.strictEqual(computeStatus(makeEmployee({ clearances: ALL_DONE, finalPay: PAID_IN_FULL })), STATUS.CLOSED);
});

test('computeStatus: Closed needs paid === true', () => {
  const finalPay = { ...PAID_IN_FULL, paid: false };
  assert.strictEqual(computeStatus(makeEmployee({ clearances: ALL_DONE, finalPay })), STATUS.READY);
});

test('computeStatus: Closed needs an amount', () => {
  const finalPay = { ...PAID_IN_FULL, amount: null };
  assert.strictEqual(computeStatus(makeEmployee({ clearances: ALL_DONE, finalPay })), STATUS.READY);
});

test('computeStatus: Closed needs a pay date', () => {
  const finalPay = { ...PAID_IN_FULL, payDate: '' };
  assert.strictEqual(computeStatus(makeEmployee({ clearances: ALL_DONE, finalPay })), STATUS.READY);
});

test('computeStatus: an amount of 0 counts as entered', () => {
  const finalPay = { ...PAID_IN_FULL, amount: 0 };
  assert.strictEqual(computeStatus(makeEmployee({ clearances: ALL_DONE, finalPay })), STATUS.CLOSED);
});

test('computeStatus: paid but a clearance not done is In Progress', () => {
  const clearances = { ...ALL_DONE, finance: false };
  assert.strictEqual(computeStatus(makeEmployee({ clearances, finalPay: PAID_IN_FULL })), STATUS.IN_PROGRESS);
});

test('isFullyCleared: true only when all 6 are done', () => {
  assert.strictEqual(isFullyCleared(makeEmployee({ clearances: ALL_DONE })), true);
  assert.strictEqual(isFullyCleared(makeEmployee({ clearances: { ...ALL_DONE, hr: false } })), false);
});

test('isOverdue: last working day has passed and not Closed', () => {
  assert.strictEqual(isOverdue(makeEmployee({ lastWorkingDay: '2026-12-17' }), '2026-12-18'), true);
});

test('isOverdue: not overdue on the last working day itself, or before it', () => {
  assert.strictEqual(isOverdue(makeEmployee({ lastWorkingDay: '2026-12-18' }), '2026-12-18'), false);
  assert.strictEqual(isOverdue(makeEmployee({ lastWorkingDay: '2026-12-19' }), '2026-12-18'), false);
});

test('isOverdue: a Closed case is never overdue', () => {
  const employee = makeEmployee({ lastWorkingDay: '2026-12-17', clearances: ALL_DONE, finalPay: PAID_IN_FULL });
  assert.strictEqual(isOverdue(employee, '2026-12-18'), false);
});

test('isOverdue: compares across month and year boundaries', () => {
  assert.strictEqual(isOverdue(makeEmployee({ lastWorkingDay: '2025-12-31' }), '2026-01-01'), true);
});

test('todayLocal: uses the local date, not the UTC date', () => {
  // 00:30 local on 1 Jan. In Lagos (UTC+1), toISOString() would give 2025-12-31.
  assert.strictEqual(todayLocal(new Date(2026, 0, 1, 0, 30)), '2026-01-01');
  assert.strictEqual(todayLocal(new Date(2026, 11, 31, 23, 30)), '2026-12-31');
});

test('todayLocal: pads month and day, and defaults to now', () => {
  assert.strictEqual(todayLocal(new Date(2026, 2, 5)), '2026-03-05');
  assert.match(todayLocal(), /^\d{4}-\d{2}-\d{2}$/);
});

test('parseAmount: commas are removed', () => {
  assert.strictEqual(parseAmount('1,500,000'), 1500000);
});

test('parseAmount: blank is null, not 0', () => {
  assert.strictEqual(parseAmount(''), null);
  assert.strictEqual(parseAmount('   '), null);
});

test('parseAmount: 0 is a valid amount', () => {
  assert.strictEqual(parseAmount('0'), 0);
});

test('parseAmount: negative and invalid input are rejected as NaN', () => {
  assert.ok(Number.isNaN(parseAmount('-5')));
  assert.ok(Number.isNaN(parseAmount('abc')));
  assert.ok(Number.isNaN(parseAmount('12abc')));
});

test('parseAmount: up to 2 decimal places', () => {
  assert.strictEqual(parseAmount('1,500.50'), 1500.5);
  assert.ok(Number.isNaN(parseAmount('1.234')));
});

test('hasFinalPayDetails: needs both an amount and a pay date', () => {
  assert.strictEqual(hasFinalPayDetails(makeEmployee({ finalPay: { amount: 0, payDate: '2026-12-31' } })), true);
  assert.strictEqual(hasFinalPayDetails(makeEmployee({ finalPay: { amount: null, payDate: '2026-12-31' } })), false);
  assert.strictEqual(hasFinalPayDetails(makeEmployee({ finalPay: { amount: 500, payDate: '' } })), false);
});

test('summarize: an empty list gives zeros', () => {
  assert.deepStrictEqual(summarize([]), { totalExits: 0, fullyCleared: 0, totalFinalPay: 0 });
});

test('summarize: counts exits, fully cleared (Ready + Closed) and sums entered amounts only', () => {
  const employees = [
    makeEmployee(),
    makeEmployee({ clearances: { it: true }, finalPay: { amount: 250000 } }),
    makeEmployee({ clearances: ALL_DONE, finalPay: { amount: null } }),
    makeEmployee({ clearances: ALL_DONE, finalPay: { ...PAID_IN_FULL, amount: 1500000 } }),
    makeEmployee({ clearances: ALL_DONE, finalPay: { amount: 0 } }),
  ];
  assert.deepStrictEqual(summarize(employees), { totalExits: 5, fullyCleared: 3, totalFinalPay: 1750000 });
});

test('summarize: decimal amounts add up exactly', () => {
  const employees = [makeEmployee({ finalPay: { amount: 0.1 } }), makeEmployee({ finalPay: { amount: 0.2 } })];
  assert.strictEqual(summarize(employees).totalFinalPay, 0.3);
});

test('filterEmployees: empty filters return everyone; filters combine', () => {
  const notStartedIt = { ...makeEmployee(), department: 'IT' };
  const inProgressIt = { ...makeEmployee({ clearances: { hr: true } }), department: 'IT' };
  const inProgressHr = { ...makeEmployee({ clearances: { hr: true } }), department: 'HR' };
  const all = [notStartedIt, inProgressIt, inProgressHr];

  assert.deepStrictEqual(filterEmployees(all, { status: '', department: '', search: '' }), all);
  assert.deepStrictEqual(filterEmployees(all, { status: STATUS.IN_PROGRESS, department: '', search: '' }), [inProgressIt, inProgressHr]);
  assert.deepStrictEqual(filterEmployees(all, { status: '', department: 'IT', search: '' }), [notStartedIt, inProgressIt]);
  assert.deepStrictEqual(filterEmployees(all, { status: STATUS.IN_PROGRESS, department: 'IT', search: '' }), [inProgressIt]);
  assert.deepStrictEqual(filterEmployees(all, { status: STATUS.CLOSED, department: 'IT', search: '' }), []);
});

test('filterEmployees: search is a case-insensitive partial name match and combines with filters', () => {
  const ada = { ...makeEmployee(), name: 'Ada Bello', department: 'IT' };
  const adamu = { ...makeEmployee({ clearances: { hr: true } }), name: 'Adamu Musa', department: 'HR' };
  const chidi = { ...makeEmployee(), name: 'Chidi Eze', department: 'IT' };
  const all = [ada, adamu, chidi];

  assert.deepStrictEqual(filterEmployees(all, { status: '', department: '', search: 'ADA' }), [ada, adamu]);
  assert.deepStrictEqual(filterEmployees(all, { status: '', department: '', search: '  bello ' }), [ada]);
  assert.deepStrictEqual(filterEmployees(all, { status: '', department: 'IT', search: 'ada' }), [ada]);
  assert.deepStrictEqual(filterEmployees(all, { status: STATUS.IN_PROGRESS, department: '', search: 'ada' }), [adamu]);
  assert.deepStrictEqual(filterEmployees(all, { status: '', department: '', search: 'zz' }), []);
});

test('countByStatus: every status is listed, including those with no employees', () => {
  const employees = [
    makeEmployee(),
    makeEmployee({ clearances: { it: true } }),
    makeEmployee({ clearances: { hr: true } }),
    makeEmployee({ clearances: ALL_DONE, finalPay: PAID_IN_FULL }),
  ];
  assert.deepStrictEqual(countByStatus(employees), {
    [STATUS.NOT_STARTED]: 1,
    [STATUS.IN_PROGRESS]: 2,
    [STATUS.READY]: 0,
    [STATUS.CLOSED]: 1,
  });
});
