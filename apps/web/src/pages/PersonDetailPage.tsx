import { useState, type ReactNode } from 'react'
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { buttonDanger, buttonPrimary, card } from '../components/classes.ts'
import ConfirmDialog from '../components/ConfirmDialog.tsx'
import { ErrorMessage, MissingItem, Page } from '../components/ui.tsx'
import { toInput } from '../lib/api.ts'
import {
  deletePerson,
  updatePerson,
  usePerson,
} from '../features/people/api.ts'
import SizeCard from '../features/people/SizeCard.tsx'
import {
  groupsFor,
  KIND_LABELS,
  MEASURE_LABELS,
} from '../features/people/measures.ts'
import {
  changes,
  cmText,
  currentTake,
  deltaText,
  longDay,
  sortedTakes,
} from '../features/people/takes.ts'
import type {
  MeasureKey,
  Person,
  SizeTable,
  Take,
} from '../features/people/types.ts'
import { useProjects } from '../features/projects/api.ts'

function Value({ value, delta }: { value: number; delta: number | null }) {
  return (
    <>
      {cmText(value)}
      {delta !== null && delta !== 0 && (
        <span
          className="ml-2 text-sm text-muted"
          title="Cambio desde la toma anterior"
        >
          ({deltaText(delta)})
        </span>
      )}
    </>
  )
}

function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  )
}

function TakeValues({ take }: { take: Take }) {
  return (
    <dl className="divide-y divide-line">
      {(Object.entries(take.values) as [MeasureKey, number][]).map(
        ([key, value]) => (
          <Row key={key} label={MEASURE_LABELS[key]}>
            {cmText(value)}
          </Row>
        ),
      )}
      {take.custom.map((c) => (
        <Row key={c.name} label={c.name}>
          {cmText(c.value)}
        </Row>
      ))}
    </dl>
  )
}

const countText = (t: Take) => {
  const n = Object.keys(t.values).length + t.custom.length
  return `${n} ${n === 1 ? 'medida' : 'medidas'}`
}

