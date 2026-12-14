// Inputs for the rows of a project.
import { useId, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { iconButton, input } from '../../components/classes.ts'

// A text input that saves when it loses focus, if it changed.
export function SavedInput({
  label,
  value,
  onSave,
  inputMode,
  maxLength,
  className = '',
}: {
  label: string
  value: string
  onSave: (v: string) => boolean | void
  inputMode?: 'decimal'
  maxLength?: number
  className?: string
}) {
  const id = useId()
  const [text, setText] = useState(value)
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    setText(value)
  }
  return (
    <div className={`space-y-1 ${className}`}>
      <label htmlFor={id} className="text-sm text-muted">
        {label}
      </label>
      <input
        id={id}
        className={input}
        value={text}
        inputMode={inputMode}
        maxLength={maxLength}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          if (text !== value && onSave(text) === false) setText(value)
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Enter') return
          e.preventDefault() // Inside a form, Enter would send it.
          e.currentTarget.blur()
        }}
      />
    </div>
  )
}

export function Remove({
  label,
  onClick,
  busy,
}: {
  label: string
  onClick: () => void
  busy: boolean
}) {
  return (
    <button
      type="button"
      className={`${iconButton} self-end`}
      aria-label={label}
      title="Quitar"
      onClick={onClick}
      disabled={busy}
    >
      <Trash2 className="size-4" aria-hidden />
    </button>
  )
}
