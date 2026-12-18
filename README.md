# Offboarding Tracker

A single-page web app for HR to track employees who are leaving. HR can add an employee, tick off the six clearances, enter final pay, and see totals on a dashboard. Status is worked out automatically from the clearances and final pay. All data stays in the browser (localStorage), so a refresh loses nothing.

## How to run

1. Download or clone this repo.
2. Double-click `index.html` to open it in Chrome, Edge, Firefox or Safari. There's nothing to install and no server to start.

## How to run the tests

Needs Node 18 or newer. From the project folder:

```
node --test
```

## Features

- **Add employee:** name, department, exit type and last working day. Each field shows its own error message if it's missing.
- **Clearance checklist:** Handover, Manager, IT, Admin, Finance and HR, each marked Done or Pending.
- **Automatic status:**
  - Not Started: no clearances done.
  - In Progress: 1 to 5 done.
  - Ready for Final Pay: all 6 done.
  - Closed: all 6 done and final pay marked as paid.
  - Unticking a clearance on a Closed case asks before reopening it.
- **Final pay:** the amount in NGN (commas are fine, negatives are rejected, a blank amount shows as "Not entered"), the pay date and an optional management note. The required payment sentence always shows under it.
- **Dashboard:** total exits, fully cleared count and total final pay, always for all employees.
- **Status strip:** a count of employees at each status. Tap one to show only those employees.
- **Clearance bar:** each card shows a 6-part bar, so HR can see which clearances are still missing.
- **Filters:** by status and department, plus a name search. They work together.
- **Edit:** changes only the name, department, exit type and last working day. Clearances and final pay are kept.
- **Delete:** asks for confirmation first and names the employee.
- **Overdue badge:** shown when the last working day has passed and the case isn't Closed.

## File structure

```
index.html            page markup only
css/styles.css        layout, form controls, buttons, summary and filters
css/cards.css         employee cards, status badges, checklist, final pay
js/config.js          departments, exit types, clearance items, statuses, storage key
js/status.js          pure logic: status, overdue, amount parsing, totals, filtering
js/storage.js         load/save to localStorage; never crashes on bad data
js/employees.js       pure logic: validate, create and edit an employee
js/ui.js              DOM and formatting helpers (dates, NGN)
js/form.js            the add/edit form
js/cards.js           builds each employee card
js/dashboard.js       summary cards, filters, "Showing X of Y"
js/app.js             app state and event handlers
tests/                unit tests for status.js, storage.js and employees.js
docs/SPEC.md          the specification the app was built from
```

The logic files (`status.js`, `storage.js`, `employees.js`) don't touch the page, so the same code runs in the browser and in the Node tests. The scripts load as classic `<script>` tags, not ES modules, so the app works when opened straight from the file.
