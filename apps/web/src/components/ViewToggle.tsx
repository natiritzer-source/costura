import { LayoutGrid, List } from 'lucide-react'

export type View = 'list' | 'grid'

export default function ViewToggle({
  view,
  onChange,
}: {
  view: View
  onChange: (v: View) => void
}) {
  return (
    <div
      className="flex rounded-lg border border-line bg-card p-0.5"
      role="group"
      aria-label="Vista"
    >
      {(
        [
          ['list', List, 'Ver en lista'],
          ['grid', LayoutGrid, 'Ver en cuadrícula'],
        ] as const
      ).map(([value, Icon, label]) => (
        <button
          key={value}
          type="button"
          aria-pressed={view === value}
          aria-label={label}
          title={label}
          onClick={() => onChange(value)}
          className={`rounded-md p-1.5 ${view === value ? 'bg-brand-soft text-brand' : 'text-muted hover:text-ink'}`}
        >
          <Icon className="size-5" aria-hidden />
        </button>
      ))}
    </div>
  )
}
