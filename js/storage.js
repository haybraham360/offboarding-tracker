// Same reason as in status.js: one config object works in both the browser and Node.
const storageConfig = typeof module !== 'undefined'
  ? require('./config.js')
  : { CLEARANCE_ITEMS, STORAGE_KEY };

const RESET_WARNING = 'Saved data could not be read and was reset.';
const SKIPPED_WARNING = 'Some saved records could not be read and were skipped.';

function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `emp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function textOrEmpty(value) {
  return typeof value === 'string' ? value : '';
}

function normalizeClearances(raw) {
  const source = isPlainObject(raw) ? raw : {};
  const clearances = {};
  storageConfig.CLEARANCE_ITEMS.forEach((item) => {
    clearances[item.key] = source[item.key] === true;
  });
  return clearances;
}

// Anything that isn't a usable amount becomes null ("not entered"), never 0.
function normalizeAmount(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

function normalizeFinalPay(raw) {
  const source = isPlainObject(raw) ? raw : {};
  return {
    amount: normalizeAmount(source.amount),
    payDate: textOrEmpty(source.payDate),
    managementNote: textOrEmpty(source.managementNote),
    paid: source.paid === true,
  };
}

function normalizeEmployee(raw) {
  const now = new Date().toISOString();
  return {
    id: textOrEmpty(raw.id) || generateId(),
    name: textOrEmpty(raw.name).trim(),
    department: textOrEmpty(raw.department),
    exitType: textOrEmpty(raw.exitType),
    lastWorkingDay: textOrEmpty(raw.lastWorkingDay),
    clearances: normalizeClearances(raw.clearances),
    finalPay: normalizeFinalPay(raw.finalPay),
    createdAt: textOrEmpty(raw.createdAt) || now,
    updatedAt: textOrEmpty(raw.updatedAt) || now,
  };
}

function readSavedText() {
  try {
    return { text: localStorage.getItem(storageConfig.STORAGE_KEY), failed: false };
  } catch (error) {
    return { text: null, failed: true };
  }
}

function parseSavedList(text) {
  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : null;
  } catch (error) {
    return null;
  }
}

// Never throws: a broken page is worse for HR than an empty list with a warning.
function loadEmployees() {
  const saved = readSavedText();
  if (saved.failed) return { employees: [], warning: RESET_WARNING };
  if (saved.text === null) return { employees: [], warning: null };

  const list = parseSavedList(saved.text);
  if (list === null) return { employees: [], warning: RESET_WARNING };

  const records = list.filter(isPlainObject);
  const warning = records.length < list.length ? SKIPPED_WARNING : null;
  return { employees: records.map(normalizeEmployee), warning };
}

function saveEmployees(list) {
  localStorage.setItem(storageConfig.STORAGE_KEY, JSON.stringify(list));
}

if (typeof module !== 'undefined') {
  module.exports = { loadEmployees, saveEmployees, generateId };
}
