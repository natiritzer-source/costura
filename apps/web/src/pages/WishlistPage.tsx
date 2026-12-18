// «Wishlist» (CO-93): what you want to buy, apart from what you have. Fabrics,
// yarn, notions and filaments together, pending or bought.
import { useEffect, useState } from 'react'
import { Heart, Pencil, Plus } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  buttonPrimary,
  card,
  iconButton,
  input,
} from '../components/classes.ts'
import ConfirmDialog from '../components/ConfirmDialog.tsx'
import { ErrorMessage, Page } from '../components/ui.tsx'
import { listProjects } from '../features/projects/api.ts'
import { SiteLink } from '../features/projects/LinkedTools.tsx'
import { Remove } from '../features/projects/RowInputs.tsx'
import { Thumb } from '../features/projects/Thumb.tsx'
import type { Project } from '../features/projects/types.ts'
import { deleteWish, listWishes, setBought } from '../features/wishes/api.ts'
import {
  WISH_KINDS,
  type Wish,
  type WishKind,
} from '../features/wishes/types.ts'
import { amountText, KIND_LABELS, wishNeeds } from '../features/wishes/units.ts'
import WishForm from '../features/wishes/WishForm.tsx'

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ok'; wishes: Wish[]; projects: Project[] }

const isKind = (v: string | null): v is WishKind =>
  (WISH_KINDS as readonly string[]).includes(v ?? '')

