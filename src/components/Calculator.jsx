import { useState } from 'react'
import { formatAmountInput, formatNumber, MAX_AMOUNT_DIGITS } from '../lib/format'

const MAX_DIGITS = MAX_AMOUNT_DIGITS
const OPS = new Set(['+', '-', '×', '÷'])

const round = (n) => Math.round(n)

const fmtToken = (t) => (typeof t === 'number' ? formatNumber(t) : t)

function evaluate(tokens, current) {
  const nums = [...tokens]
  if (current !== '') nums.push(Number(current))

  const reduced = []
  for (let i = 0; i < nums.length; i++) {
    const t = nums[i]
    if ((t === '×' || t === '÷') && typeof reduced[reduced.length - 1] === 'number') {
      const b = nums[i + 1]
      if (typeof b !== 'number') break
      const a = reduced.pop()
      reduced.push(round(t === '×' ? a * b : a / b))
      i++
    } else {
      reduced.push(t)
    }
  }

  let acc = typeof reduced[0] === 'number' ? reduced[0] : 0
  for (let j = 1; j < reduced.length; j += 2) {
    const b = reduced[j + 1]
    if (typeof b !== 'number') break
    acc = round(reduced[j] === '+' ? acc + b : acc - b)
  }
  return acc
}

const digitKey =
  'cursor-pointer bg-sheet py-2 font-mono text-sm font-bold text-ink transition hover:bg-sheet-2 active:bg-rule/40'
const opKey =
  'cursor-pointer bg-sheet-2 py-2 font-mono text-sm font-bold text-cover transition hover:bg-rule/40 active:bg-rule/60'

export default function Calculator({ onApply, onClose }) {
  const [tokens, setTokens] = useState([])
  const [current, setCurrent] = useState('')
  const [history, setHistory] = useState('')
  const [fresh, setFresh] = useState(false)

  const total = evaluate(tokens, current)
  const hasPending = tokens.length > 0
  const isError = !Number.isFinite(total)
  const canApply = (current !== '' || hasPending) && !isError

  const reset = () => {
    setTokens([])
    setCurrent('')
    setHistory('')
    setFresh(false)
  }

  const pressDigit = (d) => {
    if (isError) reset()
    setHistory('')
    if (fresh) {
      setCurrent(d)
      setFresh(false)
      return
    }
    setCurrent((c) => (c.length >= MAX_DIGITS ? c : c === '0' ? d : c + d))
  }

  const pressOp = (op) => {
    if (isError) return
    setHistory('')
    setFresh(false)
    if (current === '') {
      if (!tokens.length) return
      setTokens((t) => [...t.slice(0, -1), op])
    } else {
      setTokens((t) => [...t, Number(current), op])
      setCurrent('')
    }
  }

  const pressEquals = () => {
    if (!hasPending) return
    const parts = tokens.map(fmtToken)
    if (current !== '') parts.push(formatNumber(Number(current)))
    const result = evaluate(tokens, current)
    if (!Number.isFinite(result)) {
      reset()
      setHistory('Tidak bisa dibagi nol')
      return
    }
    setHistory(`${parts.join(' ')} =`)
    setTokens([])
    setCurrent(String(result))
    setFresh(true)
  }

  const pressPercent = () => {
    if (isError || current === '') return
    setCurrent(String(round(Number(current) / 100)))
  }

  const pressBack = () => {
    if (isError) {
      reset()
      return
    }
    setFresh(false)
    if (current) setCurrent((c) => c.slice(0, -1))
    else setTokens((t) => t.slice(0, -1))
  }

  const amountTooLarge = Math.abs(total) > Number('9'.repeat(MAX_DIGITS))
  const canApplyResult = canApply && !amountTooLarge && total > 0

  const apply = () => {
    if (!canApplyResult) return
    onApply(formatAmountInput(String(Math.trunc(total))))
  }

  const exprLine =
    history ||
    (hasPending
      ? `${tokens.map(fmtToken).join(' ')}${current !== '' ? ` ${formatNumber(Number(current))}` : ''}`
      : ' ')
  const mainLine = isError
    ? 'Error'
    : current !== ''
      ? formatNumber(Number(current))
      : hasPending
        ? ' '
        : '0'

  return (
    <div className="select-none border border-rule bg-sheet-2 p-2.5 [animation:sheet-in_0.18s_ease-out]">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">Kalkulator</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup kalkulator"
          className="cursor-pointer p-1 text-muted transition hover:text-ink"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-3.5 w-3.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div className="border border-rule bg-sheet px-3 py-2 text-right">
        <div className="truncate font-mono text-[11px] text-muted">{exprLine}</div>
        <div className={`truncate font-mono text-xl font-bold ${isError ? 'text-stamp' : 'text-ink'}`}>{mainLine}</div>
        {hasPending && !isError && (
          <div className="mt-0.5 font-mono text-[11px] font-semibold text-credit">= {formatNumber(total)}</div>
        )}
      </div>

      <div className="mt-2 grid grid-cols-4 gap-px bg-rule">
        <button
          type="button"
          onClick={reset}
          className="cursor-pointer bg-stamp/10 py-2 font-mono text-sm font-bold text-stamp transition hover:bg-stamp/20"
        >
          C
        </button>
        <button type="button" onClick={pressBack} className={opKey}>
          ⌫
        </button>
        <button type="button" onClick={pressPercent} className={opKey}>
          %
        </button>
        <button type="button" onClick={() => pressOp('÷')} className={opKey}>
          ÷
        </button>

        {['7', '8', '9', '×', '4', '5', '6', '-', '1', '2', '3', '+'].map((k) =>
          OPS.has(k) ? (
            <button key={k} type="button" onClick={() => pressOp(k)} className={opKey}>
              {k}
            </button>
          ) : (
            <button key={k} type="button" onClick={() => pressDigit(k)} className={digitKey}>
              {k}
            </button>
          ),
        )}

        <button type="button" onClick={() => pressDigit('0')} className={`${digitKey} col-span-2`}>
          0
        </button>
        <button
          type="button"
          onClick={pressEquals}
          className="col-span-2 cursor-pointer bg-cover py-2 font-mono text-sm font-bold text-paper transition hover:bg-cover-2"
        >
          =
        </button>
      </div>

      <button
        type="button"
        onClick={apply}
        disabled={!canApplyResult}
        title={amountTooLarge ? `Maksimal ${MAX_DIGITS} digit` : total <= 0 && canApply ? 'Hasil harus lebih dari 0' : undefined}
        className="mt-2 w-full cursor-pointer border border-cover-2 bg-cover py-2 text-xs font-bold uppercase tracking-[0.1em] text-paper transition hover:bg-cover-2 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Gunakan hasil
      </button>
      {canApply && !canApplyResult && (
        <p className="mt-1.5 font-mono text-[11px] text-stamp">
          {amountTooLarge ? `Hasil terlalu besar (maks. ${MAX_DIGITS} digit).` : 'Hasil harus lebih dari 0.'}
        </p>
      )}
    </div>
  )
}
