import { useMemo, useState } from 'react'
import { LIMITS } from '../lib/constants'

const normalize = (s) => s.trim().toLowerCase()

export default function TagInput({ value, onChange, suggestions, id }) {
  const [draft, setDraft] = useState('')

  const filtered = useMemo(() => {
    const q = normalize(draft)
    if (!q) return suggestions.slice(0, 3)
    return suggestions.filter((s) => normalize(s).includes(q)).slice(0, 3)
  }, [draft, suggestions])

  const add = (raw) => {
    const tag = raw.trim().replace(/^#/, '').slice(0, LIMITS.tag)
    if (!tag) return
    if (value.length < LIMITS.tags && !value.includes(tag)) onChange([...value, tag])
    setDraft('')
  }

  const remove = (tag) => onChange(value.filter((t) => t !== tag))

  const onKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      add(draft)
    } else if (e.key === 'Backspace' && !draft && value.length) {
      remove(value[value.length - 1])
    }
  }

  return (
    <div>
      <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-lg border border-rule bg-track/55 px-2.5 py-1 transition focus-within:border-indigo focus-within:bg-card focus-within:ring-2 focus-within:ring-indigo/15">
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-md border border-rule-strong bg-card px-2 py-0.5 font-mono text-[11px] font-medium text-ink-2"
          >
            #{tag}
            <button
              type="button"
              onClick={() => remove(tag)}
              className="cursor-pointer text-muted transition hover:text-madder"
              aria-label={`Hapus tag ${tag}`}
            >
              &times;
            </button>
          </span>
        ))}
        <input
          id={id}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => {
            if (draft.trim()) add(draft)
          }}
          maxLength={LIMITS.tag}
          placeholder={value.length ? '' : 'Ketik tag lalu Enter'}
          className="min-w-28 flex-1 bg-transparent py-1 text-sm text-ink placeholder:text-muted focus:outline-none"
        />
      </div>
      <p className="mt-1 font-mono text-[11px] text-muted">
        {value.length}/{LIMITS.tags} tag
      </p>

      {filtered.length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {filtered.map((s) => (
            <button
              key={s}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => add(s)}
              className="cursor-pointer rounded-md border border-rule bg-card px-2 py-0.5 font-mono text-[11px] text-ink-2 transition hover:border-indigo/50 hover:text-indigo"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
