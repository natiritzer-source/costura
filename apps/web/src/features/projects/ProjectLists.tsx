// The project's tasks and purchases (CO-33). Every change is saved at once.
import { useId, useState, type FormEvent } from 'react'
import Select from '../../components/Select.tsx'
import {
  buttonSecondary,
  card,
  input,
  itemBox,
} from '../../components/classes.ts'
import { parsePrice } from '../../components/commonDraft.ts'
import { formatPrice } from '../../components/format.ts'
import { ErrorMessage } from '../../components/ui.tsx'
import { fabricTitle } from '../fabrics/format.ts'
import type { Fabric } from '../fabrics/types.ts'
import type { Wish } from '../wishes/types.ts'
import { notionTitle } from '../notions/format.ts'
import type { Notion } from '../notions/types.ts'
import {
  missingPurchases,
  newPurchase,
  newTask,
  pendingTotal,
  withTemplate,
} from './lists.ts'
import { SiteLink } from './LinkedTools.tsx'
import { Remove, SavedInput } from './RowInputs.tsx'
import { createTemplate, useTemplates } from './templates.ts'
import { useEditing, useReportTyped, type TypedKind } from './editing.ts'
import type {
  Project,
  ProjectInput,
  Purchase,
  PurchaseKind,
  Task,
} from './types.ts'

type Save = (change: (current: Project) => Partial<ProjectInput>) => void

const KIND_LABELS: Record<PurchaseKind, string> = {
  fabric: 'Tela',
  notion: 'Mercería',
  other: 'Otro',
}
const numberText = (n: number | null) =>
  n === null ? '' : String(n).replace('.', ',')

// A checkbox big enough for a finger, with its text as the label.
export function Check({
  checked,
  label,
  busy,
  onChange,
}: {
  checked: boolean
  label: string
  busy: boolean
  onChange: (checked: boolean) => void
}) {
  const editing = useEditing()
  return (
    <input
      type="checkbox"
      className="size-6 shrink-0"
      checked={checked}
      disabled={busy || !editing}
      aria-label={label}
      onChange={(e) => onChange(e.target.checked)}
    />
  )
}

// One line to add something: Enter or the button.
export function AddLine({
  label,
  placeholder,
  busy,
  onAdd,
  typedKind,
}: {
  label: string
  placeholder: string
  busy: boolean
  onAdd: (text: string) => void
  // On the project screen: what is written counts when saving (CO-87).
  typedKind?: TypedKind
}) {
  const id = useId()
  const [text, setText] = useState('')
  const editing = useEditing()
  useReportTyped(typedKind ?? null, text)
  function submit(event: FormEvent) {
    event.preventDefault()
    if (!text.trim()) return
    onAdd(text.trim())
    setText('')
  }
  if (!editing) return null
  return (
    <form onSubmit={submit} className="flex flex-wrap gap-2">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <input
        id={id}
        className={`${input} min-w-48 flex-1`}
        value={text}
        maxLength={200}
        placeholder={placeholder}
        onChange={(e) => setText(e.target.value)}
      />
      <button
        type="submit"
        className={buttonSecondary}
        disabled={busy || !text.trim()}
      >
        {label}
      </button>
    </form>
  )
}

const replaceById = <T extends { id: string }>(
  list: T[],
  id: string,
  row: Partial<T>,
) => list.map((r) => (r.id === id ? { ...r, ...row } : r))

