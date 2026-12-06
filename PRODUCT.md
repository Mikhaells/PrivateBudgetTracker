# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

A household in Indonesia — typically one or two adults pooling day-to-day money — using one shared budget tracker. Two real usage moments: a fast log on a phone right after a purchase, and a longer monthly review on a laptop. The interface is in Indonesian.

Confirmed by the owner: shared household use, every existing function must stay intact.
Repository evidence: responsive dashboard with mobile card layout and desktop table, Indonesian copy, rupiah formatting.

## Product Purpose

A private, no-backend budget tracker: record income and expenses, watch monthly category budgets, read cash flow through charts, then export or back up the data. Success means the household can see where the money stands this month at a glance, without a spreadsheet and without handing its data to a service.

## Positioning

Local-first and account-optional. All data lives in the browser's LocalStorage; Google Drive backup is optional and writes to the user's own private `appDataFolder`. No backend, no mandatory login, no third-party analytics.

## Operating Context

- Quick entry on mobile after spending; monthly review on a larger screen.
- First open seeds 10 sample transactions so charts are not empty; the household replaces them with real data.
- Export to CSV (Excel/Sheets) and PDF; a share-sheet summary for WhatsApp/Telegram.
- Optional Google Drive backup with restore and undo snapshots.
- Indonesian rupiah formatting and informal Indonesian voice ("kamu").

## Capabilities and Constraints

Confirmed functionality that must be preserved:
- Income/expense toggle with type-scoped categories; amounts with thousand separators and a built-in calculator.
- Category choice by icon and colour, date, note (max 500 chars), and tags (max 25 tags, 40 chars each) with suggestions from prior transactions.
- Edit and delete with undo toast; transactions sorted by date, paginated 25 at a time.
- Summary cards (total income, total expense, net balance with surplus/deficit) with count-up.
- Chart.js doughnut and bars: expense by category, expense distribution, monthly income vs expense — all following the active filter.
- Monthly per-category budgets with budget/spent/percentage and surplus/over status; share summary.
- Filters: 7 days, 30 days, this month, all; type, category, custom date range, free-text note/tag search, clear-filter.
- CSV and PDF export; Google Drive backup/restore; category manager dialog with add/edit/delete, icon and colour picker, monthly budget.
- Cross-tab sync via storage events; graceful handling of storage quota failures.

Constraints: React 19 + Vite + Tailwind CSS 4 + Motion + Chart.js; static hosting on GitHub Pages; no backend. All user-facing copy is Indonesian. Do not invent multi-user accounts, bank integrations, or financial advice.

## Brand Commitments

Product name "Budget Tracker — Dashboard Keuangan Pribadi" and its Indonesian informal voice. A full visual-world replacement was requested by the owner; the previous cream/charcoal/amber look is not a commitment.

## Evidence on Hand

Ten seeded sample transactions authored in `src/lib/store.js`; existing screenshots in `docs/screenshots/`. No real customer data, testimonials, or analytics. Future work must not fabricate usage claims, customers, or integrations.

## Product Principles

1. Private by default — the data never leaves the device unless the household asks for a backup.
2. Logging beats accounting — a transaction must be recordable in seconds, on a phone, one-handed.
3. The month is the unit — budgets, balances, and the summary all orient around "how is this month going".
4. Two densities, one truth — glanceable on a phone, reviewable on a laptop, with the same numbers.
5. Calm clarity — money data is scanned, not admired; decoration must earn its pixels.

## Accessibility & Inclusion

Preserve existing accessibility behavior: visible focus rings, aria labels, keyboard-trapped modals, `prefers-reduced-motion` support, and colour that is never the only signal for income/expense.
