import { useEffect, useState } from 'react'
import { Dices, Layers, Package, Plus, Shirt, Spool } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonPrimary, buttonSecondary, card } from '../components/classes.ts'
import { ErrorMessage, Page } from '../components/ui.tsx'
import { listFabrics } from '../features/fabrics/api.ts'
import FabricCard from '../features/fabrics/FabricCard.tsx'
import type { Fabric } from '../features/fabrics/types.ts'
import { pick, recent, summary } from '../features/home/home.ts'
import { listNotions } from '../features/notions/api.ts'
import NotionCard from '../features/notions/NotionCard.tsx'
import { listProjects } from '../features/projects/api.ts'
import type { Project } from '../features/projects/types.ts'
import { usedAmount, usedMeters } from '../features/projects/usage.ts'
import type { Notion } from '../features/notions/types.ts'
import { listYarns } from '../features/yarns/api.ts'
import type { Yarn } from '../features/yarns/types.ts'
import YarnCard from '../features/yarns/YarnCard.tsx'

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | {
      kind: 'ok'
      fabrics: Fabric[]
      notions: Notion[]
      yarns: Yarn[]
      projects: Project[]
    }

const num = (n: number) => n.toLocaleString('es', { maximumFractionDigits: 2 })

function Stat({
  to,
  icon: Icon,
  value,
  label,
}: {
  to: string
  icon: typeof Layers
  value: string
  label: string
}) {
  return (
    <Link
      to={to}
      className={`${card} flex items-center gap-4 p-5 transition hover:border-brand`}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand">
        <Icon className="size-6" aria-hidden />
      </span>
      <span>
        <span className="block text-2xl font-bold">{value}</span>
        <span className="text-muted">{label}</span>
      </span>
    </Link>
  )
}

export default function HomePage() {
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [chosen, setChosen] = useState<Fabric | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([listFabrics(), listNotions(), listYarns(), listProjects()])
      .then(
        ([fabrics, notions, yarns, projects]) =>
          active && setState({ kind: 'ok', fabrics, notions, yarns, projects }),
      )
      .catch(
        (error: Error) =>
          active && setState({ kind: 'error', message: error.message }),
      )
    return () => {
      active = false
    }
  }, [])

  if (state.kind !== 'ok') {
    return (
      <Page>
        <h1 className="text-3xl font-bold tracking-tight">Inicio</h1>
        {state.kind === 'loading' ? (
          <p className="text-muted">Cargando…</p>
        ) : (
          <ErrorMessage>{state.message}</ErrorMessage>
        )}
      </Page>
    )
  }

  // The wish list is not what you have.
  const owned = state.fabrics.filter((f) => !f.wish)
  const totals = summary(owned, state.notions, state.yarns, state.projects)
  const latest = recent(owned, state.notions, state.yarns, 4)
  const canSpin = totals.fabrics > 0

  return (
    <Page>
      <h1 className="text-3xl font-bold tracking-tight">Inicio</h1>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          to="/telas"
          icon={Layers}
          value={String(totals.fabrics)}
          label={`${totals.fabrics === 1 ? 'tela' : 'telas'}${totals.meters ? ` · quedan ${num(totals.meters)} m` : ''}`}
        />
        <Stat
          to="/lanas"
          icon={Spool}
          value={String(totals.yarns)}
          label={`${totals.yarns === 1 ? 'lana' : 'lanas'}${totals.yarnMeters ? ` · quedan ${num(totals.yarnMeters)} m` : ''}`}
        />
        <Stat
          to="/merceria"
          icon={Package}
          value={String(totals.notions)}
          label="en mercería"
        />
        <Stat
          to="/proyectos"
          icon={Shirt}
          value={String(totals.inProgress)}
          label={
            totals.inProgress === 1 ? 'proyecto en curso' : 'proyectos en curso'
          }
        />
      </div>

      <section className={`${card} space-y-4 p-5`} aria-labelledby="roulette">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="roulette" className="text-lg font-semibold">
              Ruleta
            </h2>
            <p className="text-sm text-muted">
              ¿No sabes con qué tela empezar? Deja que elija por ti.
            </p>
          </div>
          <button
            type="button"
            className={buttonSecondary}
            disabled={!canSpin}
            onClick={() => setChosen(pick(owned))}
          >
            <Dices className="size-5" aria-hidden />
            {chosen ? 'Elegir otra' : 'Elegir una tela'}
          </button>
        </div>
        {!canSpin && (
          <p className="text-sm text-muted">
            Carga al menos una tela para usar la ruleta.
          </p>
        )}
        {chosen && (
          <div className="flex max-w-md" aria-live="polite">
            <FabricCard
              fabric={chosen}
              view="list"
              used={usedMeters(chosen.id, state.projects)}
            />
          </div>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="latest">
        <h2 id="latest" className="text-lg font-semibold">
          Lo último que cargaste
        </h2>
        {latest.length === 0 ? (
          <div className={`${card} space-y-3 p-8 text-center`}>
            <p>Todavía no cargaste nada. Empieza por lo que tienes en casa.</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/telas/nueva" className={buttonPrimary}>
                <Plus className="size-5" aria-hidden />
                Agregar tela
              </Link>
              <Link to="/lanas/nueva" className={buttonSecondary}>
                <Plus className="size-5" aria-hidden />
                Agregar lana
              </Link>
              <Link to="/merceria/nueva" className={buttonSecondary}>
                <Plus className="size-5" aria-hidden />
                Agregar mercería
              </Link>
            </div>
          </div>
        ) : (
          <ul className="grid auto-rows-fr gap-3 md:grid-cols-2">
            {latest.map((r) => (
              <li key={`${r.kind}-${r.item.id}`} className="flex">
                {r.kind === 'fabric' ? (
                  <FabricCard
                    fabric={r.item}
                    view="list"
                    used={usedMeters(r.item.id, state.projects)}
                  />
                ) : r.kind === 'yarn' ? (
                  <YarnCard yarn={r.item} view="list" />
                ) : (
                  <NotionCard
                    notion={r.item}
                    view="list"
                    used={usedAmount(r.item.id, state.projects)}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </Page>
  )
}
