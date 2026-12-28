// The page of one item: what matters most in one card like the ones on the list,
// with its picture cut with pinking shears (CO-103), and then the groups of its
// form, already filled in (CO-102). On the phone the picture goes first.
import type { ReactNode } from 'react'
import { Dropdown } from '@heroui/react'
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Copy,
  Ellipsis,
  Pencil,
  Trash2,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonPrimary, card, iconButton } from './classes.ts'
import type { Fact } from './facts.tsx'
import { ErrorMessage, SourceTag } from './ui.tsx'

export default function Profile({
  back,
  title,
  status,
  editTo,
  archived,
  busy,
  error,
  onDuplicate,
  onArchive,
  onDelete,
  picture,
  lines,
  amount,
  log,
  children,
}: {
  back: { to: string; label: string }
  title: ReactNode
  status: string // «Archivada»: only shown when it is
  editTo: string
  archived: boolean
  busy: boolean
  error: string | null
  onDuplicate: () => void
  onArchive: () => void
  onDelete: () => void
  picture: ReactNode // it fills its box
  lines: ReactNode[] // the empty ones are left out
  amount: ReactNode
  log?: ReactNode // opened from the amount
  children: ReactNode
}) {
  const actions = [
    { id: 'duplicate', label: 'Duplicar', icon: Copy, run: onDuplicate },
    archived
      ? {
          id: 'archive',
          label: 'Desarchivar',
          icon: ArchiveRestore,
          run: onArchive,
        }
      : { id: 'archive', label: 'Archivar', icon: Archive, run: onArchive },
    { id: 'delete', label: 'Eliminar', icon: Trash2, run: onDelete },
  ]
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={back.to}
          className="inline-flex items-center gap-1 text-sm text-muted hover:text-brand"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {back.label}
        </Link>
        <div className="flex gap-2">
          <Link to={editTo} className={buttonPrimary}>
            <Pencil className="size-4" aria-hidden />
            Editar
          </Link>
          <Dropdown>
            <Dropdown.Trigger
              className={`${iconButton} inline-flex items-center justify-center`}
              aria-label="Más acciones"
              isDisabled={busy}
            >
              <Ellipsis className="size-5" aria-hidden />
            </Dropdown.Trigger>
            <Dropdown.Popover placement="bottom end">
              <Dropdown.Menu
                aria-label="Más acciones"
                onAction={(key) => actions.find((a) => a.id === key)?.run()}
              >
                {actions.map(({ id, label, icon: Icon }) => (
                  <Dropdown.Item
                    key={id}
                    id={id}
                    textValue={label}
                    variant={id === 'delete' ? 'danger' : 'default'}
                    className={
                      id === 'delete' ? 'text-red-700 dark:text-red-300' : ''
                    }
                  >
                    <Icon className="size-4" aria-hidden />
                    {label}
                  </Dropdown.Item>
                ))}
              </Dropdown.Menu>
            </Dropdown.Popover>
          </Dropdown>
        </div>
      </div>
      {error && <ErrorMessage>{error}</ErrorMessage>}

      <section aria-label="Resumen" className={`${card} overflow-hidden`}>
        <div className="flex flex-col-reverse sm:min-h-64 sm:flex-row">
          <div className="flex min-w-0 flex-1 flex-col gap-3 p-5">
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {title}
              </h1>
              {archived && (
                <p className="mt-1 text-sm font-medium text-muted">{status}</p>
              )}
            </div>
            <ul className="space-y-1 break-words text-muted">
              {lines.map((line, i) => line && <li key={i}>{line}</li>)}
            </ul>
            <div className="mt-auto pt-1">{amount}</div>
          </div>
          <div className="pinked sm:pinked-left relative aspect-[4/3] shrink-0 overflow-hidden bg-brand-soft sm:aspect-auto sm:w-2/5">
            {picture}
          </div>
        </div>
        {log && <div className="px-5 pb-5">{log}</div>}
      </section>
      <div className="space-y-4">{children}</div>
    </>
  )
}

// One group. With no facts and nothing else in it, it is not shown.
export function InfoGroup({
  title,
  facts,
  hint = false,
}: {
  title: string
  facts: Fact[]
  // The colour of what the app suggests, as in the form.
  hint?: boolean
}) {
  const known = facts.filter((f) => f.value)
  if (!known.length) return null
  return (
    <section
      aria-label={title}
      className={`space-y-4 p-5 ${hint ? 'rounded-2xl border border-hint-line bg-hint' : card}`}
    >
      <h2 className="text-lg font-semibold">{title}</h2>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-4 sm:gap-x-6 md:grid-cols-3">
        {known.map((f) => (
          <div
            key={f.label}
            className={`min-w-0 ${f.wide ? 'col-span-full' : ''}`}
          >
            <dt className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
              {f.label}
              {f.source && <SourceTag source={f.source} />}
            </dt>
            <dd className="break-words">
              {f.value}
              {f.note && (
                <span className="block text-sm text-muted">{f.note}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

// How much there is, as on the list, with what changes it next to it.
export function Amount({
  label,
  value,
  action,
  children,
}: {
  label: string
  value: string
  action?: ReactNode
  children?: ReactNode
}) {
  return (
    <div role="group" aria-label={label} className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <p
          className="rounded-full bg-brand-soft px-4 py-1.5 text-lg font-semibold"
          aria-live="polite"
        >
          {value || 'Sin cantidad'}
        </p>
        {action}
      </div>
      {children}
    </div>
  )
}
