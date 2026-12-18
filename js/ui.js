// Small DOM and formatting helpers shared by the card, dashboard and app scripts.

const dateFormatter = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const moneyFormatter = new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' });
const amountInputFormatter = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 2 });

// 'Ready for Final Pay' -> 'ready-for-final-pay', used to pick each status's colour class.
function statusSlug(status) {
  return status.toLowerCase().replace(/\s+/g, '-');
}

// Up to two initials for the avatar, e.g. 'Ada Bello' -> 'AB'. Tag-like text ('<b>') is
// dropped first, then anything that isn't a letter or digit, in any alphabet, so
// '<b>Tunde</b> Ojo' gives 'TO'. A name with no letters or digits gives '?'.
function initialsOf(name) {
  const cleaned = name.replace(/<[^>]*>/g, ' ').replace(/[^\p{L}\p{N}\s]/gu, '');
  const words = cleaned.trim().split(/\s+/).filter(Boolean);
  return words.slice(0, 2).map((word) => word[0].toUpperCase()).join('') || '?';
}

function byId(id) {
  return document.getElementById(id);
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function fillSelect(select, options, firstLabel) {
  select.append(new Option(firstLabel, ''), ...options.map((option) => new Option(option, option)));
}

function showMessage(text) {
  const banner = byId('app-message');
  banner.textContent = text;
  banner.hidden = false;
}

// Builds the date from its parts so the display can't shift a day by timezone.
function formatDate(isoDate) {
  if (!DATE_PATTERN.test(isoDate)) return 'Not entered';
  const [year, month, day] = isoDate.split('-').map(Number);
  return dateFormatter.format(new Date(year, month - 1, day));
}

// null means "not entered", which must never be shown as ₦0.00.
function formatMoney(amount) {
  return typeof amount === 'number' ? moneyFormatter.format(amount) : 'Not entered';
}

function formatAmountForInput(amount) {
  return typeof amount === 'number' ? amountInputFormatter.format(amount) : '';
}
