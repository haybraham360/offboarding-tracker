# Spec: Mini Employee Offboarding Tracker

**User:** a non-technical HR officer. Every label must be plain English. Every action must be obvious without training.

---

## 1. Data model

```js
Employee = {
  id: string,                // crypto.randomUUID(), with a fallback if not available
  name: string,              // required, trimmed
  department: string,        // required, one of DEPARTMENTS
  exitType: string,          // required: 'Resignation' | 'Termination' | 'End of Contract' | 'Other'
  lastWorkingDay: string,    // required, 'YYYY-MM-DD'
  clearances: {              // false = Pending, true = Done
    handover: false, manager: false, it: false,
    admin: false, finance: false, hr: false
  },
  finalPay: {
    amount: number | null,   // NGN. null = not entered yet. 0 is a valid entered value.
    payDate: string,         // 'YYYY-MM-DD' or '' if not entered
    managementNote: string,  // optional, '' by default
    paid: boolean            // false by default
  },
  createdAt: string,         // ISO timestamp
  updatedAt: string          // ISO timestamp
}
```

**Config (js/config.js):**
- `DEPARTMENTS`: Admin, Finance, HR, IT, Operations, Sales, Marketing, Other
- `EXIT_TYPES`: Resignation, Termination, End of Contract, Other
- `CLEARANCE_ITEMS` (in this display order): Handover, Manager, IT, Admin, Finance, HR
- `STORAGE_KEY`: `'dokitami.offboarding.v1'`

---

## 2. Features

### F1. Add employee
- Form fields: Name, Department (dropdown), Exit Type (dropdown), Last Working Day (date picker).
- All 4 are required. If one is missing, show a clear message next to that field and don't save.
- On save: new employee appears in the list with all clearances Pending, status **Not Started**, and the form clears.

### F2. Clearance checklist
- Each employee shows 6 items: Handover, Manager, IT, Admin, Finance, HR.
- Each item is a toggle/checkbox showing **Done** (green) or **Pending** (grey/amber).
- Clicking one changes it immediately, recalculates status, and saves.

### F3. Status (automatic, never typed by the user)
Implemented in `computeStatus(employee)` in `js/status.js`:

| Status | Rule |
|---|---|
| **Not Started** | 0 of 6 clearances done |
| **In Progress** | 1 to 5 of 6 done |
| **Ready for Final Pay** | all 6 done, and final pay not yet marked as paid |
| **Closed** | all 6 done AND amount entered AND pay date entered AND `paid === true` |

- The "Mark final pay as paid" button is only enabled when the employee is Ready for Final Pay **and** amount and pay date are both entered.
- If a clearance is set back to Pending on a Closed employee: ask "This case is closed. Reopen it?" On yes, set `paid = false` and recalculate. On no, change nothing.
- Status colours: Not Started = grey, In Progress = amber, Ready for Final Pay = blue, Closed = green.

### F4. Final pay
- Fields: Final Pay (NGN), Pay Date, Management Note (optional, multi-line).
- Always show this exact sentence under the final pay section:
  > Final pay will be paid when salaries are paid, except where stated otherwise by Management.
- If Management Note is filled in, show it below the sentence, labelled **"Management note:"**.
- Amount input accepts numbers with or without commas (`1,500,000` → 1500000). Negative numbers are rejected.
- Blank amount is stored as `null` and displayed as "Not entered". It is NOT ₦0.

### F5. Dashboard and filters
- Three summary cards, always calculated from **all** employees (not the filtered list):
  - **Total exits:** number of employees
  - **Fully cleared:** employees with all 6 clearances done (Ready for Final Pay + Closed)
  - **Total final pay:** sum of all entered amounts (nulls ignored), formatted in NGN
- Filters above the list: **Status** (All + 4 statuses) and **Department** (All + departments).
- Filters combine (AND). Show "Showing X of Y employees".
- Empty states:
  - No employees at all: "No employees added yet. Use the form above to add the first one."
  - Filters match nothing: "No employees match these filters." + a "Clear filters" button.

### F6. Persistence
- Every change saves to localStorage immediately.
- On page load, read from localStorage.
- If storage is empty or missing, start with an empty list (no crash, no fake data).
- If storage contains invalid JSON or a non-array, don't crash: start empty and show a small warning banner "Saved data could not be read and was reset."
- When loading, fill in any missing fields with defaults (so older/partial records don't break the page).

---

## 3. Bonus features (only after F1–F6 work)

### B1. Search
- Text box that filters by name (case-insensitive, partial match). Combines with the other filters.

### B2. Edit employee
- "Edit" button fills the form with that employee's Name, Department, Exit Type, Last Working Day.
- Saving updates **only those 4 fields** and `updatedAt`. Clearances and final pay must stay exactly as they were.
- "Cancel" returns the form to Add mode.

### B3. Overdue flag
- `isOverdue(employee, today)` is true when `lastWorkingDay < today` AND status is not Closed.
- Show a red "Overdue" badge on the employee.
- `today` comes from `todayLocal()`, which builds `YYYY-MM-DD` from the local date (not UTC).

### B4. Delete
- "Delete" button with a confirm dialog naming the employee.

---

## 4. UX requirements
- Input fields have a **light yellow background** (#FFF9DB) so HR can see where to type.
- Status shown as coloured badges (colours in F3).
- Mobile-friendly: works at 375px wide. Form fields stack, employee cards stack, no horizontal scrolling.
- Buttons have clear text labels ("Add employee", "Save changes", "Mark final pay as paid"), not just icons.
- Dates displayed as e.g. `18 Dec 2026`.

---

## 5. Edge cases checklist
| # | Case | Expected |
|---|---|---|
| E1 | Refresh page | All data still there |
| E2 | First visit, empty storage | Empty state message, no errors in console |
| E3 | Corrupted storage (`localStorage.setItem(key, 'abc')`) | No crash, warning banner, empty list |
| E4 | Blank final pay | Shows "Not entered", not counted in total, can't mark paid |
| E5 | Final pay = 0 | Allowed, shows ₦0.00 |
| E6 | `1,500,000` typed | Saved as 1500000 |
| E7 | Edit name after ticking 3 clearances | Clearances still ticked |
| E8 | Last working day yesterday, not Closed | Overdue badge |
| E9 | Last working day yesterday, Closed | No overdue badge |
| E10 | Untick a clearance on a Closed case | Confirm prompt; on yes → In Progress |
| E11 | Name with `<script>` in it | Shown as text, not executed |
| E12 | 375px screen | Everything usable, no sideways scroll |
