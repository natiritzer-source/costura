// Every list you can add to works the same way: while it is empty, adding is
// in the body; once it has something, «Agregar…» is at the top right and what
// it opens appears right below, with the button to close it in that same corner.
import { useContext, useState, type ReactNode } from 'react'
import { Plus, X } from 'lucide-react'
import { buttonSecondary, iconButton } from './classes.ts'
import { AddingContext, useEditing } from '../features/projects/editing.ts'

type Level = 'h2' | 'h3' | 'p'

const LEVEL_CLASSES: Record<Level, string> = {
  h2: 'text-lg font-semibold',
  h3: 'font-semibold',
  p: 'font-medium',
}

export function AddHeader({
  title,
  level = 'h2',
  id,
  action,
}: {
  title: string
  level?: Level
  id?: string
  action?: ReactNode
}) {
  const Title = level
  return (
    <div className="flex min-h-10 items-center justify-between gap-3">
      <Title id={id} className={LEVEL_CLASSES[level]}>
        {title}
      </Title>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

export function CloseAdd({
  onClick,
  disabled,
}: {
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      className={`${iconButton} shrink-0`}
      aria-label="Cerrar"
      title="Cerrar"
      disabled={disabled}
      onClick={onClick}
    >
      <X className="size-4" aria-hidden />
    </button>
  )
}

type Props = {
  title: string
  level?: Level
  titleId?: string
  addLabel: string
  // Whether the list has something.
  has: boolean
  canAdd?: boolean
  busy?: boolean
  // What to say while the list is empty.
  hint?: ReactNode
  children: ReactNode
} & (
  | { onAdd: () => void; form?: never; formWhenEmpty?: never; onCancel?: never }
  | {
      onAdd?: never
      // What the button opens. `close` is missing when it cannot be closed.
      form: (close?: () => void) => ReactNode
      // Shows the form at once, without a button, while the list is empty.
      formWhenEmpty?: boolean
      // When it is closed without adding, to drop what was typed.
      onCancel?: () => void
    }
)

export default function AddSection({
  title,
  level,
  titleId,
  addLabel,
  has,
  canAdd = true,
  busy = false,
  hint,
  children,
  onAdd,
  form,
  formWhenEmpty = false,
  onCancel,
}: Props) {
  const [open, setOpen] = useState(false)
  // Seeing a project (CO-87): what it has, and nothing to add.
  const editing = useEditing()
  // Or, in some of its lists, only the button to add, always at the top right.
  const adding = useContext(AddingContext)
  const onlyAdding = adding && !editing
  const canChange = editing || adding
  const fixed = !has && formWhenEmpty && !onlyAdding
  const showForm = canChange && canAdd && form && (open || fixed)
  const button = canChange && canAdd && !showForm && (
    <button
      type="button"
      className={`${buttonSecondary} whitespace-nowrap`}
      disabled={busy}
      onClick={onAdd ?? (() => setOpen(true))}
    >
      <Plus className="size-4" aria-hidden />
      {addLabel}
    </button>
  )
  return (
    <>
      <AddHeader
        title={title}
        level={level}
        id={titleId}
        action={
          showForm && !fixed ? (
            <CloseAdd
              onClick={() => {
                setOpen(false)
                onCancel?.()
              }}
            />
          ) : (
            (has || onlyAdding) && button
          )
        }
      />
      {!has && !canChange && (
        <p className="text-sm text-muted">Nada cargado.</p>
      )}
      {!has && editing && hint && <p className="text-sm text-muted">{hint}</p>}
      {!has && !onlyAdding && button}
      {showForm && form(fixed ? undefined : () => setOpen(false))}
      {has && children}
    </>
  )
}