export function TaskList({
  project,
  busy,
  save,
}: {
  project: Project
  busy: boolean
  save: Save
}) {
  const id = useId()
  const editing = useEditing()
  const { templates, reload } = useTemplates()
  const [naming, setNaming] = useState(false)
  const [name, setName] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const set = (taskId: string, change: Partial<Task>) =>
    save((cur) => ({ tasks: replaceById(cur.tasks, taskId, change) }))
  const done = project.tasks.filter((t) => t.done).length

  async function saveTemplate(event: FormEvent) {
    event.preventDefault()
    if (!name.trim()) return
    setError(null)
    try {
      await createTemplate({
        name: name.trim(),
        tasks: project.tasks.map((t) => t.text),
      })
      await reload()
      setMessage(
        `Guardaste «${name.trim()}». Está en «Usar tareas preestablecidas».`,
      )
      setName('')
      setNaming(false)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <section
      className={`${card} space-y-4 p-5`}
      aria-labelledby={`${id}-title`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={`${id}-title`} className="text-lg font-semibold">
          Tareas
        </h2>
        {project.tasks.length > 0 && (
          <p className="text-sm text-muted">
            {done} de {project.tasks.length} hechas
          </p>
        )}
      </div>
      {project.tasks.length === 0 && (
        <p className="text-sm text-muted">
          Los pasos para terminarlo:{' '}
          {project.craft === 'print3d'
            ? 'laminar, imprimir, quitar soportes, lijar, pintar.'
            : 'prelavar, cortar, coser, terminar.'}
        </p>
      )}
      <ul className="space-y-2">
        {project.tasks.map((t) => (
          <li key={t.id} className={`${itemBox} flex items-center gap-3`}>
            <Check
              checked={t.done}
              label={t.text}
              busy={busy}
              onChange={(checked) => set(t.id, { done: checked })}
            />
            <SavedInput
              label="Tarea"
              className={`flex-1 [&>label]:sr-only ${t.done ? '[&_[data-value]]:text-muted [&_[data-value]]:line-through [&_input]:text-muted [&_input]:line-through' : ''}`}
              value={t.text}
              maxLength={200}
              onSave={(v) => {
                if (!v.trim()) return false
                set(t.id, { text: v.trim() })
              }}
            />
            <Remove
              label={`Quitar ${t.text}`}
              busy={busy}
              onClick={() =>
                save((cur) => ({
                  tasks: cur.tasks.filter((x) => x.id !== t.id),
                }))
              }
            />
          </li>
        ))}
      </ul>
      {project.tasks.length < 100 && (
        <AddLine
          label="Agregar tarea"
          typedKind="task"
          placeholder="Por ejemplo «Prelavar la tela»"
          busy={busy}
          onAdd={(text) => {
            // Made once: the change runs on screen and again when saving.
            const task = newTask(text)
            save((cur) => ({ tasks: [...cur.tasks, task] }))
          }}
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        {editing && templates.length > 0 && (
          <>
            <label
              id={`${id}-template-label`}
              htmlFor={`${id}-template`}
              className="sr-only"
            >
              Usar tareas preestablecidas
            </label>
            <Select
              id={`${id}-template`}
              className="w-full sm:w-72"
              value=""
              disabled={busy}
              onChange={(v) => {
                const template = templates.find((x) => x.id === v)
                if (!template) return
                const tasks = withTemplate(project.tasks, template.tasks)
                  .slice(project.tasks.length)
                  .slice(0, 100 - project.tasks.length)
                save((cur) => ({ tasks: [...cur.tasks, ...tasks] }))
              }}
            >
              <option value="">Usar tareas preestablecidas…</option>
              {templates.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name} ({x.tasks.length})
                </option>
              ))}
            </Select>
          </>
        )}
        {project.tasks.length > 0 && !naming && (
          <button
            type="button"
            className={buttonSecondary}
            onClick={() => {
              setNaming(true)
              setMessage(null)
            }}
          >
            Guardar como preestablecidas
          </button>
        )}
      </div>
      {naming && (
        <form onSubmit={saveTemplate} className="flex flex-wrap gap-2">
          <label htmlFor={`${id}-name`} className="sr-only">
            Nombre de las tareas preestablecidas
          </label>
          <input
            id={`${id}-name`}
            autoFocus
            className={`${input} min-w-48 flex-1`}
            value={name}
            maxLength={80}
            placeholder="Nombre, por ejemplo «Vestido»"
            onChange={(e) => setName(e.target.value)}
          />
          <button
            type="submit"
            className={buttonSecondary}
            disabled={!name.trim()}
          >
            Guardar
          </button>
          <button
            type="button"
            className={buttonSecondary}
            onClick={() => setNaming(false)}
          >
            Cancelar
          </button>
        </form>
      )}
      {message && (
        <p role="status" className="text-sm text-brand">
          {message}
        </p>
      )}
      {error && <ErrorMessage>{error}</ErrorMessage>}
    </section>
  )
}

// The fabric or notion a purchase points to, or why it points to none.
export function PurchaseItem({
  purchase,
  fabrics,
  notions,
  busy,
  onChange,
}: {
  purchase: Purchase
  fabrics: Fabric[]
  notions: Notion[]
  busy: boolean
  onChange: (change: Partial<Purchase>) => void
}) {
  const id = useId()
  const editing = useEditing()
  const locked = busy || !editing
  const items =
    purchase.kind === 'fabric'
      ? fabrics
          .filter((f) => !f.archived)
          .map((f) => ({ id: f.id, title: fabricTitle(f) }))
      : purchase.kind === 'notion'
        ? notions
            .filter((n) => !n.archived)
            .map((n) => ({ id: n.id, title: notionTitle(n) }))
        : []
  // Where to buy it, for a wish of the wishlist (CO-93).
  const shop = purchase.url
  return (
    <>
      {shop && (
        <div className="self-center">
          <SiteLink name={purchase.text} url={shop} />
        </div>
      )}
      <div className="space-y-1">
        <label
          id={`${id}-kind-label`}
          htmlFor={`${id}-kind`}
          className="text-sm text-muted"
        >
          Qué es
        </label>
        <Select
          id={`${id}-kind`}
          className="w-40"
          value={purchase.kind}
          disabled={locked}
          onChange={(v) =>
            onChange({
              kind: v as PurchaseKind,
              itemId: null,
              meters: v === 'fabric' ? purchase.meters : null,
            })
          }
        >
          {(Object.keys(KIND_LABELS) as PurchaseKind[]).map((k) => (
            <option key={k} value={k}>
              {KIND_LABELS[k]}
            </option>
          ))}
        </Select>
      </div>
      {purchase.kind !== 'other' && (
        <div className="min-w-40 flex-1 space-y-1">
          <label
            id={`${id}-item-label`}
            htmlFor={`${id}-item`}
            className="text-sm text-muted"
          >
            {purchase.kind === 'fabric' ? 'De tu tela' : 'De tu mercería'}
          </label>
          <Select
            id={`${id}-item`}

            value={purchase.itemId ?? ''}
            disabled={locked}
            onChange={(v) => onChange({ itemId: v || null })}
          >
            <option value="">Nueva, no la tengo</option>
            {items.map((x) => (
              <option key={x.id} value={x.id}>
                {x.title}
              </option>
            ))}
          </Select>
        </div>
      )}
    </>
  )
}

export function PurchaseList({
  project,
  projects,
  fabrics,
  notions,
  wishes = [],
  busy,
  save,
}: {
  project: Project
  projects: Project[]
  fabrics: Fabric[]
  notions: Notion[]
  wishes?: Wish[]
  busy: boolean
  save: Save
}) {
  const id = useId()
  const editing = useEditing()
  const set = (purchaseId: string, change: Partial<Purchase>) =>
    save((cur) => ({
      purchases: replaceById(cur.purchases, purchaseId, change),
    }))
  const missing = missingPurchases(project, fabrics, notions, projects, wishes)
  const total = pendingTotal(project.purchases)
  const toBuy = project.purchases.filter((p) => !p.done).length

  return (
    <section
      className={`${card} space-y-4 p-5`}
      aria-labelledby={`${id}-title`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={`${id}-title`} className="text-lg font-semibold">
          Compras
        </h2>
        {project.purchases.length > 0 && (
          <p className="text-sm text-muted">
            {toBuy === 0
              ? 'Compraste todo'
              : `${toBuy} por comprar${total ? ` · ${formatPrice(total)}` : ''}`}
          </p>
        )}
      </div>
      {project.purchases.length === 0 && (
        <p className="text-sm text-muted">
          Lo que tienes que comprar para este proyecto. Lo ves junto con lo de
          los otros proyectos en «Tareas y compras».
        </p>
      )}
      <ul className="space-y-2">
        {project.purchases.map((p) => (
          <li key={p.id} className={`${itemBox} space-y-2`}>
            <div className="flex items-center gap-3">
              <Check
                checked={p.done}
                label={`${p.text}: comprado`}
                busy={busy}
                onChange={(checked) => set(p.id, { done: checked })}
              />
              <SavedInput
                label="Compra"
                className={`flex-1 [&>label]:sr-only ${p.done ? '[&_[data-value]]:text-muted [&_[data-value]]:line-through [&_input]:text-muted [&_input]:line-through' : ''}`}
                value={p.text}
                maxLength={200}
                onSave={(v) => {
                  if (!v.trim()) return false
                  set(p.id, { text: v.trim() })
                }}
              />
              <Remove
                label={`Quitar ${p.text}`}
                busy={busy}
                onClick={() =>
                  save((cur) => ({
                    purchases: cur.purchases.filter((x) => x.id !== p.id),
                  }))
                }
              />
            </div>
            <div className="flex flex-wrap items-end gap-x-3 gap-y-2 pl-9">
              <PurchaseItem
                purchase={p}
                fabrics={fabrics}
                notions={notions}
                busy={busy}
                onChange={(change) => set(p.id, change)}
              />
              {p.kind === 'fabric' && (
                <SavedInput
                  label="Metros"
                  className="w-24"
                  inputMode="decimal"
                  value={numberText(p.meters)}
                  onSave={(v) => {
                    const n = v.trim()
                      ? Number(v.trim().replace(',', '.'))
                      : null
                    if (n !== null && (Number.isNaN(n) || n < 0)) return false
                    set(p.id, { meters: n })
                  }}
                />
              )}
              <SavedInput
                label={p.kind === 'fabric' ? 'Precio por metro' : 'Precio'}
                className="w-28"
                inputMode="decimal"
                value={
                  p.price === null ? '' : String(p.price).replace('.', ',')
                }
                onSave={(v) => {
                  const price = parsePrice(v)
                  if (price !== null && Number.isNaN(price)) return false
                  set(p.id, { price })
                }}
              />
            </div>
          </li>
        ))}
      </ul>
      {project.purchases.length < 100 && (
        <AddLine
          label="Agregar compra"
          typedKind="purchase"
          placeholder="Por ejemplo «Cierre invisible 20 cm»"
          busy={busy}
          onAdd={(text) => {
            const purchase = newPurchase({ text })
            save((cur) => ({ purchases: [...cur.purchases, purchase] }))
          }}
        />
      )}
      {editing && missing.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-hint-line bg-hint p-3">
          <p className="flex-1 text-sm">
            Los materiales dicen que te{' '}
            {missing.length === 1
              ? 'falta 1 cosa'
              : `faltan ${missing.length} cosas`}
            : {missing.map((m) => m.text).join(', ')}.
          </p>
          <button
            type="button"
            className={buttonSecondary}
            disabled={busy}
            onClick={() =>
              save((cur) => ({
                purchases: [...cur.purchases, ...missing].slice(0, 100),
              }))
            }
          >
            Traer lo que falta
          </button>
        </div>
      )}
    </section>
  )
}
