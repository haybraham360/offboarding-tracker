# Offboarding Tracker

**Live app: https://offboarding-tracker.vercel.app**

A single-page web app for HR to track employees who are leaving. HR can:

- record who is leaving;
- tick off the six clearances;
- enter final pay;
- see where every case stands at a glance.

Status is worked out automatically, so nobody has to remember to update it.

Built with plain HTML, CSS and JavaScript. There's no framework, no build step and no server: the data stays in the browser (localStorage).

---

## At a glance

| | |
|---|---|
| **Who it's for** | A non-technical HR officer |
| **Brief requirements met** | 6 of 6, plus all 3 bonus features (search, edit, overdue flag) and delete |
| **Unit tests** | 43, all passing (`node --test`) |
| **Code size** | About 860 lines of JavaScript across 9 small files, none over 250 lines |
| **Dependencies** | None |
| **Works offline** | Yes. Double-click `index.html`. |

---

## How a case moves through the app

Status is never typed by HR. It's calculated from the clearances and final pay every time the page draws:

```mermaid
flowchart LR
    A[Not Started<br/>0 of 6 cleared] -->|tick a clearance| B[In Progress<br/>1 to 5 cleared]
    B -->|tick all 6| C[Ready for Final Pay<br/>6 of 6 cleared]
    C -->|enter amount + pay date,<br/>then Mark as paid| D[Closed]
    D -.->|untick a clearance:<br/>app asks first| B
```

| Status | Rule | Colour |
|---|---|---|
| Not Started | No clearances done | Grey |
| In Progress | 1 to 5 of 6 done | Amber |
| Ready for Final Pay | All 6 done, final pay not yet marked as paid | Blue |
| Closed | All 6 done **and** amount entered **and** pay date entered **and** marked as paid | Green |
| Overdue *(extra badge)* | Last working day has passed and the case isn't Closed | Red |

---

## What's on the screen

1. **Summary header:** total exits, how many are fully cleared, and total final pay. It always covers everyone, even while the list is filtered.
2. **Status strip:** a count for each status. Tap one to show only those employees.
3. **Add employee form:** name, department, exit type, last working day. Each missing field gets its own message.
4. **Search and filters:** by name, status and department. They work together.
5. **Employee cards:** one per person, showing:
   - status and overdue badges;
   - a 6-part clearance bar, so you can see *which* sign-offs are missing;
   - the six Done/Pending toggles;
   - the final pay section, with its required notice: *"Final pay will be paid when salaries are paid, except where stated otherwise by Management."*

Input fields are light yellow so it's obvious where to type. The layout works down to a 375px phone screen with no sideways scrolling.

---

## Edge cases handled

| Situation | What the app does |
|---|---|
| Page refreshed | Everything is still there (saved after every change) |
| First visit, nothing saved | Friendly empty message, no errors |
| Saved data is corrupted | No crash: shows a warning and starts with an empty list |
| Final pay left blank | Shows "Not entered" (not ₦0), isn't added to the total, can't be marked paid |
| Final pay of ₦0 | Accepted as a real amount |
| `1,500,000` typed | Saved as 1500000 |
| Negative or non-numeric amount | Rejected with a clear message |
| Name edited after ticking clearances | Clearances and final pay are untouched |
| Unticking a clearance on a Closed case | Asks "This case is closed. Reopen it?" before changing anything |
| A name like `<script>` | Shown as plain text, never run |
| Late-night use in Lagos (UTC+1) | "Today" uses the local date, not UTC, so overdue flags are right after midnight |
| Typing in one card while another changes | Unsaved typing is kept |

---

## How the code is organised

The rules (status, money, dates, storage) are kept separate from the screen, so they can be tested on their own:

```mermaid
flowchart TB
    subgraph Rules["Pure logic: unit-tested in Node"]
        config[config.js<br/>lists and labels]
        status[status.js<br/>status, overdue, amounts,<br/>totals, filters]
        storage[storage.js<br/>save and load safely]
        employees[employees.js<br/>validate, create, edit]
    end
    subgraph Screen["Screen: runs in the browser"]
        ui[ui.js<br/>formatting helpers]
        form[form.js<br/>add/edit form]
        cards[cards.js<br/>employee cards]
        dashboard[dashboard.js<br/>totals, strip, filters]
        app[app.js<br/>state and user actions]
    end
    Rules --> Screen
    app --> storage
```

```
index.html            page markup only
css/styles.css        page frame, header, form controls, buttons, filters
css/cards.css         employee cards, badges, checklist, final pay
js/config.js          departments, exit types, clearances, statuses
js/status.js          status rules, overdue, amount parsing, totals, filtering
js/storage.js         localStorage load/save; never crashes on bad data
js/employees.js       validate, create and edit an employee
js/ui.js              DOM and formatting helpers (dates, NGN)
js/form.js            the add/edit form
js/cards.js           builds each employee card
js/dashboard.js       summary totals, status strip, filters
js/app.js             app state and event handlers
tests/                43 unit tests for the logic files
docs/SPEC.md          the specification the app was built from
```

### Key decisions

- **Blank is not zero.** A blank amount is stored as `null` ("not entered"). ₦0 is a real amount, and only a real amount can close a case.
- **Dates are local `YYYY-MM-DD` text.** This avoids the common timezone bug, and lets dates be compared as plain text.
- **Money is summed in kobo** (whole numbers), so totals never show floating-point errors like `0.30000000000000004`.
- **User text is always inserted as text**, never as HTML, so a name can't inject code.
- **Classic `<script>` tags, not modules**, so the app runs by double-clicking `index.html`, with no server needed.

---

## Run it yourself

1. Clone or download this repo.
2. Double-click `index.html`. There's nothing to install.

To run the tests (Node 18 or newer), from the project folder:

```
node --test
```

| Test file | Tests | Covers |
|---|---|---|
| `tests/status.test.js` | 28 | All 4 statuses, the Closed rule, overdue, local date, amount parsing, totals, filters, search |
| `tests/storage.test.js` | 9 | Empty, corrupted, partial and non-array data; save and reload |
| `tests/employees.test.js` | 6 | Validation, new employee defaults, edit keeps clearances and pay |

---

## Known limits

- Data lives in one browser on one device. Clearing browser data clears the list, and two HR staff don't share a list.
- No login or audit trail. Anyone with the browser can edit.
- No export to CSV/Excel yet.
