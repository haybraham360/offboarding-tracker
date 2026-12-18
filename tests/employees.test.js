const test = require('node:test');
const assert = require('node:assert');
const { validateEmployee, createEmployee, applyEmployeeEdit } = require('../js/employees.js');

const VALID = { name: 'Ada Bello', department: 'IT', exitType: 'Resignation', lastWorkingDay: '2026-12-31' };

test('validateEmployee: valid values give no errors', () => {
  assert.deepStrictEqual(validateEmployee(VALID), {});
});

test('validateEmployee: every missing field gets its own message', () => {
  const errors = validateEmployee({ name: '', department: '', exitType: '', lastWorkingDay: '' });
  assert.deepStrictEqual(Object.keys(errors).sort(), ['department', 'exitType', 'lastWorkingDay', 'name']);
});

test('validateEmployee: values outside the lists are rejected', () => {
  const errors = validateEmployee({ ...VALID, department: 'Space', exitType: 'Retired', lastWorkingDay: '31/12/2026' });
  assert.deepStrictEqual(Object.keys(errors).sort(), ['department', 'exitType', 'lastWorkingDay']);
});

test('createEmployee: starts with all clearances Pending and no final pay', () => {
  const employee = createEmployee(VALID, '2026-12-18T09:00:00.000Z');
  assert.ok(employee.id);
  assert.strictEqual(employee.name, 'Ada Bello');
  assert.ok(Object.values(employee.clearances).every((done) => done === false));
  assert.strictEqual(Object.keys(employee.clearances).length, 6);
  assert.deepStrictEqual(employee.finalPay, { amount: null, payDate: '', managementNote: '', paid: false });
  assert.strictEqual(employee.createdAt, '2026-12-18T09:00:00.000Z');
});

test('applyEmployeeEdit: changes the 4 form fields and keeps clearances and final pay exactly', () => {
  const original = createEmployee(VALID, '2026-12-18T09:00:00.000Z');
  original.clearances.handover = true;
  original.clearances.it = true;
  original.clearances.hr = true;
  original.finalPay = { amount: 1500000, payDate: '2027-01-25', managementNote: 'Pay early', paid: false };
  const before = structuredClone(original);

  const edited = applyEmployeeEdit(
    original,
    { name: 'Ada Bello-Okoro', department: 'Finance', exitType: 'End of Contract', lastWorkingDay: '2027-01-15' },
    '2026-12-19T10:00:00.000Z',
  );

  assert.strictEqual(edited.name, 'Ada Bello-Okoro');
  assert.strictEqual(edited.department, 'Finance');
  assert.strictEqual(edited.exitType, 'End of Contract');
  assert.strictEqual(edited.lastWorkingDay, '2027-01-15');
  assert.strictEqual(edited.updatedAt, '2026-12-19T10:00:00.000Z');
  assert.strictEqual(edited.id, before.id);
  assert.strictEqual(edited.createdAt, before.createdAt);
  assert.deepStrictEqual(edited.clearances, before.clearances);
  assert.deepStrictEqual(edited.finalPay, before.finalPay);
  assert.deepStrictEqual(original, before, 'the original record is not mutated');
});

test('applyEmployeeEdit: extra keys in the form values cannot overwrite other fields', () => {
  const original = createEmployee(VALID);
  original.clearances.it = true;
  const edited = applyEmployeeEdit(original, { ...VALID, clearances: {}, finalPay: null, id: 'x' });
  assert.strictEqual(edited.clearances.it, true);
  assert.deepStrictEqual(edited.finalPay, original.finalPay);
  assert.strictEqual(edited.id, original.id);
});
