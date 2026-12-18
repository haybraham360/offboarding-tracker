const test = require('node:test');
const assert = require('node:assert');
const { STORAGE_KEY } = require('../js/config.js');
const { loadEmployees, saveEmployees, generateId } = require('../js/storage.js');

function installMockStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  const mock = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
  };
  Object.defineProperty(globalThis, 'localStorage', { value: mock, configurable: true, writable: true });
  return store;
}

function installBrokenStorage() {
  const broken = { getItem: () => { throw new Error('storage unavailable'); } };
  Object.defineProperty(globalThis, 'localStorage', { value: broken, configurable: true, writable: true });
}

test('load: empty storage gives an empty list and no warning', () => {
  installMockStorage();
  assert.deepStrictEqual(loadEmployees(), { employees: [], warning: null });
});

test('load: invalid JSON gives an empty list and a warning, without throwing', () => {
  installMockStorage({ [STORAGE_KEY]: 'abc' });
  const result = loadEmployees();
  assert.deepStrictEqual(result.employees, []);
  assert.strictEqual(result.warning, 'Saved data could not be read and was reset.');
});

test('load: valid JSON that is not an array gives an empty list and a warning', () => {
  for (const saved of ['{"name":"Ada"}', '42', 'null', '"text"']) {
    installMockStorage({ [STORAGE_KEY]: saved });
    const result = loadEmployees();
    assert.deepStrictEqual(result.employees, [], `for ${saved}`);
    assert.strictEqual(result.warning, 'Saved data could not be read and was reset.', `for ${saved}`);
  }
});

test('load: storage that throws on read does not crash', () => {
  installBrokenStorage();
  const result = loadEmployees();
  assert.deepStrictEqual(result.employees, []);
  assert.ok(result.warning);
});

test('load: a partial record gets every missing field filled with defaults', () => {
  installMockStorage({ [STORAGE_KEY]: JSON.stringify([{ name: 'Ada', clearances: { it: true } }]) });
  const { employees, warning } = loadEmployees();
  const [employee] = employees;

  assert.strictEqual(warning, null);
  assert.strictEqual(employee.name, 'Ada');
  assert.ok(employee.id.length > 0);
  assert.strictEqual(employee.department, '');
  assert.strictEqual(employee.lastWorkingDay, '');
  assert.deepStrictEqual(employee.clearances, {
    handover: false, manager: false, it: true, admin: false, finance: false, hr: false,
  });
  assert.deepStrictEqual(employee.finalPay, { amount: null, payDate: '', managementNote: '', paid: false });
  assert.ok(employee.createdAt);
  assert.ok(employee.updatedAt);
});

test('load: bad field types fall back to defaults; an amount of 0 is kept', () => {
  const saved = [
    { name: 'A', finalPay: { amount: 'lots', paid: 'yes' }, clearances: { hr: 'true' } },
    { name: 'B', finalPay: { amount: 0, payDate: '2026-12-31' } },
  ];
  installMockStorage({ [STORAGE_KEY]: JSON.stringify(saved) });
  const [first, second] = loadEmployees().employees;

  assert.strictEqual(first.finalPay.amount, null);
  assert.strictEqual(first.finalPay.paid, false);
  assert.strictEqual(first.clearances.hr, false);
  assert.strictEqual(second.finalPay.amount, 0);
});

test('load: entries that are not objects are skipped with a warning', () => {
  installMockStorage({ [STORAGE_KEY]: JSON.stringify([{ name: 'Ada' }, 'junk', null, 7]) });
  const { employees, warning } = loadEmployees();
  assert.strictEqual(employees.length, 1);
  assert.strictEqual(warning, 'Some saved records could not be read and were skipped.');
});

test('save then load returns the same employees', () => {
  installMockStorage();
  const employee = {
    id: generateId(),
    name: 'Chidi Okafor',
    department: 'Finance',
    exitType: 'Resignation',
    lastWorkingDay: '2026-12-31',
    clearances: { handover: true, manager: true, it: false, admin: false, finance: false, hr: false },
    finalPay: { amount: 1500000, payDate: '2027-01-25', managementNote: 'Paid early', paid: false },
    createdAt: '2026-12-18T09:00:00.000Z',
    updatedAt: '2026-12-18T09:00:00.000Z',
  };
  saveEmployees([employee]);
  assert.deepStrictEqual(loadEmployees(), { employees: [employee], warning: null });
});

test('generateId: returns different ids', () => {
  assert.notStrictEqual(generateId(), generateId());
});
