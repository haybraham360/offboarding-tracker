// Summary cards, filters and the "Showing X of Y" line.

function fillFilterOptions() {
  fillSelect(byId('status-filter'), Object.values(STATUS), 'All statuses');
  fillSelect(byId('department-filter'), DEPARTMENTS, 'All departments');
}

function readFilters() {
  return {
    search: byId('search').value,
    status: byId('status-filter').value,
    department: byId('department-filter').value,
  };
}

function clearFilters() {
  byId('search').value = '';
  byId('status-filter').value = '';
  byId('department-filter').value = '';
}

// Always from ALL employees (spec F5), so the totals don't change when filtering.
function renderDashboard(allEmployees) {
  const summary = summarize(allEmployees);
  byId('total-exits').textContent = String(summary.totalExits);
  byId('fully-cleared').textContent = String(summary.fullyCleared);
  byId('total-final-pay').textContent = formatMoney(summary.totalFinalPay);
}

function renderListSummary(shownCount, totalCount) {
  const count = byId('list-count');
  count.textContent = `Showing ${shownCount} of ${totalCount} employees`;
  count.hidden = totalCount === 0;
  byId('empty-message').hidden = totalCount > 0;
  byId('no-match').hidden = totalCount === 0 || shownCount > 0;
}
