---
version: 1
slug: "src-app-jsx"
primary_target: "src/App.jsx"
related_targets: ["src/components/SummaryCards.jsx","src/components/TransactionForm.jsx","src/components/TransactionList.jsx","src/components/FilterBar.jsx","src/components/BudgetPanel.jsx","src/components/CategoryManager.jsx","src/components/Charts.jsx","src/components/ExportDropdown.jsx","src/components/ConfirmDialog.jsx"]
---

# Surface: Budget Tracker dashboard

Mode: Operate. Primary target: src/App.jsx (single-page app; all components). Platform: web.

Audience and job: a household sharing one budget. Log a purchase in seconds on a phone; review the month on a laptop. Success: money in, money out, what is left, and which category is under pressure are readable in one look, and logging never requires learning a new interaction.

Constraints: preserve every existing function, all Indonesian copy, LocalStorage and Google Drive behavior, CSV/PDF export, all three charts, the category manager, undo, keyboard focus, and reduced-motion handling. React 19 + Vite + Tailwind CSS 4 + Motion + Chart.js, static hosting. No routes, no backend.

Chosen direction: Buku Tabungan — the household passbook. Cool security-paper ground, bottle-green cover shell, typewriter figures, and one continuous running-balance rail down the ledger with a red posting stamp.

## Direction contract

THESIS: The household's shared money as a passbook page — one continuous balance running from the month's statement down through every entry — refusing both the icon-KPI-card dashboard and its plain-statement opposite.

OWN-WORLD: Security-paper ground (#eef2ea), bottle-green cover (#0e3b31), ink (#14211c), stamp red (#b3261e), credit green (#0f7a5a). Courier Prime for every figure and micro-label; Archivo for UI text. Hairline rules, tight 40px tabular rows, a perforated tear-off entry slip, and a rotated red POSTED stamp on a landing row.

STORY: The household sees how the month is going — in, out, left — notices which budget is under pressure (spend against days elapsed), and logs the next purchase from the slip without leaving the page.

FIRST VIEWPORT: Bottle-green top bar: product name, month, Kategori / Export / Reset. Below it a three-pane passbook spread: a 300px tear-off entry slip on the left; the centre month statement band (Masuk, Keluar, Saldo in mono, Saldo largest) over the transaction ledger with its balance rail; a 340px right rail of category budgets with dual-duration bars, then compact analysis. At 1440x900 the first ledger rows and the most-pressured budgets are visible.

FORM: Position 4 of 7 ordered grounded household-money directions (envelope wall, kitchen calendar, cash book, then this passbook; before market board, receipt, cash drawer). seed:2ff6bcef8135b079

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.
