// What the materials of a project cost, at the end of «Materiales»
// (CO-87, CO-106): what was used of each fabric, notion or spool, by what it cost,
// plus the other materials.
import { formatPrice } from '../../../components/format.ts'
import type { Fabric } from '../../fabrics/types.ts'
import type { Filament } from '../../filaments/types.ts'
import type { Notion } from '../../notions/types.ts'
import { filamentCost } from '../print3d.ts'
import type { Project } from '../types.ts'
import { materialsCost } from '../usage.ts'

function Cost({
  total,
  children,
}: {
  total: number
  children: React.ReactNode
}) {
  return (
    <div
      role="group"
      aria-label="Costo de materiales"
      className="space-y-1 border-t border-line pt-4"
    >
      <h3 className="font-semibold">Costo de materiales</h3>
      <p className="text-2xl font-semibold">{formatPrice(total)}</p>
      <p className="text-sm text-muted">{children}</p>
    </div>
  )
}

export function MaterialsCost({
  project,
  fabrics,
  notions,
}: {
  project: Project
  fabrics: Fabric[]
  notions: Notion[]
}) {
  const cost = materialsCost(project, fabrics, notions)
  return (
    <Cost total={cost.total}>
      Lo que usaste de cada tela y mercería, según lo que pagaste por ella, más
      los otros materiales.
      {cost.missing > 0 &&
        ` No cuenta ${cost.missing === 1 ? '1 material' : `${cost.missing} materiales`} sin precio o sin cantidad comprada.`}
    </Cost>
  )
}

export function PrintCost({
  project,
  filaments,
}: {
  project: Project
  filaments: Filament[]
}) {
  const spools = filamentCost(project, filaments)
  const others = materialsCost({ ...project, fabrics: [], notions: [] }, [], [])
  return (
    <Cost total={spools.total + others.total}>
      Los gramos usados por el precio de cada bobina, más los otros materiales.
      {spools.missing > 0 &&
        ` Sin contar ${spools.missing === 1 ? 'una bobina' : `${spools.missing} bobinas`} sin precio o sin peso neto.`}
      {others.missing > 0 &&
        ` No cuenta ${others.missing === 1 ? '1 material' : `${others.missing} materiales`} sin precio.`}
    </Cost>
  )
}
