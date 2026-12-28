// Two or three options side by side, one of them on: HeroUI's toggle buttons.
import type { LucideIcon } from 'lucide-react'

type Option<T extends string> = { value: T; label: string; icon?: LucideIcon }

export default function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  // With an icon, the label is its name and its tooltip.
  options: Option<T>[]
  onChange: (value: T) => void
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="toggle-button-group toggle-button-group--horizontal shrink-0 rounded-full border border-line"
    >
      {options.map(({ value: v, label: text, icon: Icon }) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          data-selected={value === v}
          aria-label={Icon && text}
          title={Icon && text}
          onClick={() => onChange(v)}
          className={`toggle-button toggle-button--ghost ${Icon ? 'toggle-button--icon-only' : ''}`}
        >
          {Icon ? <Icon aria-hidden /> : text}
        </button>
      ))}
    </div>
  )
}
