import { Layers } from 'lucide-react'
import ItemCard from '../../components/ItemCard.tsx'
import { WEIGHT_LABELS } from './catalog.ts'
import { compositionText, fabricTitle, sizeText, typeLabel } from './format.ts'
import type { Fabric } from './types.ts'

const meters = (m: number) =>
  `${m.toLocaleString('es', { maximumFractionDigits: 2 })} m`

export default function FabricCard({
  fabric,
  view,
  used = 0,
}: {
  fabric: Fabric
  view: 'list' | 'grid'
  // Meters used in projects: the badge shows what is left.
  used?: number
}) {
  const left = fabric.meters === null ? null : Math.max(0, fabric.meters - used)
  return (
    <ItemCard
      to={`/telas/${fabric.id}`}
      title={fabricTitle(fabric)}
      lines={[
        typeLabel(fabric.type) +
          (fabric.color && fabric.name ? ` · ${fabric.color}` : ''),
        compositionText(fabric.composition),
        [sizeText(fabric), fabric.weight ? WEIGHT_LABELS[fabric.weight] : '']
          .filter(Boolean)
          .join(' · '),
        used ? `Usaste ${meters(used)} en proyectos` : '',
      ]}
      badge={left !== null ? meters(left) : null}
      photo={fabric.photos[0]}
      icon={Layers}
      view={view}
    />
  )
}