function Details({ initial }: { initial: Person }) {
  const navigate = useNavigate()
  const projects = useProjects()
  const [person, setPerson] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<
    { kind: 'person' } | { kind: 'take'; take: Take } | null
  >(null)
  const [dialogError, setDialogError] = useState<string | null>(null)

  const current = currentTake(person.takes)
  const { values, custom } = changes(person.takes)
  const history = sortedTakes(person.takes).reverse()
  const forHer = projects.filter((p) => p.madeFor.includes(person.id))

  async function chooseTable(sizeTable: SizeTable) {
    setBusy(true)
    setError(null)
    try {
      setPerson(
        await updatePerson(person.id, { ...toInput(person), sizeTable }),
      )
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function confirmed() {
    if (!confirm) return
    setBusy(true)
    setDialogError(null)
    try {
      if (confirm.kind === 'person') {
        await deletePerson(person.id)
        return navigate('/medidas')
      }
      setPerson(
        await updatePerson(person.id, {
          ...toInput(person),
          takes: person.takes.filter((t) => t.id !== confirm.take.id),
        }),
      )
      setConfirm(null)
    } catch (e) {
      setDialogError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Link
        to="/medidas"
        className="inline-flex items-center gap-1 text-sm text-muted hover:text-brand"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Medidas
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {person.name}
            {person.isMe && (
              <span className="ml-3 rounded-full bg-brand-soft px-2.5 py-0.5 align-middle text-sm text-brand">
                Yo
              </span>
            )}
            {person.kind !== 'person' && (
              <span className="ml-3 rounded-full bg-brand-soft px-2.5 py-0.5 align-middle text-sm text-brand">
                {KIND_LABELS[person.kind]}
              </span>
            )}
          </h1>
          <p className="mt-1 text-muted">
            {current
              ? `Medidas del ${longDay(current.date)}`
              : 'Sin medidas todavía'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/medidas/${person.id}/editar`} className={buttonPrimary}>
            <Pencil className="size-4" aria-hidden />
            Editar
          </Link>
          <button
            type="button"
            className={buttonDanger}
            disabled={busy}
            onClick={() => setConfirm({ kind: 'person' })}
          >
            <Trash2 className="size-4" aria-hidden />
            Eliminar
          </button>
        </div>
      </div>
      {error && <ErrorMessage>{error}</ErrorMessage>}

      {person.kind === 'person' && (
        <SizeCard
          person={person}
          busy={busy}
          onTable={(sizeTable) => void chooseTable(sizeTable)}
        />
      )}

      {!current ? (
        <div className={`${card} space-y-3 p-8 text-center`}>
          <p>
            {person.kind === 'person'
              ? 'Todavía no hay medidas. Ten a mano una cinta métrica y, si puedes, alguien que te ayude.'
              : 'Todavía no hay medidas. Ten a mano una cinta blanda y algún premio.'}
          </p>
          <Link to={`/medidas/${person.id}/editar`} className={buttonPrimary}>
            Agregar medidas
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {groupsFor(person.kind).map((g) => {
            const rows = g.measures.filter((m) => values[m.key])
            if (!rows.length) return null
            return (
              <section
                key={g.label}
                className={`${card} p-5`}
                aria-label={g.label}
              >
                <h2 className="mb-2 text-lg font-semibold">{g.label}</h2>
                <dl className="divide-y divide-line">
                  {rows.map((m) => (
                    <Row key={m.key} label={m.label}>
                      <Value {...values[m.key]!} />
                    </Row>
                  ))}
                </dl>
              </section>
            )
          })}
          {custom.length > 0 && (
            <section className={`${card} p-5`} aria-label="Medidas propias">
              <h2 className="mb-2 text-lg font-semibold">Medidas propias</h2>
              <dl className="divide-y divide-line">
                {custom.map((c) => (
                  <Row key={c.name} label={c.name}>
                    <Value value={c.value} delta={c.delta} />
                  </Row>
                ))}
              </dl>
            </section>
          )}
        </div>
      )}

      {(person.notes || forHer.length > 0) && (
        <section className={`${card} space-y-4 p-5`}>
          {person.notes && (
            <div>
              <h2 className="text-lg font-semibold">Notas</h2>
              <p className="whitespace-pre-line">{person.notes}</p>
            </div>
          )}
          {forHer.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold">
                Proyectos para {person.isMe ? 'ti' : person.name}
              </h2>
              <ul className="mt-1 space-y-1">
                {forHer.map((p) => (
                  <li key={p.id}>
                    <Link
                      to={`/proyectos/${p.id}`}
                      className="text-brand underline"
                    >
                      {p.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {history.length > 0 && (
        <section className={`${card} space-y-2 p-5`} aria-label="Historial">
          <h2 className="text-lg font-semibold">Historial</h2>
          <ul className="divide-y divide-line">
            {history.map((t, i) => (
              <li key={t.id} className="py-2">
                <details>
                  <summary className="cursor-pointer">
                    {longDay(t.date)} · {countText(t)}
                    {i === 0 && (
                      <span className="ml-2 text-sm text-muted">
                        (la actual)
                      </span>
                    )}
                  </summary>
                  <div className="mt-2 space-y-2 pl-4">
                    <TakeValues take={t} />
                    <button
                      type="button"
                      className="text-sm text-red-700 underline dark:text-red-300"
                      onClick={() => setConfirm({ kind: 'take', take: t })}
                    >
                      Borrar esta toma
                    </button>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ConfirmDialog
        open={confirm !== null}
        title={
          confirm?.kind === 'take'
            ? `¿Borrar la toma del ${longDay(confirm.take.date)}?`
            : `¿Eliminar a ${person.name}?`
        }
        message={
          confirm?.kind === 'take'
            ? 'Se borran las medidas de ese día. Las otras tomas quedan.'
            : `Se borran sus medidas y su historial.${
                forHer.length
                  ? ` Deja de aparecer en «Para quién» de: ${forHer.map((p) => p.title).join(', ')}. Los proyectos quedan.`
                  : ''
              }`
        }
        confirmLabel={confirm?.kind === 'take' ? 'Borrar' : 'Eliminar'}
        busy={busy}
        error={dialogError}
        onConfirm={() =>
          void confirmed().catch((e: Error) => setError(e.message))
        }
        onCancel={() => {
          setConfirm(null)
          setDialogError(null)
        }}
      />
    </>
  )
}

export default function PersonDetailPage() {
  const { id } = useParams()
  const state = usePerson(id)
  if (state.kind === 'missing')
    return (
      <MissingItem
        title="Esta persona no existe"
        to="/medidas"
        label="Ir a Medidas"
      />
    )
  return (
    <Page>
      {state.kind === 'loading' && <p className="text-muted">Cargando…</p>}
      {state.kind === 'error' && <ErrorMessage>{state.message}</ErrorMessage>}
      {state.kind === 'ok' && (
        <Details key={state.item.id} initial={state.item} />
      )}
    </Page>
  )
}