export default function WishlistPage() {
  const [params, setParams] = useSearchParams()
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [editing, setEditing] = useState<string | null>(null)
  const [removing, setRemoving] = useState<Wish | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const filterKind = isKind(params.get('tipo')) ? params.get('tipo') : ''
  const showBought = params.get('estado') === 'compradas'
  const adding = params.get('nuevo')
  const setParam = (key: string, value: string) =>
    setParams(
      (p) => {
        const next = new URLSearchParams(p)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )

  useEffect(() => {
    let active = true
    Promise.all([listWishes(), listProjects()])
      .then(
        ([wishes, projects]) =>
          active && setState({ kind: 'ok', wishes, projects }),
      )
      .catch(
        (e: Error) => active && setState({ kind: 'error', message: e.message }),
      )
    return () => {
      active = false
    }
  }, [])

  if (state.kind === 'loading')
    return (
      <Page>
        <p className="text-muted">Cargando…</p>
      </Page>
    )
  if (state.kind === 'error')
    return (
      <Page>
        <ErrorMessage>{state.message}</ErrorMessage>
      </Page>
    )

  const { wishes, projects } = state
  const put = (w: Wish) =>
    setState({
      ...state,
      wishes: [w, ...wishes.filter((x) => x.id !== w.id)],
    })
  const run = async (work: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await work()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  const ofKind = wishes.filter((w) => !filterKind || w.kind === filterKind)
  const shown = ofKind.filter((w) => w.bought === showBought)
  const pending = ofKind.filter((w) => !w.bought).length

  return (
    <Page>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Wishlist</h1>
        {adding === null && (
          <button
            type="button"
            className={buttonPrimary}
            onClick={() => setParam('nuevo', filterKind || 'fabric')}
          >
            <Plus className="size-5" aria-hidden />
            Agregar deseo
          </button>
        )}
      </div>
      <p className="text-muted">
        Lo que quieres comprar: telas, lanas, mercería y filamentos. No cuenta
        en tu inventario.
      </p>

      {adding !== null && (
        <WishForm
          kind={isKind(adding) ? adding : 'fabric'}
          onSaved={(w) => {
            put(w)
            setParam('nuevo', '')
          }}
          onCancel={() => setParam('nuevo', '')}
        />
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <label htmlFor="wish-kind" className="text-sm text-muted">
            Tipo
          </label>
          <select
            id="wish-kind"
            className={input}
            value={filterKind ?? ''}
            onChange={(e) => setParam('tipo', e.target.value)}
          >
            <option value="">Todos</option>
            {WISH_KINDS.map((k) => (
              <option key={k} value={k}>
                {KIND_LABELS[k]}
              </option>
            ))}
          </select>
        </div>
        <div
          role="group"
          aria-label="Estado"
          className="inline-flex overflow-hidden rounded-lg border border-line"
        >
          {[
            { label: `Pendientes (${pending})`, value: '', on: !showBought },
            {
              label: `Compradas (${ofKind.length - pending})`,
              value: 'compradas',
              on: showBought,
            },
          ].map((b) => (
            <button
              key={b.value}
              type="button"
              aria-pressed={b.on}
              className={`px-4 py-2 text-sm font-medium ${
                b.on ? 'bg-brand text-brand-ink' : 'bg-card hover:bg-brand-soft'
              }`}
              onClick={() => setParam('estado', b.value)}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      {error && <ErrorMessage>{error}</ErrorMessage>}

      {shown.length === 0 ? (
        <div className={`${card} space-y-2 p-6 text-center`}>
          <p className="font-medium">
            {wishes.length === 0
              ? 'Todavía no tienes deseos.'
              : showBought
                ? 'Nada comprado acá.'
                : 'Nada pendiente acá.'}
          </p>
          {wishes.length === 0 && (
            <p className="text-sm text-muted">
              Agrega lo que quieres comprar, o lo que te falta desde un
              proyecto.
            </p>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {shown.map((w) => {
            const needs = wishNeeds(w, projects)
            if (editing === w.id)
              return (
                <li key={w.id}>
                  <WishForm
                    initial={w}
                    usedByProjects={needs.length > 0}
                    onSaved={(saved) => {
                      put(saved)
                      setEditing(null)
                    }}
                    onCancel={() => setEditing(null)}
                  />
                </li>
              )
            return (
              <li
                key={w.id}
                className={`${card} flex flex-wrap items-start gap-3 p-4`}
              >
                <Thumb photo={w.cover} icon={Heart} />
                <div className="min-w-40 flex-1 space-y-1">
                  <p className="font-medium">{w.name}</p>
                  <p className="text-sm text-muted">{KIND_LABELS[w.kind]}</p>
                  {needs.length > 0 ? (
                    needs.map((n, i) => (
                      <p key={`${n.id}-${i}`} className="text-sm">
                        Para{' '}
                        <Link
                          to={`/proyectos/${n.id}`}
                          className="text-brand underline"
                        >
                          «{n.title}»
                        </Link>
                        {n.amount !== null &&
                          `: ${amountText(w.kind, n.amount)}`}
                      </p>
                    ))
                  ) : w.quantity !== null ? (
                    <p className="text-sm">{amountText(w.kind, w.quantity)}</p>
                  ) : null}
                  <SiteLink name={w.name} url={w.url} />
                </div>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="size-5 accent-brand"
                      checked={w.bought}
                      disabled={busy}
                      aria-label={`Comprada: ${w.name}`}
                      onChange={(e) =>
                        void run(async () =>
                          put(await setBought(w, e.target.checked)),
                        )
                      }
                    />
                    Comprada
                  </label>
                  <button
                    type="button"
                    className={iconButton}
                    aria-label={`Editar ${w.name}`}
                    title="Editar"
                    disabled={busy}
                    onClick={() => setEditing(w.id)}
                  >
                    <Pencil className="size-4" aria-hidden />
                  </button>
                  <Remove
                    label={`Quitar ${w.name}`}
                    busy={busy}
                    onClick={() => setRemoving(w)}
                  />
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <ConfirmDialog
        open={removing !== null}
        title={`¿Quitar «${removing?.name ?? ''}» de la wishlist?`}
        message={
          removing && wishNeeds(removing, projects).length > 0
            ? 'Los proyectos que lo usan van a mostrar «Deseo eliminado».'
            : 'No se puede deshacer.'
        }
        confirmLabel="Quitar"
        busy={busy}
        error={removing ? error : null}
        onConfirm={() =>
          void run(async () => {
            if (!removing) return
            await deleteWish(removing.id)
            setState({
              ...state,
              wishes: wishes.filter((x) => x.id !== removing.id),
            })
            setRemoving(null)
          })
        }
        onCancel={() => setRemoving(null)}
      />
    </Page>
  )
}
