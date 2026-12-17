// Inputs for the rows of a project.
import { useId, useState, type ChangeEvent } from 'react'
import { Trash2 } from 'lucide-react'
import { iconButton, input } from '../../components/classes.ts'
import { useEditing } from './editing.ts'

// A text input that saves when it loses focus, if it changed.
export function SavedInput({
  label,
  value,
  onSave,
  inputMode,
  maxLength,
  className = '',
  multiline = false,
}: {
  label: string
  value: string
  onSave: (v: string) => boolean | void
  inputMode?: 'decimal'
  maxLength?: number
  className?: string
  // Room for several lines: Enter writes a new one instead of saving.
  multiline?: boolean
}) {
  const id = useId()
  const editing = useEditing()
  const [text, setText] = useState(value)
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    setText(value)
  }
  if (!editing)
    return (
      <div className={`space-y-1 ${className}`}>
        {/* A label, so a caller's `[&>label]:sr-only` hides it here too. */}
        <label className="block text-sm text-muted">{label}</label>
        <p data-value className={multiline ? 'whitespace-pre-line' : ''}>
          {value || '—'}
        </p>
      </div>
    )
  const field = {
    id,
    value: text,
    maxLength,
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setText(e.target.value),
    onBlur: () => {
      if (text !== value && onSave(text) === false) setText(value)
    },
  }
  return (
    <div className={`space-y-1 ${className}`}>
      <label htmlFor={id} className="text-sm text-muted">
        {label}
      </label>
      {multiline ? (
        <textarea
          {...field}
          rows={2}
          className={`${input} block field-sizing-content min-h-16`}
        />
      ) : (
        <input
          {...field}
          className={input}
          inputMode={inputMode}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return
            e.preventDefault() // Inside a form, Enter would send it.
            e.currentTarget.blur()
          }}
        />
      )}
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
  if (!useEditing()) return null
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
