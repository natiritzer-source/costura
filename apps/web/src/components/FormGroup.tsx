// One part of a long form, that opens and closes. Closed, it says what is inside.
import type { ReactNode } from 'react'
import { card } from './classes.ts'

export default function FormGroup({
  title,
  summary,
  open,
  onToggle,
  hint = false,
  children,
}: {
  title: string
  // What it holds, for when it is closed. Empty shows «Sin datos».
  summary: (string | null | undefined | false)[]
  open: boolean
  onToggle: (open: boolean) => void
  // The colour of what the app suggests.
  hint?: boolean
  children: ReactNode
}) {
  return (
    <details
      open={open}
      onToggle={(e) => onToggle(e.currentTarget.open)}
      className={hint ? 'rounded-2xl border border-hint-line bg-hint' : card}
    >
      <summary className="cursor-pointer rounded-2xl p-5 focus-visible:outline-2 focus-visible:outline-brand">
        <h2 className="shrink-0 text-lg font-semibold">{title}</h2>
        {!open && (
          <span className="ml-auto min-w-0 truncate pl-3 text-sm text-muted">
            {summary.filter(Boolean).join(' · ') || 'Sin datos'}
          </span>
        )}
      </summary>
      <div className="space-y-5 px-5 pb-5">{children}</div>
    </details>
  )
}
