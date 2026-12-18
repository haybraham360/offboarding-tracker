# Project: Mini Employee Offboarding Tracker

A single-page web app for HR to track employees who are leaving: clearance checklist, automatic status, final pay, and a dashboard. The full requirements are in `docs/SPEC.md`. Read it before writing code; it is the source of truth.

## Stack (do not change)
- Plain HTML + CSS + vanilla JavaScript. No frameworks, no build step, no npm dependencies.
- Must open by double-clicking `index.html` (file://). So: **classic `<script>` tags, not ES modules**.
- Data saved in `localStorage`.
- Unit tests use Node's built-in test runner: `node --test tests/`.

## File structure
```
index.html          markup only, no inline JS or CSS
css/styles.css      all styling
js/config.js        constants: departments, exit types, clearance items, storage key
js/status.js        PURE logic: computeStatus, isOverdue, isFullyCleared, todayLocal. No DOM.
js/storage.js       load/save employees from localStorage, safe against bad data
js/app.js           DOM rendering + event handlers
tests/status.test.js
tests/storage.test.js
README.md
```
`status.js` and `storage.js` must work in both the browser and Node. End them with:
```js
if (typeof module !== 'undefined') module.exports = { /* exports */ };
```

## Coding standards
- Small functions with clear names (`renderEmployeeList`, `handleAddEmployee`). No function over ~40 lines.
- No file over ~250 lines. If one grows, split it and tell me.
- `const`/`let` only. No `var`.
- Build DOM safely: use `textContent` for user data, never `innerHTML` with user input.
- No dead code, no commented-out code, no `console.log` left behind.
- Dates are `YYYY-MM-DD` strings in **local time**. Never use `toISOString()` to get today's date.
- Money is stored as a number (or `null` when blank) and displayed with `Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' })`.

## How I want you to work
- Before a big change, tell me the plan in a few bullets and wait for my OK.
- After each change, tell me which files changed and how I can check it in the browser.
- If the spec is unclear, ask me. Don't guess.
- Run `node --test tests/` after any change to `status.js` or `storage.js`.
