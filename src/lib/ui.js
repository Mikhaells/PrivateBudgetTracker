// Kelas bersama untuk konsistensi visual.
// Mengacu palet Buku Tabungan: paper/sheet/rule/ink/cover/credit/stamp.
export const PANEL = 'border border-rule bg-sheet'

export const EYEBROW = 'font-mono text-[11px] uppercase tracking-[0.16em] text-muted'

export const INPUT_CLS =
  'w-full rounded-none border border-rule bg-sheet-2 px-3 py-2.5 text-sm text-ink placeholder:text-muted transition focus:border-cover focus:bg-sheet focus:outline-none focus:ring-2 focus:ring-cover/15'

export const BTN_GHOST =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-none border border-rule bg-sheet px-3 py-2 text-sm font-semibold text-ink transition hover:border-cover hover:bg-sheet-2 hover:text-cover disabled:cursor-not-allowed disabled:opacity-45'

export const BTN_SOLID =
  'inline-flex cursor-pointer items-center justify-center gap-2 rounded-none bg-cover px-4 py-2.5 text-sm font-semibold text-paper transition hover:bg-cover-2 disabled:cursor-not-allowed disabled:opacity-45'

// Backwards-compatible name used by a few call sites.
export const CARD_CLS = PANEL
