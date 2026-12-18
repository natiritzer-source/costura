// «Tareas y compras» (CO-37): the tasks and purchases of every project, and loose
// ones, to use in the shop. One column and big checks, for the phone.
import { useEffect, useState, type ReactNode } from 'react'
import { PackagePlus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { buttonSecondary, card, itemBox } from '../components/classes.ts'
import { parsePrice } from '../components/commonDraft.ts'
import { formatPrice } from '../components/format.ts'
import { usePreference } from '../components/preferences.ts'
import { ErrorMessage, Page } from '../components/ui.tsx'
import { toInput } from '../lib/api.ts'
import { listFabrics } from '../features/fabrics/api.ts'
import { fabricTitle } from '../features/fabrics/format.ts'
import type { Fabric } from '../features/fabrics/types.ts'
import { listNotions } from '../features/notions/api.ts'
import { notionTitle } from '../features/notions/format.ts'
import type { Notion } from '../features/notions/types.ts'
import { listProjects, updateProject } from '../features/projects/api.ts'
import { useCollections } from '../features/projects/collections.ts'
import { pendingTotal, purchaseCost } from '../features/projects/lists.ts'
import {
  AddLine,
  Check,
  PurchaseItem,
} from '../features/projects/ProjectLists.tsx'
import { Remove, SavedInput } from '../features/projects/RowInputs.tsx'
import { saveQueue } from '../features/projects/saveQueue.ts'
import type {
  Project,
  ProjectInput,
  Purchase,
  Task,
} from '../features/projects/types.ts'
import {
  groupProjects,
  type GroupBy,
  type Show,
} from '../features/shopping/groups.ts'
import {
  createLoose,
  deleteLoose,
  listLoose,
  updateLoose,
  type LooseInput,
  type LooseItem,
} from '../features/shopping/loose.ts'
import { toStock } from '../features/shopping/toStock.ts'

type Data = {
  projects: Project[]
  loose: LooseItem[]
  fabrics: Fabric[]
  notions: Notion[]
}
type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | ({ kind: 'ok' } & Data)

const num = (n: number) => n.toLocaleString('es', { maximumFractionDigits: 2 })
const select =
  'rounded-lg border border-line bg-card px-3 py-2 text-sm text-ink'
const looseInput = (item: LooseItem): LooseInput => toInput(item)

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: [T, string][]
  onChange: (value: T) => void
}) {
  return (
    <div
      className="flex rounded-lg border border-line bg-card p-0.5"
      role="group"
      aria-label={label}
    >
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`rounded-md px-3 py-1.5 text-sm font-medium ${value === v ? 'bg-brand-soft text-brand' : 'text-muted hover:text-ink'}`}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

// One task or purchase: the check, its text and what is known about it.
function Line({
  item,
  label,
  busy,
  onDone,
  details,
  actions,
  children,
}: {
  item: { text: string; done: boolean }
  label: string
  busy: boolean
  onDone: (done: boolean) => void
  details?: string
  actions?: ReactNode
  children?: ReactNode
}) {
  return (
    <li className={`${itemBox} space-y-2`}>
      <div className="flex items-center gap-3">
        <Check
          checked={item.done}
          label={label}
          busy={busy}
          onChange={onDone}
        />
        <div className="min-w-0 flex-1">
          <p className={item.done ? 'text-muted line-through' : ''}>
            {item.text}
          </p>
          {details && <p className="text-sm text-muted">{details}</p>}
        </div>
        {actions}
      </div>
      {children}
    </li>
  )
}

export default function ShoppingPage() {
  const navigate = useNavigate()
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const { collections } = useCollections()
  const [by, setBy] = usePreference<GroupBy>('costura.shopping.by', 'status')
  const [show, setShow] = usePreference<Show>('costura.shopping.show', 'all')
  const [hideDone, setHideDone] = usePreference(
    'costura.shopping.hideDone',
    false,
  )
  // One save queue per project, so quick checks never overwrite each other.
  const [queues] = useState(
    () => new Map<string, ReturnType<typeof saveQueue<Project>>>(),
  )

  useEffect(() => {
    let active = true
    Promise.all([listProjects(), listLoose(), listFabrics(), listNotions()])
      .then(
        ([projects, loose, fabrics, notions]) =>
          active && setState({ kind: 'ok', projects, loose, fabrics, notions }),
      )
      .catch(
        (e: Error) => active && setState({ kind: 'error', message: e.message }),
      )
    return () => {
      active = false
    }
  }, [attempt])

  if (state.kind !== 'ok')
    return (
      <Page>
        <h1 className="text-3xl font-bold tracking-tight">Tareas y compras</h1>
        {state.kind === 'loading' ? (
          <p className="text-muted">Cargando…</p>
        ) : (
          <div className="space-y-3">
            <ErrorMessage>{state.message}</ErrorMessage>
            <button
              type="button"
              className={buttonSecondary}
              onClick={() => setAttempt((n) => n + 1)}
            >
              Reintentar
            </button>
          </div>
        )}
      </Page>
    )

  const { projects, loose, fabrics, notions } = state
  const setData = (change: (d: Data) => Partial<Data>) =>
    setState((s) => (s.kind === 'ok' ? { ...s, ...change(s) } : s))

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  // Shown at once and saved after; if it fails, what the server has comes back.
  function saveProject(
    project: Project,
    change: (current: Project) => Partial<ProjectInput>,
  ) {
    let queue = queues.get(project.id)
    if (!queue) {
      queue = saveQueue(project, (next) =>
        updateProject(next.id, toInput(next)),
      )
      queues.set(project.id, queue)
    }
    const q = queue
    const put = (p: Project) =>
      setData((d) => ({
        projects: d.projects.map((x) => (x.id === p.id ? p : x)),
      }))
    put({ ...project, ...change(project) })
    return run(async () => {
      try {
        put(await q.save(change))
      } catch (e) {
        put(q.saved())
        throw e
      }
    })
  }
  const setTask = (p: Project, id: string, change: Partial<Task>) =>
    saveProject(p, (cur) => ({
      tasks: cur.tasks.map((t) => (t.id === id ? { ...t, ...change } : t)),
    }))
  const setPurchase = (p: Project, id: string, change: Partial<Purchase>) =>
    saveProject(p, (cur) => ({
      purchases: cur.purchases.map((x) =>
        x.id === id ? { ...x, ...change } : x,
      ),
    }))

  function saveLoose(item: LooseItem, change: Partial<LooseItem>) {
    const put = (i: LooseItem) =>
      setData((d) => ({ loose: d.loose.map((x) => (x.id === i.id ? i : x)) }))
    put({ ...item, ...change })
    return run(async () => {
      try {
        put(await updateLoose(item.id, { ...looseInput(item), ...change }))
      } catch (e) {
        put(item)
        throw e
      }
    })
  }
  const addLoose = (list: LooseItem['list'], text: string) =>
    run(async () => {
      const item = await createLoose({
        list,
        text,
        done: false,
        price: null,
        kind: 'other',
        itemId: null,
        meters: null,
        url: '',
      })
      setData((d) => ({ loose: [...d.loose, item] }))
    })

  // Bought: into the stash, then marked.
  const pass = (
    p: Purchase | LooseItem,
    mark: (change: Partial<Purchase>) => Promise<void>,
  ) =>
    run(async () => {
      const result = await toStock(p, fabrics)
      await mark(result.change)
      setMessage(result.message)
      listFabrics()
        .then((f) => setData(() => ({ fabrics: f })))
        .catch(() => undefined)
      if (result.open) navigate(result.open)
    })

  const itemName = (p: Pick<Purchase, 'kind' | 'itemId'>) => {
    if (!p.itemId) return ''
    if (p.kind === 'fabric') {
      const f = fabrics.find((x) => x.id === p.itemId)
      return f ? `de ${fabricTitle(f)}` : ''
    }
    const n = notions.find((x) => x.id === p.itemId)
    return n ? `de ${notionTitle(n)}` : ''
  }
  const purchaseDetails = (p: Purchase | LooseItem) =>
    [
      p.kind === 'fabric' ? 'Tela' : p.kind === 'notion' ? 'Mercería' : '',
      itemName(p),
      p.meters !== null ? `${num(p.meters)} m` : '',
      p.price === null
        ? ''
        : p.kind === 'fabric'
          ? `${formatPrice(p.price)} el metro${p.meters !== null ? ` (${formatPrice(purchaseCost(p) ?? 0)})` : ''}`
          : formatPrice(p.price),
    ]
      .filter(Boolean)
      .join(' · ')
  const passButton = (
    p: Purchase | LooseItem,
    mark: (change: Partial<Purchase>) => Promise<void>,
  ) =>
    !p.done && p.kind !== 'other' ? (
      <button
        type="button"
        className={`${buttonSecondary} shrink-0 px-3 text-sm`}
        disabled={busy}
        onClick={() => void pass(p, mark)}
      >
        <PackagePlus className="size-4" aria-hidden />
        Pasar al inventario
      </button>
    ) : null

  const visible = <T extends { done: boolean }>(list: T[]) =>
    hideDone ? list.filter((x) => !x.done) : list
  const groups = groupProjects(projects, collections, by, show, hideDone)
  const hiddenCollections = new Set(
    collections.filter((c) => c.hidden).map((c) => c.id),
  )
  const allPurchases = [
    ...loose.filter((i) => i.list === 'purchase'),
    ...projects
      .filter((p) => !(p.collectionId && hiddenCollections.has(p.collectionId)))
      .flatMap((p) => p.purchases),
  ]
  const toBuy = allPurchases.filter((p) => !p.done).length
  const total = pendingTotal(allPurchases as Purchase[])
  const looseTasks = visible(loose.filter((i) => i.list === 'task'))
  const loosePurchases = visible(loose.filter((i) => i.list === 'purchase'))

  return (
    <Page>
      <div className="space-y-1">
        <h1 className="text-3xl font-bold tracking-tight">Tareas y compras</h1>
        <p className="text-muted" aria-live="polite">
          {toBuy === 0
            ? 'No tienes nada por comprar.'
            : `${toBuy} por comprar${total ? ` · ${formatPrice(total)}` : ''}`}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          label="Qué ver"
          value={show}
          options={[
            ['all', 'Todo'],
            ['purchases', 'Compras'],
            ['tasks', 'Tareas'],
          ]}
          onChange={setShow}
        />
        <label className="sr-only" htmlFor="group-by">
          Agrupar
        </label>
        <select
          id="group-by"
          className={select}
          value={by}
          onChange={(e) => setBy(e.target.value as GroupBy)}
        >
          <option value="status">Por estado del proyecto</option>
          <option value="collection">Por colección</option>
        </select>
        <label className="flex items-center gap-2 px-1 text-sm">
          <input
            type="checkbox"
            className="size-5 accent-brand"
            checked={hideDone}
            onChange={(e) => setHideDone(e.target.checked)}
          />
          Ocultar lo hecho
        </label>
      </div>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {message && (
        <p role="status" className="rounded-lg bg-brand-soft p-3 text-sm">
          {message}
        </p>
      )}

      <section className={`${card} space-y-3 p-4`} aria-labelledby="loose">
        <h2 id="loose" className="text-lg font-semibold">
          Sueltas
        </h2>
        <p className="text-sm text-muted">
          Lo que no es de un proyecto: «Comprar agujas», «Arreglar la máquina».
        </p>
        {show !== 'tasks' && (
          <>
            <ul className="space-y-2" aria-label="Compras sueltas">
              {loosePurchases.map((i) => (
                <Line
                  key={i.id}
                  item={i}
                  label={`${i.text}: comprado`}
                  busy={busy}
                  onDone={(done) => void saveLoose(i, { done })}
                  details={purchaseDetails(i)}
                  actions={
                    <>
                      {passButton(i, (change) => saveLoose(i, change))}
                      <Remove
                        label={`Quitar ${i.text}`}
                        busy={busy}
                        onClick={() =>
                          void run(async () => {
                            await deleteLoose(i.id)
                            setData((d) => ({
                              loose: d.loose.filter((x) => x.id !== i.id),
                            }))
                          })
                        }
                      />
                    </>
                  }
                >
                  {!i.done && (
                    <div className="flex flex-wrap items-end gap-x-3 gap-y-2 pl-9">
                      <PurchaseItem
                        purchase={{ ...i, id: i.id }}
                        fabrics={fabrics}
                        notions={notions}
                        busy={busy}
                        onChange={(change) => void saveLoose(i, change)}
                      />
                      {i.kind === 'fabric' && (
                        <SavedInput
                          label="Metros"
                          className="w-24"
                          inputMode="decimal"
                          value={
                            i.meters === null
                              ? ''
                              : String(i.meters).replace('.', ',')
                          }
                          onSave={(v) => {
                            const n = v.trim()
                              ? Number(v.trim().replace(',', '.'))
                              : null
                            if (n !== null && (Number.isNaN(n) || n < 0))
                              return false
                            void saveLoose(i, { meters: n })
                          }}
                        />
                      )}
                      <SavedInput
                        label={
                          i.kind === 'fabric' ? 'Precio por metro' : 'Precio'
                        }
                        className="w-28"
                        inputMode="decimal"
                        value={
                          i.price === null
                            ? ''
                            : String(i.price).replace('.', ',')
                        }
                        onSave={(v) => {
                          const price = parsePrice(v)
                          if (price !== null && Number.isNaN(price))
                            return false
                          void saveLoose(i, { price })
                        }}
                      />
                    </div>
                  )}
                </Line>
              ))}
            </ul>
            <AddLine
              label="Agregar compra suelta"
              placeholder="Por ejemplo «Agujas para jersey»"
              busy={busy}
              onAdd={(text) => void addLoose('purchase', text)}
            />
          </>
        )}
        {show !== 'purchases' && (
          <>
            <ul className="space-y-2" aria-label="Tareas sueltas">
              {looseTasks.map((i) => (
                <Line
                  key={i.id}
                  item={i}
                  label={i.text}
                  busy={busy}
                  onDone={(done) => void saveLoose(i, { done })}
                  actions={
                    <Remove
                      label={`Quitar ${i.text}`}
                      busy={busy}
                      onClick={() =>
                        void run(async () => {
                          await deleteLoose(i.id)
                          setData((d) => ({
                            loose: d.loose.filter((x) => x.id !== i.id),
                          }))
                        })
                      }
                    />
                  }
                />
              ))}
            </ul>
            <AddLine
              label="Agregar tarea suelta"
              placeholder="Por ejemplo «Cambiar la aguja de la máquina»"
              busy={busy}
              onAdd={(text) => void addLoose('task', text)}
            />
          </>
        )}
      </section>

      {groups.length === 0 && (
        <p className="text-muted">
          {projects.some((p) => p.tasks.length || p.purchases.length)
            ? 'Nada más que mostrar con estos filtros.'
            : 'Tus proyectos todavía no tienen tareas ni compras. Las agregas en la página de cada proyecto.'}
        </p>
      )}
      {groups.map((g) => (
        <section
          key={g.key}
          className="space-y-3"
          aria-labelledby={`group-${g.key}`}
        >
          <h2 id={`group-${g.key}`} className="text-xl font-semibold">
            {g.label}
          </h2>
          {g.projects.map((p) => (
            <article
              key={p.id}
              className={`${card} space-y-3 p-4`}
              aria-label={p.title}
            >
              <h3 className="font-semibold">
                <Link
                  to={`/proyectos/${p.id}`}
                  className="text-brand underline"
                >
                  {p.title}
                </Link>
              </h3>
              {show !== 'tasks' && visible(p.purchases).length > 0 && (
                <ul className="space-y-2" aria-label={`Compras de ${p.title}`}>
                  {visible(p.purchases).map((x) => (
                    <Line
                      key={x.id}
                      item={x}
                      label={`${x.text}: comprado`}
                      busy={busy}
                      onDone={(done) => void setPurchase(p, x.id, { done })}
                      details={purchaseDetails(x)}
                      actions={passButton(x, (change) =>
                        setPurchase(p, x.id, change),
                      )}
                    />
                  ))}
                </ul>
              )}
              {show !== 'purchases' && visible(p.tasks).length > 0 && (
                <ul className="space-y-2" aria-label={`Tareas de ${p.title}`}>
                  {visible(p.tasks).map((t) => (
                    <Line
                      key={t.id}
                      item={t}
                      label={t.text}
                      busy={busy}
                      onDone={(done) => void setTask(p, t.id, { done })}
                    />
                  ))}
                </ul>
              )}
            </article>
          ))}
        </section>
      ))}
    </Page>
  )
}
